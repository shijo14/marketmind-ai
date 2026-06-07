import os
import numpy as np
import pandas as pd
from typing import List, Dict, Any, Tuple
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import PolynomialFeatures

# Try importing ONNX runtime for deep learning inference
try:
    import onnxruntime as ort
    ONNX_AVAILABLE = True
except ImportError:
    ONNX_AVAILABLE = False

class PredictionService:
    @staticmethod
    def predict_price_trend(candles: List[Dict[str, Any]], days_to_forecast: int = 7) -> Dict[str, Any]:
        """
        Generates a 7-day price prediction with trend analysis.
        Uses a local ONNX model if 'lstm_model.onnx' exists,
        otherwise falls back to a Polynomial/Linear Regression curve.
        """
        if not candles or len(candles) < 15:
            return {"error": "At least 15 historical candles are required for trend forecasting."}

        df = pd.DataFrame(candles)
        df["close"] = df["close"].astype(float)
        close_prices = df["close"].values
        dates = pd.to_datetime(df["time"]).tolist()

        # Check for local ONNX LSTM model
        onnx_model_path = os.path.join(os.path.dirname(__file__), "..", "lstm_model.onnx")
        
        if ONNX_AVAILABLE and os.path.exists(onnx_model_path):
            try:
                predictions, forecast_dates = PredictionService._predict_via_onnx(
                    close_prices, dates, onnx_model_path, days_to_forecast
                )
                model_used = "LSTM (ONNX Cloud-Trained)"
            except Exception:
                predictions, forecast_dates = PredictionService._predict_via_regression(
                    close_prices, dates, days_to_forecast
                )
                model_used = "Polynomial Regression (LSTM Fallback)"
        else:
            predictions, forecast_dates = PredictionService._predict_via_regression(
                close_prices, dates, days_to_forecast
            )
            model_used = "Polynomial Regression"

        # Calculate metrics
        last_price = float(close_prices[-1])
        predicted_end_price = float(predictions[-1])
        change_pct = ((predicted_end_price - last_price) / last_price) * 100
        
        trend = "Neutral"
        if change_pct > 1.5:
            trend = "Bullish"
        elif change_pct < -1.5:
            trend = "Bearish"

        # Format output
        forecast_data = []
        for i in range(len(predictions)):
            forecast_data.append({
                "time": forecast_dates[i].strftime("%Y-%m-%d"),
                "predicted_close": round(predictions[i], 2),
                # Upper and lower bounds represent standard prediction error channels
                "upper_bound": round(predictions[i] * (1 + (i + 1) * 0.008), 2),
                "lower_bound": round(predictions[i] * (1 - (i + 1) * 0.008), 2)
            })

        return {
            "model_used": model_used,
            "forecast": forecast_data,
            "summary": {
                "current_price": round(last_price, 2),
                "forecasted_price_7d": round(predicted_end_price, 2),
                "expected_return_pct": round(change_pct, 2),
                "predicted_trend": trend
            }
        }

    @staticmethod
    def _predict_via_regression(prices: np.ndarray, dates: List[Any], days_to_forecast: int) -> Tuple[List[float], List[Any]]:
        """
        Fits a 2nd degree polynomial regression to capture local curve trends (momentum)
        and projects it forward.
        """
        n = len(prices)
        # Use last 30 days for local momentum fitting
        fit_len = min(30, n)
        y = prices[-fit_len:].reshape(-1, 1)
        x = np.arange(fit_len).reshape(-1, 1)

        # Fit 2nd-degree polynomial
        poly = PolynomialFeatures(degree=2)
        x_poly = poly.fit_transform(x)

        model = LinearRegression()
        model.fit(x_poly, y)

        # Project
        future_x = np.arange(fit_len, fit_len + days_to_forecast).reshape(-1, 1)
        future_x_poly = poly.transform(future_x)
        future_y = model.predict(future_x_poly).flatten()

        # Sanity check: prevent unrealistic price collapses (keep > 10% of last price)
        last_price = prices[-1]
        for i in range(len(future_y)):
            if future_y[i] < last_price * 0.1:
                future_y[i] = last_price * 0.1

        # Dates projection
        last_date = dates[-1]
        future_dates = [last_date + pd.Timedelta(days=i+1) for i in range(days_to_forecast)]

        return future_y.tolist(), future_dates

    @staticmethod
    def _predict_via_onnx(prices: np.ndarray, dates: List[Any], model_path: str, days_to_forecast: int) -> Tuple[List[float], List[Any]]:
        """
        Loads local ONNX model and executes forward pass.
        Expects input shape: [1, 10, 1] (batch, sequence_length, features)
        """
        # Select session
        session = ort.InferenceSession(model_path)
        input_name = session.get_inputs()[0].name
        
        # Prepare inputs (using last 10 prices normalized to start from 1.0 to ensure scaling invariance)
        sequence_len = 10
        if len(prices) < sequence_len:
            raise ValueError("Insufficient sequence length for ONNX LSTM")

        recent_prices = prices[-sequence_len:].copy()
        base_price = recent_prices[0]
        # Normalize relative to starting price of sequence
        normalized_sequence = (recent_prices / base_price).astype(np.float32).reshape(1, sequence_len, 1)

        # Iterative auto-regressive forecasting
        predictions = []
        current_seq = normalized_sequence.copy()

        for _ in range(days_to_forecast):
            outputs = session.run(None, {input_name: current_seq})
            next_price_norm = float(outputs[0][0][0])
            predictions.append(next_price_norm * base_price)

            # Shift sequence: append prediction and drop first element
            new_input = np.append(current_seq[0, 1:, 0], next_price_norm).astype(np.float32).reshape(1, sequence_len, 1)
            current_seq = new_input

        # Dates projection
        last_date = dates[-1]
        future_dates = [last_date + pd.Timedelta(days=i+1) for i in range(days_to_forecast)]

        return predictions, future_dates
