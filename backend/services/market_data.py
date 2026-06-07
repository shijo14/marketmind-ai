import yfinance as yf
import pandas as pd
from typing import Dict, Any, Optional
import ta

def fetch_asset_data(symbol: str, asset_type: str = "stock", period: str = "1y", interval: str = "1d") -> Optional[pd.DataFrame]:
    """
    Fetch historical data from yfinance and calculate technical indicators.
    """
    # Mapping symbols to yfinance format
    yf_symbol = symbol.upper()
    if asset_type.lower() == "crypto" and not yf_symbol.endswith("-USD"):
        yf_symbol = f"{yf_symbol}-USD"
    elif asset_type.lower() == "forex" and not yf_symbol.endswith("=X"):
        yf_symbol = f"{yf_symbol}=X"
    elif asset_type.lower() == "index" and not yf_symbol.startswith("^"):
        yf_symbol = f"^{yf_symbol}"
    
    try:
        ticker = yf.Ticker(yf_symbol)
        df = ticker.history(period=period, interval=interval)
        
        if df.empty:
            return None
            
        # Drop timezone to avoid serialization issues
        if df.index.tz is not None:
            df.index = df.index.tz_localize(None)

        # Calculate Technical Indicators using `ta` library
        # RSI
        df['RSI'] = ta.momentum.RSIIndicator(close=df['Close'], window=14).rsi()
        
        # MACD
        macd = ta.trend.MACD(close=df['Close'])
        df['MACD'] = macd.macd()
        df['MACD_Signal'] = macd.macd_signal()
        df['MACD_Diff'] = macd.macd_diff()
        
        # EMAs
        df['EMA_20'] = ta.trend.EMAIndicator(close=df['Close'], window=20).ema_indicator()
        df['EMA_50'] = ta.trend.EMAIndicator(close=df['Close'], window=50).ema_indicator()
        df['EMA_200'] = ta.trend.EMAIndicator(close=df['Close'], window=200).ema_indicator()
        
        # Bollinger Bands
        bb = ta.volatility.BollingerBands(close=df['Close'], window=20, window_dev=2)
        df['BB_Upper'] = bb.bollinger_hband()
        df['BB_Lower'] = bb.bollinger_lband()
        df['BB_Mid'] = bb.bollinger_mavg()
        
        # ATR
        df['ATR'] = ta.volatility.AverageTrueRange(high=df['High'], low=df['Low'], close=df['Close'], window=14).average_true_range()
        
        return df
    except Exception as e:
        print(f"Error fetching data for {symbol}: {e}")
        return None

def get_latest_metrics(symbol: str, asset_type: str = "stock") -> Dict[str, Any]:
    """
    Get the latest price and indicator metrics for an asset.
    """
    df = fetch_asset_data(symbol, asset_type, period="6mo", interval="1d")
    if df is None or df.empty:
        return {}
        
    latest = df.iloc[-1]
    
    return {
        "symbol": symbol.upper(),
        "price": float(latest['Close']),
        "volume": int(latest['Volume']),
        "rsi": float(latest['RSI']) if pd.notna(latest['RSI']) else None,
        "macd": float(latest['MACD']) if pd.notna(latest['MACD']) else None,
        "ema20": float(latest['EMA_20']) if pd.notna(latest['EMA_20']) else None,
        "ema50": float(latest['EMA_50']) if pd.notna(latest['EMA_50']) else None,
        "ema200": float(latest['EMA_200']) if pd.notna(latest['EMA_200']) else None,
        "bb_upper": float(latest['BB_Upper']) if pd.notna(latest['BB_Upper']) else None,
        "bb_lower": float(latest['BB_Lower']) if pd.notna(latest['BB_Lower']) else None,
        "atr": float(latest['ATR']) if pd.notna(latest['ATR']) else None,
        "timestamp": str(df.index[-1])
    }
