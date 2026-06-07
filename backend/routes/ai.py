import os
import re
import requests
from fastapi import APIRouter, Depends, HTTPException, Body
from typing import Optional, Dict, Any
from routes.market import market_service
from services.indicators import IndicatorService
from services.predictions import PredictionService
from services.sentiment import SentimentService
from services.ai_service import ai_agent
from services.market import MarketDataService
from routes.portfolio import get_portfolio_summary
from database import get_db
from sqlalchemy.orm import Session
import auth

router = APIRouter(prefix="/api/ai", tags=["AI Market Assistant"])

# Instantiate sentiment service
sentiment_service = SentimentService()

def get_asset_context_summary(symbol: str, asset_type: str) -> Dict[str, Any]:
    """Helper to fetch technical/sentiment context for AI analysis."""
    symbol = symbol.upper()
    candles = market_service.get_historical_candles(symbol, asset_type, days=60)
    if not candles:
        return {}

    tech = IndicatorService.compute_all_indicators(candles)
    pred = PredictionService.predict_price_trend(candles, 7)
    news = market_service.get_news(symbol)
    news_analyzed = sentiment_service.analyze_news_sentiment(news)
    
    avg_sent = 0.0
    if news_analyzed:
        avg_sent = sum(item["sentiment_score"] for item in news_analyzed) / len(news_analyzed)

    latest = tech["latest"]
    rsi = latest.get("rsi", 50.0)
    price = latest.get("price", 100.0)
    ema50 = latest.get("ema50", price)
    ema200 = latest.get("ema200", price)

    # Technical signals summary
    rsi_signal = "Neutral"
    if rsi < 30:
        rsi_signal = "Oversold (BUY Signal)"
    elif rsi > 70:
        rsi_signal = "Overbought (SELL Signal)"

    trend_signal = "Neutral"
    if price > ema50:
        trend_signal = "Bullish (Trading above 50-day EMA)"
    elif price < ema50:
        trend_signal = "Bearish (Trading below 50-day EMA)"

    return {
        "symbol": symbol,
        "price": price,
        "rsi": round(rsi, 2),
        "rsi_signal": rsi_signal,
        "trend_signal": trend_signal,
        "ema50": round(ema50, 2),
        "ema200": round(ema200, 2),
        "expected_7d_return": pred.get("summary", {}).get("expected_return_pct", 0.0),
        "predicted_trend": pred.get("summary", {}).get("predicted_trend", "Neutral"),
        "sentiment_score": round(avg_sent, 2)
    }

def generate_local_response(prompt: str, context: Optional[Dict[str, Any]] = None) -> str:
    """Fallback generator that constructs detailed financial reports using template logic."""
    if not context:
        # General response
        return (
            "Hello! I am your MarketMind AI Assistant. I can help analyze specific assets "
            "like Bitcoin (BTC), Ethereum (ETH), Apple (AAPL), or Reliance (RELIANCE). "
            "Ask me something like 'Is BTC a buy?' or 'Analyze Apple stock'."
        )

    # Asset specific response generator
    sym = context["symbol"]
    price = context["price"]
    rsi = context["rsi"]
    rsi_sig = context["rsi_signal"]
    trend_sig = context["trend_signal"]
    expected_ret = context["expected_7d_return"]
    pred_trend = context["predicted_trend"]
    sent = context["sentiment_score"]

    sent_label = "Neutral"
    if sent >= 0.2:
        sent_label = "Positive (Bullish Sentiment)"
    elif sent <= -0.2:
        sent_label = "Negative (Bearish Sentiment)"

    response = (
        f"### Technical & Sentiment Analysis for **{sym}**\n\n"
        f"**Market Snapshot:**\n"
        f"- Current Price: **${price:,.2f}**\n"
        f"- 14-day RSI: **{rsi}** ({rsi_sig})\n"
        f"- Trend Condition: **{trend_sig}**\n\n"
        f"**Machine Learning Forecasting (7-Day Projection):**\n"
        f"- Projected 7d Trend: **{pred_trend}**\n"
        f"- Estimated Return: **{expected_ret:+.2f}%**\n\n"
        f"**News & Sentiment Score:**\n"
        f"- Sentiment Rating: **{sent_label}** (Score: {sent:+.2f})\n\n"
        f"**AI Investment Thesis:**\n"
    )

    # Logic to build recommendation
    positives = 0
    negatives = 0

    if rsi < 40: positives += 1
    elif rsi > 65: negatives += 1

    if "Bullish" in trend_sig or price > context["ema50"]: positives += 1
    else: negatives += 1

    if pred_trend == "Bullish": positives += 1
    elif pred_trend == "Bearish": negatives += 1

    if sent > 0.15: positives += 1
    elif sent < -0.15: negatives += 1

    if positives >= 3:
        outlook = "BULLISH (BUY)"
        thesis = (
            f"The charts reveal strong confluence for {sym}. Prices are consolidating above key moving averages "
            f"and our forecasting engine expects positive momentum to persist. News sentiment remains "
            f"constructive and RSI indicates there is plenty of room for upward expansion. Consider long positions "
            f"with support targets at ${context['ema50']:,.2f}."
        )
    elif negatives >= 3:
        outlook = "BEARISH (SELL)"
        thesis = (
            f"We detect caution in the indicators for {sym}. Overbought conditions or downward price momentum "
            f"coupled with bearish forecasts suggest distribution is taking place. Selling pressure is supported "
            f"by cooling news sentiment. Defensive positions or tight stop-losses are recommended. "
            f"Major overhead resistance lies around ${context['ema200']:,.2f}."
        )
    else:
        outlook = "NEUTRAL (HOLD)"
        thesis = (
            f"{sym} is currently exhibiting horizontal price action. Positive features like supportive news "
            f"are balanced by weak technical structures. The forecasting engine expects price stabilization. "
            f"It is recommended to wait for a clear breakout above EMA levels or wait for a pullback into oversold territory."
        )

    response += f"**Outlook: {outlook}**\n\n{thesis}"
    return response

