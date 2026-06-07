from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import models
import schemas
import auth
from database import get_db
from services.market_data import get_latest_metrics
import datetime

router = APIRouter(prefix="/api/portfolio", tags=["Portfolio Manager"])

@router.get("/summary")
def get_portfolio_summary(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """
    Calculates weighted average buy cost, current value, total cost,
    and returns for all assets currently held by the user.
    """
    try:
        # Fetch all transactions sorted chronologically
        transactions = db.query(models.Transaction).filter(
            models.Transaction.user_id == current_user.id
        ).order_by(models.Transaction.timestamp.asc())
        
        txs = transactions.all()

        # Calculate current inventory
        # Structure: {symbol: {"quantity": Q, "total_cost": C, "asset_type": T, "name": N}}
        inventory: Dict[str, Dict[str, Any]] = {}

        for tx in txs:
            sym = tx.symbol.upper()
            qty = tx.quantity
            price = tx.price
            tx_type = tx.type.upper()
            
            if sym not in inventory:
                inventory[sym] = {
                    "quantity": 0.0,
                    "total_cost": 0.0,
                    "asset_type": tx.asset_type,
                    "name": sym # Fallback name
                }

            inv = inventory[sym]
            
            if tx_type == "BUY":
                # Increase quantity and add to total cost
                new_qty = inv["quantity"] + qty
                new_cost = inv["total_cost"] + (qty * price)
                inv["quantity"] = new_qty
                inv["total_cost"] = new_cost
            elif tx_type == "SELL":
                # Decrease quantity. Selling does not change the average cost of remaining units.
                if inv["quantity"] > 0:
                    avg_cost = inv["total_cost"] / inv["quantity"]
                    new_qty = max(0.0, inv["quantity"] - qty)
                    inv["quantity"] = new_qty
                    inv["total_cost"] = new_qty * avg_cost

        # No need to pre-fetch all live_data statically, we will fetch per-asset metrics directly in the loop.

        # Calculate valuation details
        holdings = []
        total_portfolio_value = 0.0
        total_portfolio_cost = 0.0

        for sym, inv in inventory.items():
            if inv["quantity"] <= 0.0001:
                continue # Skip tiny/zero holdings
                
            qty = inv["quantity"]
            total_cost = inv["total_cost"]
            avg_buy_price = total_cost / qty if qty > 0 else 0.0

            # Get live price using the real yfinance service
            metrics = get_latest_metrics(sym, inv["asset_type"])
            if metrics and "price" in metrics:
                live_price = metrics["price"]
                name = sym
            else:
                live_price = avg_buy_price # Fallback to avoid breaking if API fails
                name = sym

            current_value = qty * live_price
            pnl = current_value - total_cost
            pnl_percent = (pnl / total_cost * 100) if total_cost > 0 else 0.0

            total_portfolio_value += current_value
            total_portfolio_cost += total_cost

            holdings.append({
                "symbol": sym,
                "name": name,
                "asset_type": inv["asset_type"],
                "quantity": round(qty, 4),
                "avg_buy_price": round(avg_buy_price, 2),
                "current_price": round(live_price, 2),
                "total_cost": round(total_cost, 2),
                "current_value": round(current_value, 2),
                "pnl": round(pnl, 2),
                "pnl_percent": round(pnl_percent, 2)
            })

        # Calculate overall summary
        total_pnl = total_portfolio_value - total_portfolio_cost
        total_pnl_percent = (total_pnl / total_portfolio_cost * 100) if total_portfolio_cost > 0 else 0.0

        # Calculate asset allocation
        allocations = []
        for hold in holdings:
            val_pct = (hold["current_value"] / total_portfolio_value * 100) if total_portfolio_value > 0 else 0.0
            allocations.append({
                "symbol": hold["symbol"],
                "value_pct": round(val_pct, 2),
                "current_value": hold["current_value"]
            })

        return {
            "summary": {
                "total_value": round(total_portfolio_value, 2),
                "total_cost": round(total_portfolio_cost, 2),
                "net_profit": round(total_pnl, 2),
                "net_profit_percent": round(total_pnl_percent, 2)
            },
            "holdings": holdings,
            "allocations": allocations,
            "transactions_count": len(txs)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Portfolio calculation failed: {str(e)}")

@router.get("/transactions", response_model=List[schemas.TransactionResponse])
def get_transactions(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.Transaction).filter(
        models.Transaction.user_id == current_user.id
    ).order_by(models.Transaction.timestamp.desc()).all()

@router.post("/transactions", response_model=schemas.TransactionResponse, status_code=status.HTTP_201_CREATED)
def add_transaction(
    tx: schemas.TransactionCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    new_tx = models.Transaction(
        user_id=current_user.id,
        symbol=tx.symbol.upper(),
        asset_type=tx.asset_type.lower(),
        type=tx.type.upper(),
        quantity=tx.quantity,
        price=tx.price,
        timestamp=tx.timestamp or datetime.datetime.utcnow()
    )
    db.add(new_tx)
    db.commit()
    db.refresh(new_tx)
    return new_tx

@router.delete("/transactions/{tx_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    tx_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    tx = db.query(models.Transaction).filter(
        models.Transaction.user_id == current_user.id,
        models.Transaction.id == tx_id
    ).first()

    if not tx:
        raise HTTPException(status_code=404, detail="Transaction record not found.")

    db.delete(tx)
    db.commit()
    return
