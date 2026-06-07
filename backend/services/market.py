import os
import time
import random
import datetime
import requests
import yfinance as yf
from typing import Dict, Any, List, Optional

class MarketDataService:
    def __init__(self):
        # API Keys from env
        self.finnhub_key = os.getenv("FINNHUB_API_KEY", "")
        self.alpha_vantage_key = os.getenv("ALPHAVANTAGE_API_KEY", "")
        self.coingecko_key = os.getenv("COINGECKO_API_KEY", "")
        self.news_api_key = os.getenv("NEWS_API_KEY", "")

        # In-memory cache: {cache_key: (expiration_timestamp, data)}
        self._cache: Dict[str, tuple[float, Any]] = {}
        self.cache_ttl_seconds = {
            "live_prices": 30,       # 30 seconds
            "market_summary": 30,    # 30 seconds
            "candles": 3600,         # 1 hour
            "news": 1800,            # 30 mins
            "economics": 86400       # 24 hours
        }

        # Preset assets for default dashboard
        self.default_stocks = [
            {"symbol": "AAPL", "name": "Apple Inc."},
            {"symbol": "MSFT", "name": "Microsoft Corp."},
            {"symbol": "TSLA", "name": "Tesla Inc."},
            {"symbol": "RELIANCE", "name": "Reliance Industries Ltd (NSE)"},
            {"symbol": "TCS", "name": "Tata Consultancy Services (NSE)"},
            {"symbol": "INFY", "name": "Infosys Ltd (NSE)"}
        ]
        self.default_cryptos = [
            {"symbol": "BTC", "name": "Bitcoin"},
            {"symbol": "ETH", "name": "Ethereum"},
            {"symbol": "SOL", "name": "Solana"},
            {"symbol": "ADA", "name": "Cardano"},
            {"symbol": "DOGE", "name": "Dogecoin"}
        ]

    def _get_cache(self, key: str) -> Optional[Any]:
        if key in self._cache:
            expiry, data = self._cache[key]
            if time.time() < expiry:
                return data
        return None

    def _set_cache(self, key: str, data: Any, ttl_key: str):
        ttl = self.cache_ttl_seconds.get(ttl_key, 60)
        self._cache[key] = (time.time() + ttl, data)

    def get_live_prices(self) -> Dict[str, Any]:
        cache_key = "live_prices"
        cached = self._get_cache(cache_key)
        if cached:
            return cached

        results = {"stocks": [], "cryptos": []}

        # Fetch Stocks
        for stock in self.default_stocks:
            price_data = self._fetch_stock_price_live(stock["symbol"])
            results["stocks"].append({
                "symbol": stock["symbol"],
                "name": stock["name"],
                "price": price_data["price"],
                "change": price_data["change"],
                "change_percent": price_data["change_percent"],
                "volume": price_data["volume"],
                "market_cap": price_data["market_cap"]
            })

        # Fetch Crypto
        for crypto in self.default_cryptos:
            price_data = self._fetch_crypto_price_live(crypto["symbol"])
            results["cryptos"].append({
                "symbol": crypto["symbol"],
                "name": crypto["name"],
                "price": price_data["price"],
                "change": price_data["change"],
                "change_percent": price_data["change_percent"],
                "volume": price_data["volume"],
                "market_cap": price_data["market_cap"]
            })

        self._set_cache(cache_key, results, "live_prices")
        return results

    def get_market_summary(self) -> Dict[str, Any]:
        cache_key = "market_summary"
        cached = self._get_cache(cache_key)
        if cached:
            return cached

        prices = self.get_live_prices()
        all_assets = prices["stocks"] + prices["cryptos"]

        # Sort for gainers & losers
        sorted_assets = sorted(all_assets, key=lambda x: x["change_percent"])
        top_losers = sorted_assets[:5]
        top_gainers = sorted_assets[-5:][::-1]

        # Calculate a simple Sentiment Index based on market movements
        positive_moves = sum(1 for a in all_assets if a["change_percent"] > 0)
        sentiment_score = int((positive_moves / len(all_assets)) * 100) if all_assets else 50

        summary = {
            "top_gainers": top_gainers,
            "top_losers": top_losers,
            "sentiment_index": sentiment_score, # 0 (extreme fear) to 100 (extreme greed)
            "active_assets": sorted(all_assets, key=lambda x: x["volume"], reverse=True)[:5],
            "forex": self._fetch_forex_rates(),
            "cryptos": prices["cryptos"],
            "stocks": prices["stocks"]
        }

        self._set_cache(cache_key, summary, "market_summary")
        return summary

    def get_historical_candles(self, symbol: str, asset_type: str, days: int = 90) -> List[Dict[str, Any]]:
        cache_key = f"candles_{symbol}_{asset_type}_{days}"
        cached = self._get_cache(cache_key)
        if cached:
            return cached

        symbol = symbol.upper()
        candles = []

        if asset_type == "crypto":
            candles = self._fetch_crypto_candles(symbol, days)
        else:
            candles = self._fetch_stock_candles(symbol, days)

        # Fallback to mock generation if fetching fails
        if not candles:
            candles = self._generate_mock_candles(symbol, days)

        self._set_cache(cache_key, candles, "candles")
        return candles

    def get_news(self, symbol: Optional[str] = None) -> List[Dict[str, Any]]:
        cache_key = f"news_{symbol if symbol else 'all'}"
        cached = self._get_cache(cache_key)
        if cached:
            return cached

        news_items = []
        if self.finnhub_key and not symbol:
            try:
                # Get general market news
                url = f"https://finnhub.io/api/v1/news?category=general&token={self.finnhub_key}"
                r = requests.get(url, timeout=5)
                if r.status_code == 200:
                    for item in r.json()[:10]:
                        news_items.append({
                            "title": item.get("headline", ""),
                            "source": item.get("source", "Finnhub"),
                            "summary": item.get("summary", ""),
                            "url": item.get("url", "#"),
                            "published_at": datetime.datetime.fromtimestamp(item.get("datetime", time.time())).isoformat()
                        })
            except Exception:
                pass

        if not news_items:
            news_items = self._generate_mock_news(symbol)

        self._set_cache(cache_key, news_items, "news")
        return news_items

    def get_economic_indicators(self) -> Dict[str, Any]:
        cache_key = "economic_indicators"
        cached = self._get_cache(cache_key)
        if cached:
            return cached

        # Use mock FRED/World Bank metrics
        data = {
            "interest_rate": {"current": 5.25, "direction": "flat", "history": [4.75, 5.0, 5.25, 5.25, 5.25]},
            "inflation_rate": {"current": 3.4, "direction": "down", "history": [4.9, 4.0, 3.7, 3.5, 3.4]},
            "gdp_growth": {"current": 2.1, "direction": "up", "history": [1.1, 2.2, 2.9, 1.6, 2.1]},
            "unemployment_rate": {"current": 3.9, "direction": "up", "history": [3.5, 3.6, 3.8, 3.9, 3.9]}
        }
        self._set_cache(cache_key, data, "economics")
        return data

    # --- Helper Private Fetchers ---

    def _fetch_stock_price_live(self, symbol: str) -> Dict[str, Any]:
        try:
            ticker = yf.Ticker(symbol)
            hist = ticker.history(period="2d")
            if not hist.empty and len(hist) >= 1:
                price = hist['Close'].iloc[-1]
                prev_close = hist['Close'].iloc[-2] if len(hist) > 1 else price
                change = price - prev_close
                pct = (change / prev_close) * 100 if prev_close else 0.0
                return {
                    "price": float(price), "change": float(change), "change_percent": float(pct),
                    "volume": int(hist['Volume'].iloc[-1]),
                    "market_cap": getattr(ticker.info, 'marketCap', price * 1000000) if hasattr(ticker, 'info') else price * 1000000
                }
        except Exception:
            pass
        return self._generate_mock_live_price(symbol)

    def _fetch_crypto_price_live(self, symbol: str) -> Dict[str, Any]:
        yf_symbol = f"{symbol.upper()}-USD"
        try:
            ticker = yf.Ticker(yf_symbol)
            hist = ticker.history(period="2d")
            if not hist.empty and len(hist) >= 1:
                price = hist['Close'].iloc[-1]
                prev_close = hist['Close'].iloc[-2] if len(hist) > 1 else price
                change = price - prev_close
                pct = (change / prev_close) * 100 if prev_close else 0.0
                return {
                    "price": float(price), "change": float(change), "change_percent": float(pct),
                    "volume": int(hist['Volume'].iloc[-1]),
                    "market_cap": getattr(ticker.info, 'marketCap', price * 1000000) if hasattr(ticker, 'info') else price * 1000000
                }
        except Exception:
            pass
        return self._generate_mock_live_price(symbol)

    def _fetch_stock_candles(self, symbol: str, days: int) -> List[Dict[str, Any]]:
        try:
            ticker = yf.Ticker(symbol)
            hist = ticker.history(period=f"{days}d")
            candles = []
            if not hist.empty:
                for date, row in hist.iterrows():
                    candles.append({
                        "time": date.strftime("%Y-%m-%d"),
                        "open": float(row['Open']),
                        "high": float(row['High']),
                        "low": float(row['Low']),
                        "close": float(row['Close']),
                        "volume": int(row['Volume'])
                    })
                return candles
        except Exception:
            pass
        return []

    def _fetch_crypto_candles(self, symbol: str, days: int) -> List[Dict[str, Any]]:
        yf_symbol = f"{symbol.upper()}-USD"
        try:
            ticker = yf.Ticker(yf_symbol)
            hist = ticker.history(period=f"{days}d")
            candles = []
            if not hist.empty:
                for date, row in hist.iterrows():
                    candles.append({
                        "time": date.strftime("%Y-%m-%d"),
                        "open": float(row['Open']),
                        "high": float(row['High']),
                        "low": float(row['Low']),
                        "close": float(row['Close']),
                        "volume": int(row['Volume'])
                    })
                return candles
        except Exception:
            pass
        return []

    def _fetch_forex_rates(self) -> Dict[str, float]:
        # Mock exchange rates
        return {
            "EUR_USD": 1.08,
            "USD_INR": 83.45,
            "GBP_USD": 1.27,
            "USD_JPY": 155.60
        }

    # --- Generative Mock Generators ---

    def _generate_mock_live_price(self, symbol: str) -> Dict[str, Any]:
        # Determinate base price based on symbol name
        base_prices = {
            "AAPL": 175.0, "MSFT": 415.0, "TSLA": 170.0,
            "RELIANCE": 2850.0, "TCS": 3850.0, "INFY": 1420.0,
            "BTC": 67000.0, "ETH": 3500.0, "SOL": 160.0, "ADA": 0.45, "DOGE": 0.15
        }
        base = base_prices.get(symbol.upper(), 100.0)
        # Add random change [-3%, +3%]
        pct = random.uniform(-3.5, 3.5)
        price = base * (1 + pct / 100)
        change = price - base
        return {
            "price": round(price, 2),
            "change": round(change, 2),
            "change_percent": round(pct, 2),
            "volume": random.randint(500000, 20000000),
            "market_cap": round(price * random.randint(1000000, 20000000), 2)
        }

    def _generate_mock_candles(self, symbol: str, days: int) -> List[Dict[str, Any]]:
        # Generate random walk historical prices
        base_prices = {
            "AAPL": 175.0, "MSFT": 415.0, "TSLA": 170.0,
            "RELIANCE": 2850.0, "TCS": 3850.0, "INFY": 1420.0,
            "BTC": 67000.0, "ETH": 3500.0, "SOL": 160.0, "ADA": 0.45, "DOGE": 0.15
        }
        price = base_prices.get(symbol.upper(), 100.0)
        
        # Start the historical timeline
        end_date = datetime.datetime.utcnow()
        candles = []
        
        for d in range(days):
            date_str = (end_date - datetime.timedelta(days=days - d)).strftime("%Y-%m-%d")
            
            # Random daily return (drift + volatility)
            drift = 0.0005 # slight positive bias
            volatility = 0.02
            daily_return = drift + random.normalvariate(0, volatility)
            
            open_price = price
            close_price = price * (1 + daily_return)
            high_price = max(open_price, close_price) * (1 + abs(random.normalvariate(0, 0.01)))
            low_price = min(open_price, close_price) * (1 - abs(random.normalvariate(0, 0.01)))
            vol = random.randint(100000, 5000000)

            candles.append({
                "time": date_str,
                "open": round(open_price, 2),
                "high": round(high_price, 2),
                "low": round(low_price, 2),
                "close": round(close_price, 2),
                "volume": vol
            })
            # close becomes open for next day
            price = close_price

        return candles

    def _generate_mock_news(self, symbol: Optional[str] = None) -> List[Dict[str, Any]]:
        news_database = [
            {"title": "Federal Reserve signals steady interest rates amidst inflation concerns", "source": "Bloomberg", "summary": "The FOMC minutes suggest the board is waiting for more convincing data of decelerating inflation before dropping benchmark rates.", "url": "https://bloomberg.com"},
            {"title": "Tech stocks rally as AI expansion boosts server sales", "source": "Reuters", "summary": "Chipmakers and hardware providers see surging demand as enterprises accelerate adoption of machine learning infrastructure.", "url": "https://reuters.com"},
            {"title": "Cryptocurrency market shows resilience as institutional inflows spike", "source": "CoinDesk", "summary": "Spot ETFs see cumulative net buying over five consecutive trading sessions, lifting BTC and high-cap Altcoins.", "url": "https://coindesk.com"},
            {"title": "Stock markets face volume contraction as summer holidays approach", "source": "Financial Times", "summary": "Indices display low-volatility trading ranges with volumes tapering below the 30-day moving average.", "url": "https://ft.com"},
            {"title": "Retail volume spikes in option markets for high-growth companies", "source": "MarketWatch", "summary": "Speculative call option writing leads to dramatic implied volatility expansion in electric vehicle and semiconductor stocks.", "url": "https://marketwatch.com"}
        ]
        
        symbol_specific = {
            "BTC": [
                {"title": "Bitcoin difficulty touches new lifetime highs", "source": "Blockworks", "summary": "Mining operations continue expanding computing hash rate, securing the network but narrowing miner margins.", "url": "https://blockworks.co"},
                {"title": "Whale accumulation of Bitcoin hits 6-month peaks", "source": "CryptoQuant", "summary": "On-chain metrics show wallets holding 1,000+ BTC are buying actively, indicating institutional consolidation.", "url": "https://cryptoquant.com"}
            ],
            "ETH": [
                {"title": "Ethereum gas fees drop to historical lows as Layer 2 adoption scales", "source": "L2Beat", "summary": "Blobs and Dencun upgrade successfully migrate utility away from mainnet execution, saving fees for developers.", "url": "https://l2beat.com"},
                {"title": "Ethereum staking yields remain attractive for passive yields", "source": "Staking Rewards", "summary": "Liquid staking protocols see rising deposits, lock-up rates climb to 27% of total circulating supply.", "url": "https://stakingrewards.com"}
            ],
            "AAPL": [
                {"title": "Apple announces major hardware revisions featuring localized AI capabilities", "source": "TechCrunch", "summary": "New on-device neural processing cores will support advanced language modeling and contextual queries directly offline.", "url": "https://techcrunch.com"},
                {"title": "Apple supply chain registers rising orders for upcoming flagship products", "source": "Nikkei", "summary": "Manufacturing assembly hubs in Southeast Asia gear up for production increases ahead of autumn launch schedules.", "url": "https://nikkei.com"}
            ],
            "RELIANCE": [
                {"title": "Reliance Industries expands green hydrogen production facility", "source": "Economic Times", "summary": "Conglomerate commissions new electrolyzer production unit to fulfill carbon-neutral energy target schedules.", "url": "https://economictimes.indiatimes.com"},
                {"title": "Jio Platforms adds record monthly active subscribers", "source": "Mint", "summary": "Digital services division reports network expansions, reinforcing industry market leadership with steady ARPU.", "url": "https://livemint.com"}
            ]
        }

        # Select items
        items = []
        sym = symbol.upper() if symbol else ""
        if sym in symbol_specific:
            items.extend(symbol_specific[sym])
        
        # Fill to at least 5 items using general database
        random.shuffle(news_database)
        items.extend(news_database)
        items = items[:5]
        
        # Add published dates
        now = datetime.datetime.utcnow()
        for idx, item in enumerate(items):
            dt = now - datetime.timedelta(hours=idx * 4 + random.randint(0, 3))
            item["published_at"] = dt.isoformat()
            
        return items
