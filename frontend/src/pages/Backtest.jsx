import React, { useState } from 'react';
import { Play, Calendar, DollarSign, Percent, TrendingUp, HelpCircle, ShieldAlert } from 'lucide-react';

export default function Backtest({ token }) {
  const [symbol, setSymbol] = useState('BTC');
  const [assetType, setAssetType] = useState('crypto');
  const [strategy, setStrategy] = useState('RSI');
  
  // Strategy Parameters
  const [shortWindow, setShortWindow] = useState(50);
  const [longWindow, setLongWindow] = useState(200);
  const [rsiOversold, setRsiOversold] = useState(30);
  const [rsiOverbought, setRsiOverbought] = useState(70);
  const [bbPeriod, setBbPeriod] = useState(20);
  const [bbStd, setBbStd] = useState(2.0);

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  const handleRunBacktest = async (e) => {
    e.preventDefault();
    if (!token) {
      alert('You must be signed in to execute backtesting simulations.');
      return;
    }

    setLoading(true);
    setError('');
    setResults(null);

    try {
      const response = await fetch('http://localhost:8000/api/backtest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          symbol: symbol.toUpperCase(),
          asset_type: assetType,
          strategy: strategy,
          short_window: parseInt(shortWindow),
          long_window: parseInt(longWindow),
          rsi_oversold: parseInt(rsiOversold),
          rsi_overbought: parseInt(rsiOverbought),
          bb_period: parseInt(bbPeriod),
          bb_std: parseFloat(bbStd)
        })
      });

      if (response.ok) {
        const data = await response.json();
        setResults(data.results);
      } else {
        const d = await response.json();
        setError(d.detail || 'Backtest failed to execute. Verify inputs.');
      }
    } catch (e) {
      setError('Could not connect to backtesting endpoint. Check backend.');
    } finally {
      setLoading(false);
    }
  };

  const getProfitColor = (pnl) => {
    return pnl >= 0 ? 'text-successGreen' : 'text-dangerRed';
  };

  return (
    <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
      {/* Page Title */}
      <div className="glass-panel p-6 rounded-2xl relative overflow-hidden bg-gradient-to-r from-accentTeal/10 via-transparent to-transparent">
        <h1 className="text-xl font-bold text-white flex items-center space-x-2">
          <Play className="w-5 h-5 text-accentTeal" />
          <span>Algorithmic Strategy Backtester</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Simulate buy/sell strategies over 180 days of historical data to verify trade efficiency and net win rates.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Sidebar form */}
        <div className="glass-panel p-6 rounded-xl lg:col-span-1">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 border-b border-slate-800 pb-2">
            Configure Backtest
          </h3>

          <form onSubmit={handleRunBacktest} className="space-y-4">
            {/* Symbol */}
            <div>
              <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                Asset Symbol
              </label>
              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-accentTeal"
                required
              />
            </div>

            {/* Asset Type */}
            <div>
              <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                Asset Type
              </label>
              <select
                value={assetType}
                onChange={(e) => setAssetType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
              >
                <option value="crypto">Crypto</option>
                <option value="stock">Stock</option>
              </select>
            </div>

            {/* Strategy */}
            <div>
              <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                Trading Strategy
              </label>
              <select
                value={strategy}
                onChange={(e) => setStrategy(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
              >
                <option value="RSI">RSI Reversal</option>
                <option value="EMA_CROSS">EMA Golden/Death Cross</option>
                <option value="BOLLINGER">Bollinger Band Touch</option>
              </select>
            </div>

            {/* Strategy Specific inputs */}
            {strategy === 'RSI' && (
              <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3">
                <div>
                  <label className="text-[9px] text-slate-500 font-bold block mb-1">OVERSOLD</label>
                  <input
                    type="number"
                    value={rsiOversold}
                    onChange={(e) => setRsiOversold(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-500 font-bold block mb-1">OVERBOUGHT</label>
                  <input
                    type="number"
                    value={rsiOverbought}
                    onChange={(e) => setRsiOverbought(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            )}

            {strategy === 'EMA_CROSS' && (
              <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3">
                <div>
                  <label className="text-[9px] text-slate-500 font-bold block mb-1">SHORT EMA</label>
                  <input
                    type="number"
                    value={shortWindow}
                    onChange={(e) => setShortWindow(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-500 font-bold block mb-1">LONG EMA</label>
                  <input
                    type="number"
                    value={longWindow}
                    onChange={(e) => setLongWindow(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            )}

            {strategy === 'BOLLINGER' && (
              <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3">
                <div>
                  <label className="text-[9px] text-slate-500 font-bold block mb-1">PERIOD</label>
                  <input
                    type="number"
                    value={bbPeriod}
                    onChange={(e) => setBbPeriod(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-500 font-bold block mb-1">STD DEV</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bbStd}
                    onChange={(e) => setBbStd(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 mt-2 bg-accentTeal hover:bg-accentTeal/90 text-white rounded-lg font-bold text-xs shadow-glow transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Running...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run Backtest</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right main results window */}
        <div className="lg:col-span-3 space-y-6">
          {error && (
            <div className="bg-dangerRed/10 border border-dangerRed/20 text-dangerRed p-4 rounded-xl flex items-start space-x-2.5 text-xs">
              <ShieldAlert className="w-4 h-4 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {results ? (
            <div className="space-y-6 animate-fadeIn">
              {/* Metrics cards grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Net Return Card */}
                <div className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl relative overflow-hidden">
                  <span className="text-[10px] text-slate-500 font-semibold uppercase block">
                    Net Returns
                  </span>
                  <div className="flex items-baseline space-x-1.5 mt-1.5">
                    <span className={`text-lg font-black ${getProfitColor(results.summary.net_profit)}`}>
                      {results.summary.return_pct >= 0 ? '+' : ''}
                      {results.summary.return_pct.toFixed(2)}%
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-400">
                    Profit: ${results.summary.net_profit.toLocaleString()}
                  </span>
                </div>

                {/* Win Rate Card */}
                <div className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl">
                  <span className="text-[10px] text-slate-500 font-semibold uppercase block">
                    Win Rate
                  </span>
                  <div className="flex items-baseline space-x-1.5 mt-1.5">
                    <span className="text-lg font-black text-white">
                      {results.summary.win_rate.toFixed(1)}%
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-400">
                    Profit factor: {results.summary.profit_factor.toFixed(2)}
                  </span>
                </div>

                {/* Max Drawdown Card */}
                <div className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl">
                  <span className="text-[10px] text-slate-500 font-semibold uppercase block">
                    Max Drawdown
                  </span>
                  <div className="flex items-baseline space-x-1.5 mt-1.5">
                    <span className="text-lg font-black text-dangerRed">
                      -{results.summary.max_drawdown_pct.toFixed(2)}%
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500">
                    Max equity peak-to-valley loss.
                  </span>
                </div>

                {/* Total Trades Card */}
                <div className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl">
                  <span className="text-[10px] text-slate-500 font-semibold uppercase block">
                    Executed Trades
                  </span>
                  <div className="flex items-baseline space-x-1.5 mt-1.5">
                    <span className="text-lg font-black text-slate-200">
                      {results.summary.total_trades}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-400">
                    Initial cap: ${results.summary.initial_capital.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Transactions list */}
              <div className="glass-panel p-6 rounded-xl flex flex-col justify-between">
                <h3 className="text-xs font-semibold text-slate-300 mb-4 uppercase tracking-wider flex items-center space-x-2 border-b border-slate-800 pb-2">
                  <Calendar className="w-4 h-4 text-accentTeal" />
                  <span>Transaction Ledger</span>
                </h3>

                <div className="overflow-x-auto max-h-[400px] overflow-y-auto pr-1">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-[10px] text-slate-500 uppercase font-semibold">
                        <th className="py-2">Trade #</th>
                        <th className="py-2">Entry</th>
                        <th className="py-2">Exit</th>
                        <th className="py-2 text-right">Entry Price</th>
                        <th className="py-2 text-right">Exit Price</th>
                        <th className="py-2 text-right">Return (%)</th>
                        <th className="py-2 text-right">Profit ($)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40 text-xs text-slate-300">
                      {results.trades && results.trades.length > 0 ? (
                        results.trades.map((trade, idx) => (
                          <tr key={idx} className="hover:bg-slate-900/30">
                            <td className="py-2.5 font-bold text-slate-500">#{idx + 1}</td>
                            <td className="py-2.5">
                              <span className="block font-medium">{trade.entry_time}</span>
                            </td>
                            <td className="py-2.5">
                              <span className="block font-medium">{trade.exit_time}</span>
                            </td>
                            <td className="py-2.5 text-right font-mono">${trade.entry_price.toLocaleString()}</td>
                            <td className="py-2.5 text-right font-mono">${trade.exit_price.toLocaleString()}</td>
                            <td className={`py-2.5 text-right font-bold ${getProfitColor(trade.pnl)}`}>
                              {trade.return_pct >= 0 ? '+' : ''}
                              {trade.return_pct.toFixed(2)}%
                            </td>
                            <td className={`py-2.5 text-right font-bold font-mono ${getProfitColor(trade.pnl)}`}>
                              {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toLocaleString()}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-600 text-xs">
                            No trades triggered during backtest window
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel p-16 text-center rounded-2xl flex flex-col items-center justify-center space-y-3">
              <Play className="w-10 h-10 text-slate-500 fill-current" />
              <h3 className="font-bold text-white text-base">Run a Strategy Backtest</h3>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                Fill in the details on the left sidebar and click "Run Backtest" to evaluate trading strategy returns based on historical price ticks.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
