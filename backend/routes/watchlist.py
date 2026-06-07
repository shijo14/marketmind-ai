from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import models
import schemas
import auth
from database import get_db

router = APIRouter(prefix="/api/watchlist", tags=["Watchlist"])

@router.get("", response_model=List[schemas.WatchlistItemResponse])
def get_watchlist(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.WatchlistItem).filter(models.WatchlistItem.user_id == current_user.id).all()

@router.post("", response_model=schemas.WatchlistItemResponse, status_code=status.HTTP_201_CREATED)
def add_to_watchlist(
    item: schemas.WatchlistItemCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Check if already watchlisted
    existing_item = db.query(models.WatchlistItem).filter(
        models.WatchlistItem.user_id == current_user.id,
        models.WatchlistItem.symbol == item.symbol.upper()
    ).first()
    
    if existing_item:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Asset is already in your watchlist."
        )

    new_item = models.WatchlistItem(
        user_id=current_user.id,
        symbol=item.symbol.upper(),
        name=item.name,
        asset_type=item.asset_type.lower()
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item

@router.delete("/{symbol}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_watchlist(
    symbol: str,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    item = db.query(models.WatchlistItem).filter(
        models.WatchlistItem.user_id == current_user.id,
        models.WatchlistItem.symbol == symbol.upper()
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Asset not found in watchlist."
        )

    db.delete(item)
    db.commit()
    return
