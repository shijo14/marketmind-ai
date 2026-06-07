from typing import List, Dict, Any

class BacktestService:
    @staticmethod
    def run_backtest(
        candles: List[Dict[str, Any]],
        strategy: str,
        short_window: int = 50,
        long_window: int = 200,
        rsi_oversold: int = 30,
        rsi_overbought: int = 70,
        bb_period: int = 20,
        bb_std: float = 2.0
    ) -> Dict[str, Any]:
        """
        Runs a simulation of a trading strategy over historical candle data.
        Starting Capital: $10,000
        """
        if not candles or len(candles) < 20:
            return {
                "error": "Not enough historical data for backtesting. Needs at least 20 candles.",
                "summary": {},
                "trades": []
            }

        initial_capital = 10000.0
        cash = initial_capital
        position = 0.0 # Quantity of asset held
        is_holding = False
        entry_price = 0.0
        entry_time = ""
        trades = []
        
        # Equity curve tracking for Max Drawdown calculation
        equity_curve = []
        peak_equity = initial_capital
        max_drawdown = 0.0

        for i in range(1, len(candles)):
            current_candle = candles[i]
            prev_candle = candles[i - 1]
            
            close = float(current_candle["close"])
            time_str = current_candle["time"]

            # Current indicator values
            rsi = current_candle.get("rsi")
            prev_rsi = prev_candle.get("rsi")
            
            ema_short = current_candle.get("ema_50")
            prev_ema_short = prev_candle.get("ema_50")
            ema_long = current_candle.get("ema_200")
            prev_ema_long = prev_candle.get("ema_200")
            
            bb_lower = current_candle.get("bb_lower")
            bb_upper = current_candle.get("bb_upper")

            buy_signal = False
            sell_signal = False

            # --- Evaluate Signals ---
            if strategy == "RSI":
                if rsi is not None and prev_rsi is not None:
                    # Buy when RSI crosses above oversold line (reversal) or drops into it
                    if prev_rsi < rsi_oversold and rsi >= rsi_oversold:
                        buy_signal = True
                    # Sell when RSI crosses below overbought line
                    elif prev_rsi > rsi_overbought and rsi <= rsi_overbought:
                        sell_signal = True

            elif strategy == "EMA_CROSS":
                if ema_short is not None and ema_long is not None and prev_ema_short is not None and prev_ema_long is not None:
                    # Golden Cross: Short MA crosses above Long MA
                    if prev_ema_short <= prev_ema_long and ema_short > ema_long:
                        buy_signal = True
                    # Death Cross: Short MA crosses below Long MA
                    elif prev_ema_short >= prev_ema_long and ema_short < ema_long:
                        sell_signal = True

            elif strategy == "BOLLINGER":
                if bb_lower is not None and bb_upper is not None:
                    # Buy when price touches/drops below lower band
                    if close <= bb_lower:
                        buy_signal = True
                    # Sell when price touches/crosses above upper band
                    elif close >= bb_upper:
                        sell_signal = True

            # --- Execute Trades ---
            if not is_holding and buy_signal:
                # Buy asset with all cash
                position = cash / close
                entry_price = close
                entry_time = time_str
                is_holding = True
                cash = 0.0

            elif is_holding and sell_signal:
                # Sell all holdings
                exit_price = close
                trade_pnl = (exit_price - entry_price) * position
                trade_return = ((exit_price - entry_price) / entry_price) * 100
                cash = position * exit_price
                
                trades.append({
                    "type": "LONG",
                    "entry_time": entry_time,
                    "entry_price": round(entry_price, 2),
                    "exit_time": time_str,
                    "exit_price": round(exit_price, 2),
                    "pnl": round(trade_pnl, 2),
                    "return_pct": round(trade_return, 2)
                })
                
                position = 0.0
                is_holding = False

            # Update Equity curve
            current_equity = cash + (position * close)
            equity_curve.append(current_equity)

            # Max Drawdown Calculation
            if current_equity > peak_equity:
                peak_equity = current_equity
            
            drawdown = (peak_equity - current_equity) / peak_equity * 100
            if drawdown > max_drawdown:
                max_drawdown = drawdown

        # If holding at the end of data, simulate liquidating at last price
        if is_holding:
            final_candle = candles[-1]
            close = float(final_candle["close"])
            time_str = final_candle["time"]
            trade_pnl = (close - entry_price) * position
            trade_return = ((close - entry_price) / entry_price) * 100
            cash = position * close
            trades.append({
                "type": "LONG",
                "entry_time": entry_time,
                "entry_price": round(entry_price, 2),
                "exit_time": time_str,
                "exit_price": round(close, 2),
                "pnl": round(trade_pnl, 2),
                "return_pct": round(trade_return, 2)
            })

        final_equity = cash
        total_pnl = final_equity - initial_capital
        total_return = (total_pnl / initial_capital) * 100

        # Calculate Win Rate & Profit Factor
        winning_trades = [t for t in trades if t["pnl"] > 0]
        losing_trades = [t for t in trades if t["pnl"] <= 0]
        win_rate = (len(winning_trades) / len(trades) * 100) if trades else 0.0

        gross_profits = sum(t["pnl"] for t in winning_trades)
        gross_losses = abs(sum(t["pnl"] for t in losing_trades))
        profit_factor = (gross_profits / gross_losses) if gross_losses > 0 else (gross_profits if gross_profits > 0 else 1.0)

        summary = {
            "initial_capital": round(initial_capital, 2),
            "final_equity": round(final_equity, 2),
            "net_profit": round(total_pnl, 2),
            "return_pct": round(total_return, 2),
            "win_rate": round(win_rate, 2),
            "profit_factor": round(profit_factor, 2),
            "max_drawdown_pct": round(max_drawdown, 2),
            "total_trades": len(trades)
        }

        return {
            "summary": summary,
            "trades": trades
        }
