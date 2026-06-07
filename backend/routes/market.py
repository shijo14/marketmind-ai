from fastapi import APIRouter, Query, HTTPException
from typing import Optional
from services.market import MarketDataService
from services.indicators import IndicatorService
from services.predictions import PredictionService
from services.sentiment import SentimentService

router = APIRouter(prefix="/api/market", tags=["Market Data & Analysis"])

# Instantiate core services
market_service = MarketDataService()
sentiment_service = SentimentService()

@router.get("/summary")
def get_market_summary():
    try:
        return market_service.get_market_summary()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch market summary: {str(e)}")

@router.get("/analysis")
def get_asset_analysis(
    symbol: str = Query(..., description="Asset symbol (e.g. BTC, AAPL)"),
    asset_type: str = Query(..., description="Asset type ('stock' or 'crypto')"),
    days: int = Query(90, description="Number of historical candles to analyze")
):
    try:
        symbol = symbol.upper()
        asset_type = asset_type.lower()
        
        if asset_type not in ["stock", "crypto"]:
            raise HTTPException(status_code=400, detail="Asset type must be 'stock' or 'crypto'")

        # 1. Fetch candles
        candles = market_service.get_historical_candles(symbol, asset_type, days)
        if not candles:
            raise HTTPException(status_code=404, detail=f"No data found for symbol: {symbol}")

        # 2. Compute technical indicators (RSI, Bollinger Bands, Support/Resistance, etc.)
        technical_data = IndicatorService.compute_all_indicators(candles)

        # 3. Compute price forecast (Linear/Poly Regression or ONNX LSTM)
        predictions = PredictionService.predict_price_trend(candles, days_to_forecast=7)

        # 4. Fetch news and run sentiment analysis
        raw_news = market_service.get_news(symbol)
        analyzed_news = sentiment_service.analyze_news_sentiment(raw_news)
        
        # Calculate net news sentiment score
        avg_sentiment = 0.0
        if analyzed_news:
            avg_sentiment = sum(item["sentiment_score"] for item in analyzed_news) / len(analyzed_news)

        return {
            "symbol": symbol,
            "asset_type": asset_type,
            "candles": technical_data["candles"],
            "latest_indicators": technical_data["latest"],
            "predictions": predictions,
            "news": analyzed_news,
            "net_sentiment_score": round(avg_sentiment, 2)
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis engine failed: {str(e)}")

@router.get("/price")
def get_asset_price(
    symbol: str = Query(..., description="Asset symbol (e.g. BTC, AAPL)"),
    asset_type: str = Query(..., description="Asset type ('stock' or 'crypto')")
):
    try:
        from services.market_data import get_latest_metrics
        metrics = get_latest_metrics(symbol, asset_type)
        if metrics and "price" in metrics:
            return {"symbol": symbol.upper(), "price": metrics["price"]}
            
        # Fallback to predefined lists
        prices = market_service.get_live_prices()
        for asset in prices["stocks"] + prices["cryptos"]:
            if asset["symbol"].upper() == symbol.upper():
                return {"symbol": symbol.upper(), "price": asset["price"]}
                
        # Fallback to mock live price generator
        mock_data = market_service._generate_mock_live_price(symbol)
        return {"symbol": symbol.upper(), "price": mock_data["price"]}
    except Exception:
        return {"symbol": symbol.upper(), "price": 100.0}
