from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

# --- Auth Schemas ---
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# --- Watchlist Schemas ---
class WatchlistItemCreate(BaseModel):
    symbol: str
    name: str
    asset_type: str # "stock" or "crypto"

class WatchlistItemResponse(BaseModel):
    id: int
    user_id: int
    symbol: str
    name: str
    asset_type: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- Transaction (Portfolio) Schemas ---
class TransactionCreate(BaseModel):
    symbol: str
    asset_type: str # "stock" or "crypto"
    type: str # "BUY" or "SELL"
    quantity: float = Field(..., gt=0)
    price: float = Field(..., gt=0)
    timestamp: Optional[datetime] = None

class TransactionResponse(BaseModel):
    id: int
    user_id: int
    symbol: str
    asset_type: str
    type: str
    quantity: float
    price: float
    timestamp: datetime

    class Config:
        from_attributes = True

# --- News Schemas ---
class NewsSentimentResponse(BaseModel):
    id: int
    symbol: str
    title: str
    source: str
    sentiment_score: float
    published_at: datetime

    class Config:
        from_attributes = True

# --- Backtest Schemas ---
class BacktestRequest(BaseModel):
    symbol: str
    asset_type: str
    strategy: str # e.g., "RSI", "EMA_CROSS", "BOLLINGER"
    short_window: Optional[int] = 50
    long_window: Optional[int] = 200
    rsi_oversold: Optional[int] = 30
    rsi_overbought: Optional[int] = 70
    bb_period: Optional[int] = 20
    bb_std: Optional[float] = 2.0

# --- Price Alert Schemas ---
class PriceAlertCreate(BaseModel):
    symbol: str
    asset_type: str
    alert_type: str # "price_increase" or "price_decrease"
    target_price: float

class PriceAlertResponse(BaseModel):
    id: int
    user_id: int
    symbol: str
    asset_type: str
    alert_type: str
    target_price: float
    is_active: bool
    is_triggered: bool
    created_at: datetime
    triggered_at: Optional[datetime] = None

    class Config:
        from_attributes = True