@router.get("/daily-recommendation")
def get_daily_recommendation(
    current_user: Any = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    try:
        # Get User Portfolio using the existing robust portfolio function
        portfolio_data = get_portfolio_summary(current_user=current_user, db=db)
        
        portfolio_summary = {
            "total_value": portfolio_data["summary"]["total_value"],
            "net_profit": portfolio_data["summary"]["net_profit"],
            "holdings": portfolio_data["holdings"]
        }
            
        # Get Market Summary
        market_summary = "Bitcoin and tech stocks are showing high volatility. Inflation rates slightly down."
        
        recommendation = ai_agent.generate_daily_recommendation(portfolio_summary, market_summary)
        return {"recommendation": recommendation}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/suggestions")
def get_ai_suggestions():
    try:
        from routes.market import market_service
        # Get market summary (top gainers, losers, active)
        summary = market_service.get_market_summary()
        
        # Format a minimal version to save AI tokens
        mini_summary = {
            "top_gainers": [{"symbol": a["symbol"], "change": a["change_percent"]} for a in summary.get("top_gainers", [])],
            "active_assets": [{"symbol": a["symbol"], "change": a["change_percent"]} for a in summary.get("active_assets", [])]
        }
        
        picks_json = ai_agent.generate_top_picks(mini_summary)
        import json
        try:
            picks = json.loads(picks_json)
        except:
            # Fallback if AI fails to return valid JSON
            picks = [
                {"symbol": "BTC", "asset_type": "crypto", "name": "Bitcoin", "thesis": "Strong momentum and market dominance."},
                {"symbol": "AAPL", "asset_type": "stock", "name": "Apple", "thesis": "Consistent volume and safe haven asset."},
                {"symbol": "MSFT", "asset_type": "stock", "name": "Microsoft", "thesis": "AI integrations driving strong growth."}
            ]
        return {"picks": picks}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat")
def chatbot_response(
    message: str = Body(..., embed=True),
    current_user: Any = Depends(auth.get_current_user)
):
    try:
        cryptos = ["BTC", "ETH", "SOL", "ADA", "DOGE", "BITCOIN", "ETHEREUM", "SOLANA", "CARDANO", "DOGECOIN"]
        stocks = ["AAPL", "MSFT", "TSLA", "RELIANCE", "TCS", "INFY", "APPLE", "MICROSOFT", "TESLA"]
        
        detected_symbol = None
        asset_type = "stock"
        
        words = re.findall(r'\b[a-zA-Z]+\b', message.upper())
        for word in words:
            if word in cryptos:
                name_map = {"BITCOIN": "BTC", "ETHEREUM": "ETH", "SOLANA": "SOL", "CARDANO": "ADA", "DOGECOIN": "DOGE"}
                detected_symbol = name_map.get(word, word)
                asset_type = "crypto"
                break
            elif word in stocks:
                name_map = {"APPLE": "AAPL", "MICROSOFT": "MSFT", "TESLA": "TSLA"}
                detected_symbol = name_map.get(word, word)
                asset_type = "stock"
                break

        context = None
        if detected_symbol:
            context = get_asset_context_summary(detected_symbol, asset_type)

        ai_response = ai_agent.chat_with_assistant(message, str(context) if context else "")
        return {"response": ai_response}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI chatbot error: {str(e)}")

@router.get("/report")
def generate_market_report(
    symbol: str,
    asset_type: str,
    current_user: Any = Depends(auth.get_current_user)
):
    try:
        context = get_asset_context_summary(symbol, asset_type)
        if not context:
            raise HTTPException(status_code=404, detail="Failed to load asset details for report.")
            
        report = generate_local_response("generate report", context)
        return {"report": report}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate report: {str(e)}")
