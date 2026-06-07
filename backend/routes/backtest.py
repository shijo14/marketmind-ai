from fastapi import APIRouter, Depends, HTTPException
from routes.market import market_service
from services.indicators import IndicatorService
from services.backtester import BacktestService
import schemas
import auth

router = APIRouter(prefix="/api/backtest", tags=["Strategy Backtester"])

@router.post("")
def run_strategy_backtest(
    request: schemas.BacktestRequest,
    current_user: str = Depends(auth.get_current_user) # Secure it so only registered users can run computations
):
    try:
        symbol = request.symbol.upper()
        asset_type = request.asset_type.lower()
        
        if asset_type not in ["stock", "crypto"]:
            raise HTTPException(status_code=400, detail="Asset type must be 'stock' or 'crypto'")

        # Fetch longer historical window (180 days) for higher backtest fidelity
        candles = market_service.get_historical_candles(symbol, asset_type, days=180)
        if not candles:
            raise HTTPException(status_code=404, detail=f"No candle data available for backtesting {symbol}.")

        # Compute indicators (RSI, Bollinger Bands, EMAs)
        indicators_result = IndicatorService.compute_all_indicators(candles)
        candles_with_indicators = indicators_result["candles"]

        # Run trade simulation
        backtest_result = BacktestService.run_backtest(
            candles=candles_with_indicators,
            strategy=request.strategy,
            short_window=request.short_window,
            long_window=request.long_window,
            rsi_oversold=request.rsi_oversold,
            rsi_overbought=request.rsi_overbought,
            bb_period=request.bb_period,
            bb_std=request.bb_std
        )

        return {
            "symbol": symbol,
            "asset_type": asset_type,
            "strategy": request.strategy,
            "parameters": {
                "short_window": request.short_window,
                "long_window": request.long_window,
                "rsi_oversold": request.rsi_oversold,
                "rsi_overbought": request.rsi_overbought,
                "bb_period": request.bb_period,
                "bb_std": request.bb_std
            },
            "results": backtest_result
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Backtesting execution failed: {str(e)}")
