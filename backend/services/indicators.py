import pandas as pd
import numpy as np
import ta
from typing import List, Dict, Any, Tuple
from typing import List, Dict, Any, Tuple

class IndicatorService:
    @staticmethod
    def compute_all_indicators(candles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Receives candle list and appends technical indicator calculations.
        Returns a dictionary containing charts and the latest values.
        """
        if not candles or len(candles) < 5:
            return {"candles": candles, "latest": {}}

        df = pd.DataFrame(candles)
        df["close"] = df["close"].astype(float)
        df["high"] = df["high"].astype(float)
        df["low"] = df["low"].astype(float)
        df["open"] = df["open"].astype(float)
        df["volume"] = df["volume"].astype(float)

        # 1. Moving Averages
        df["sma_50"] = df["close"].rolling(window=min(50, len(df))).mean()
        df["sma_200"] = df["close"].rolling(window=min(200, len(df))).mean()
        df["ema_50"] = df["close"].ewm(span=min(50, len(df)), adjust=False).mean()
        df["ema_200"] = df["close"].ewm(span=min(200, len(df)), adjust=False).mean()

        # 2. RSI with Wilders Smoothing (Matches TradingView)
        df["rsi"] = IndicatorService.calculate_wilders_rsi(df["close"], 14)

        # 3. MACD (12, 26, 9)
        ema_12 = df["close"].ewm(span=12, adjust=False).mean()
        ema_26 = df["close"].ewm(span=26, adjust=False).mean()
        df["macd_line"] = ema_12 - ema_26
        df["macd_signal"] = df["macd_line"].ewm(span=9, adjust=False).mean()
        df["macd_hist"] = df["macd_line"] - df["macd_signal"]

        # 4. Bollinger Bands (20, 2)
        bb_period = min(20, len(df))
        df["bb_middle"] = df["close"].rolling(window=bb_period).mean()
        df["bb_std"] = df["close"].rolling(window=bb_period).std()
        df["bb_upper"] = df["bb_middle"] + (df["bb_std"] * 2)
        df["bb_lower"] = df["bb_middle"] - (df["bb_std"] * 2)

        # 5. ADX (Trend Strength) using ta library
        try:
            adx_ind = ta.trend.ADXIndicator(high=df["high"], low=df["low"], close=df["close"], window=14)
            df["adx"] = adx_ind.adx()
        except:
            df["adx"] = 0.0

        # 6. Candlestick Patterns (Doji, Hammer, Engulfing)
        df["pattern"] = "None"
        for i in range(1, len(df)):
            op, hi, lo, cl = df["open"].iloc[i], df["high"].iloc[i], df["low"].iloc[i], df["close"].iloc[i]
            prev_op, prev_cl = df["open"].iloc[i-1], df["close"].iloc[i-1]
            body_size = abs(cl - op)
            upper_shadow = hi - max(op, cl)
            lower_shadow = min(op, cl) - lo
            avg_body = df["close"].iloc[max(0, i-10):i].sub(df["open"].iloc[max(0, i-10):i]).abs().mean()
            
            if body_size <= 0.1 * (hi - lo) and (hi - lo) > avg_body:
                df.at[df.index[i], "pattern"] = "Doji"
            elif lower_shadow > 2 * body_size and upper_shadow < 0.2 * body_size and (hi - lo) > avg_body:
                df.at[df.index[i], "pattern"] = "Hammer"
            elif (prev_cl < prev_op) and (cl > op) and (cl > prev_op) and (op < prev_cl):
                df.at[df.index[i], "pattern"] = "Bullish Engulfing"
            elif (prev_cl > prev_op) and (cl < op) and (cl < prev_op) and (op > prev_cl):
                df.at[df.index[i], "pattern"] = "Bearish Engulfing"

        # 7. Support & Resistance levels
        support_levels, resistance_levels = IndicatorService.detect_support_resistance(df)

        # Replace NaN with None for JSON serialization
        df = df.replace({np.nan: None})

        # Re-convert to list of records
        calculated_candles = df.to_dict(orient="records")

        # Get latest values for fast check
        last_row = calculated_candles[-1]
        latest = {
            "price": last_row.get("close"),
            "rsi": last_row.get("rsi"),
            "macd": {
                "macd": last_row.get("macd_line"),
                "signal": last_row.get("macd_signal"),
                "hist": last_row.get("macd_hist")
            },
            "bollinger": {
                "upper": last_row.get("bb_upper"),
                "middle": last_row.get("bb_middle"),
                "lower": last_row.get("bb_lower")
            },
            "ema50": last_row.get("ema_50"),
            "ema200": last_row.get("ema_200"),
            "adx": last_row.get("adx"),
            "pattern": last_row.get("pattern", "None"),
            "support_levels": support_levels,
            "resistance_levels": resistance_levels
        }

        return {
            "candles": calculated_candles,
            "latest": latest
        }

    @staticmethod
    def calculate_wilders_rsi(close_series: pd.Series, period: int = 14) -> pd.Series:
        """
        Calculates RSI using Wilders Smoothing (MMA) which matches TradingView exactly.
        """
        delta = close_series.diff()
        gain = delta.clip(lower=0)
        loss = -delta.clip(upper=0)

        # First average gain/loss are standard SMAs
        avg_gain = gain.rolling(window=period, min_periods=period).mean()
        avg_loss = loss.rolling(window=period, min_periods=period).mean()

        # Wilders smoothing: avg_gain = (prev_avg_gain * (period - 1) + current_gain) / period
        # We can implement this fast in pandas:
        for i in range(period, len(close_series)):
            avg_gain.iloc[i] = (avg_gain.iloc[i-1] * (period - 1) + gain.iloc[i]) / period
            avg_loss.iloc[i] = (avg_loss.iloc[i-1] * (period - 1) + loss.iloc[i]) / period

        rs = avg_gain / avg_loss
        rsi = 100 - (100 / (1 + rs))
        return rsi

    @staticmethod
    def detect_support_resistance(df: pd.DataFrame, window: int = 5) -> Tuple[List[float], List[float]]:
        """
        Detects fractal support and resistance levels.
        A low is a support if it is the lowest low in [i-window, i+window]
        A high is a resistance if it is the highest high in [i-window, i+window]
        """
        supports = []
        resistances = []
        n = len(df)

        if n <= window * 2:
            return [], []

        for i in range(window, n - window):
            current_low = df["low"].iloc[i]
            current_high = df["high"].iloc[i]

            # Check if lowest low in neighborhood
            is_support = True
            for j in range(i - window, i + window + 1):
                if df["low"].iloc[j] < current_low:
                    is_support = False
                    break
            if is_support:
                supports.append(float(current_low))

            # Check if highest high in neighborhood
            is_resistance = True
            for j in range(i - window, i + window + 1):
                if df["high"].iloc[j] > current_high:
                    is_resistance = False
                    break
            if is_resistance:
                resistances.append(float(current_high))

        # Cluster levels that are very close to reduce clutter
        # We group levels within 1.5% of each other and take the average
        supports = IndicatorService._cluster_levels(supports, threshold=0.015)
        resistances = IndicatorService._cluster_levels(resistances, threshold=0.015)

        return supports, resistances

    @staticmethod
    def _cluster_levels(levels: List[float], threshold: float = 0.015) -> List[float]:
        if not levels:
            return []
        
        levels = sorted(levels)
        clustered = []
        current_cluster = [levels[0]]

        for val in levels[1:]:
            # If the value is within threshold of the cluster average, add it
            avg = sum(current_cluster) / len(current_cluster)
            if (val - avg) / avg <= threshold:
                current_cluster.append(val)
            else:
                clustered.append(round(sum(current_cluster) / len(current_cluster), 2))
                current_cluster = [val]
        
        clustered.append(round(sum(current_cluster) / len(current_cluster), 2))
        return clustered
