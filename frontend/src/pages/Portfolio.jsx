import React, { useState, useEffect } from 'react';
import { Briefcase, PlusCircle, Trash, DollarSign, PieChart, TrendingUp, HelpCircle } from 'lucide-react';
import Chart from 'react-apexcharts';

export default function Portfolio({ token }) {
  const [data, setData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Logger Form States
  const [symbol, setSymbol] = useState('');
  const [assetType, setAssetType] = useState('crypto');
  const [txType, setTxType] = useState('BUY');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    if (token) {
      fetchPortfolioData();
      fetchTransactions();
    }
  }, [token]);

  const fetchPortfolioData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8000/api/portfolio/summary', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const result = await response.json();
        setData(result);
      } else {
        setError('Failed to compute portfolio data.');
      }
    } catch (e) {
      setError('Could not connect to portfolio services.');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/portfolio/transactions', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const result = await response.json();
        setTransactions(result);
      }
    } catch (e) {}
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!symbol.trim() || !quantity || !price) return;
    
    setFormLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/portfolio/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          symbol: symbol.trim().toUpperCase(),
          asset_type: assetType,
          type: txType,
          quantity: parseFloat(quantity),
          price: parseFloat(price)
        })
      });

      if (response.ok) {
        // Reset form
        setSymbol('');
        setQuantity('');
        setPrice('');
        // Re-fetch data
        await fetchPortfolioData();
        await fetchTransactions();
      } else {
        const d = await response.json();
        alert(d.detail || 'Failed to log transaction.');
      }
    } catch (e) {
      alert('Error writing transaction data.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteTransaction = async (txId) => {
    if (!window.confirm('Are you sure you want to delete this transaction record? This will recompute your average buy costs.')) return;
    try {
      const response = await fetch(`http://localhost:8000/api/portfolio/transactions/${txId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        await fetchPortfolioData();
        await fetchTransactions();
      } else {
        alert('Failed to delete transaction.');
      }
    } catch (e) {
      alert('Connection error deleting transaction.');
    }
  };

  if (!token) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-120px)] space-y-4 max-w-md mx-auto text-center px-4">
        <Briefcase className="w-12 h-12 text-accentIndigo" />
        <h3 className="text-lg font-bold text-white">Portfolio Manager</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Log purchases, monitor asset weights, and track your total net returns. Please sign in or register to construct your portfolio.
        </p>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-120px)] space-y-3">
        <div className="w-8 h-8 border-3 border-accentIndigo border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-xs animate-pulse">Calculating weighted average buy costs...</p>
      </div>
    );
  }

  const summary = data?.summary || { total_value: 0, total_cost: 0, net_profit: 0, net_profit_percent: 0 };
  const holdings = data?.holdings || [];
  const allocations = data?.allocations || [];

  const getProfitColor = (pnl) => {
    return pnl >= 0 ? 'text-successGreen' : 'text-dangerRed';
  };

  // Setup Pie Chart options
  const donutSeries = allocations.map(a => a.current_value);
  const donutLabels = allocations.map(a => a.symbol);
  
  const donutOptions = {
    chart: { type: 'donut', background: 'transparent' },
    labels: donutLabels,
    colors: ['#6366f1', '#14b8a6', '#f43f5e', '#8b5cf6', '#10b981', '#f59e0b'],
    stroke: { colors: ['transparent'] },
    legend: { position: 'bottom', labels: { colors: '#f1f5f9' } },
    plotOptions: {
      pie: {
        donut: {
          labels: {
            show: true,
            name: { show: true, color: '#94a3b8', fontSize: '12px' },
            value: { show: true, color: '#f1f5f9', fontSize: '18px', fontWeight: 'bold', formatter: (val) => `$${parseFloat(val).toFixed(0)}` },
            total: { show: true, color: '#f1f5f9', fontSize: '12px', label: 'Portfolio Value', formatter: () => `$${summary.total_value.toLocaleString(undefined, { maximumFractionDigits: 0 })}` }
          }
        }
      }
    },
    dataLabels: { enabled: false }
  };

  return (
    <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
      {/* Overview Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Value Card */}
        <div className="glass-panel p-6 rounded-xl relative overflow-hidden bg-gradient-to-r from-accentIndigo/5 to-transparent">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
            Current Valuation
          </span>
          <div className="text-3xl font-extrabold text-white glow-text">
            ${summary.total_value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span className="text-[10px] text-slate-500 mt-2 block">
            Cost Basis: ${summary.total_cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>

        {/* Net Profit Card */}
        <div className="glass-panel p-6 rounded-xl">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
            Total Return (P&L)
          </span>
          <div className={`text-3xl font-extrabold glow-text ${getProfitColor(summary.net_profit)}`}>
            {summary.net_profit >= 0 ? '+' : ''}
            ${summary.net_profit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span className={`text-xs font-semibold mt-2 block ${getProfitColor(summary.net_profit)}`}>
            {summary.net_profit_percent >= 0 ? '▲' : '▼'} {summary.net_profit_percent.toFixed(2)}% net returns
          </span>
        </div>

        {/* Holdings Weight Chart Card */}
        <div className="glass-panel p-6 rounded-xl flex items-center justify-between">
          <div className="w-[180px] h-[180px]">
            {allocations.length > 0 ? (
              <Chart options={donutOptions} series={donutSeries} type="donut" height="100%" />
            ) : (
              <div className="flex items-center justify-center h-full text-slate-600 text-xs text-center border border-dashed border-slate-800 rounded-lg">
                Add assets to view weights
              </div>
            )}
          </div>
          <div className="flex-1 pl-4 space-y-1.5 hidden sm:block">
            <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Top Holdings</span>
            {allocations.slice(0, 3).map((item, idx) => (
              <div key={idx} className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">{item.symbol}</span>
                <span className="text-slate-400">{item.value_pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Positions & Logger Row */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Positions Table (3 cols) */}
        <div className="glass-panel p-6 rounded-xl lg:col-span-3">
          <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center space-x-2 border-b border-slate-800 pb-2">
            <Briefcase className="w-4 h-4 text-accentIndigo" />
            <span>Current Asset Positions</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] text-slate-500 uppercase font-semibold">
                  <th className="py-2.5">Asset</th>
                  <th className="py-2.5 text-right">Balance</th>
                  <th className="py-2.5 text-right">Avg Unit Cost</th>
                  <th className="py-2.5 text-right">Market Price</th>
                  <th className="py-2.5 text-right">Total Cost</th>
                  <th className="py-2.5 text-right">Market Value</th>
                  <th className="py-2.5 text-right">PnL (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-xs text-slate-300">
                {holdings.length > 0 ? (
                  holdings.map((hold, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/20">
                      <td className="py-3">
                        <span className="font-bold text-white block">{hold.symbol}</span>
                        <span className="text-[10px] text-slate-500">{hold.name}</span>
                      </td>
                      <td className="py-3 text-right font-semibold">{hold.quantity}</td>
                      <td className="py-3 text-right font-mono">${hold.avg_buy_price.toLocaleString()}</td>
                      <td className="py-3 text-right font-mono">${hold.current_price.toLocaleString()}</td>
                      <td className="py-3 text-right font-mono">${hold.total_cost.toLocaleString()}</td>
                      <td className="py-3 text-right font-semibold font-mono">${hold.current_value.toLocaleString()}</td>
                      <td className={`py-3 text-right font-bold ${getProfitColor(hold.pnl)}`}>
                        <span className="block">{hold.pnl >= 0 ? '+' : ''}${hold.pnl.toLocaleString()}</span>
                        <span className="text-[9px] font-medium">{hold.pnl_percent.toFixed(2)}%</span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-600 text-xs">
                      No holdings logged. Use the panel on the right to log your first transaction!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Transaction Logger (1 col) */}
        <div className="glass-panel p-6 rounded-xl lg:col-span-1">
          <h3 className="text-sm font-semibold text-slate-200 mb-4 border-b border-slate-800 pb-2 flex items-center space-x-2">
            <PlusCircle className="w-4 h-4 text-accentIndigo" />
            <span>Log Transaction</span>
          </h3>

          <form onSubmit={handleAddTransaction} className="space-y-4">
            {/* Symbol */}
            <div>
              <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                Asset Symbol
              </label>
              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                placeholder="e.g. BTC, AAPL, RELIANCE"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-accentIndigo"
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
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-350 focus:outline-none"
              >
                <option value="crypto">Crypto</option>
                <option value="stock">Stock</option>
              </select>
            </div>

            {/* Type */}
            <div>
              <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                Transaction Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTxType('BUY')}
                  className={`py-1.5 text-xs font-bold rounded-lg border transition-all ${
                    txType === 'BUY'
                      ? 'bg-successGreen/15 border-successGreen/35 text-successGreen'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  BUY
                </button>
                <button
                  type="button"
                  onClick={() => setTxType('SELL')}
                  className={`py-1.5 text-xs font-bold rounded-lg border transition-all ${
                    txType === 'SELL'
                      ? 'bg-dangerRed/15 border-dangerRed/35 text-dangerRed'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  SELL
                </button>
              </div>
            </div>

            {/* Quantity */}
            <div>
              <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                Quantity
              </label>
              <input
                type="number"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 0.05 or 10"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-accentIndigo"
                required
              />
            </div>

            {/* Price */}
            <div>
              <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                Price per Unit (USD)
              </label>
              <input
                type="number"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 68000 or 170"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-accentIndigo"
                required
              />
            </div>

            <button
              type="submit"
              disabled={formLoading}
              className="w-full py-2.5 mt-2 bg-accentIndigo hover:bg-accentIndigo/95 disabled:bg-slate-800 text-white rounded-lg font-bold text-xs shadow-glow transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              {formLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <span>Log Transaction</span>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Transaction History Ledger Row */}
      <div className="glass-panel p-6 rounded-xl">
        <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center space-x-2 border-b border-slate-800 pb-2">
          <PieChart className="w-4 h-4 text-accentIndigo" />
          <span>Audit Log — Transaction History</span>
        </h3>

        <div className="overflow-x-auto max-h-[300px] overflow-y-auto pr-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-500 uppercase font-semibold">
                <th className="py-2">Date / Time</th>
                <th className="py-2">Asset</th>
                <th className="py-2">Type</th>
                <th className="py-2 text-right">Quantity</th>
                <th className="py-2 text-right">Execution Price</th>
                <th className="py-2 text-right">Total Cost</th>
                <th className="py-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-xs text-slate-300">
              {transactions.length > 0 ? (
                transactions.map((tx, idx) => {
                  const isBuy = tx.type?.toUpperCase() === "BUY" || tx.type === "BUY";
                  return (
                    <tr key={idx} className="hover:bg-slate-900/10">
                      <td className="py-2.5 text-slate-400">
                        {new Date(tx.timestamp).toLocaleString()}
                      </td>
                      <td className="py-2.5">
                        <span className="font-bold text-slate-200">{tx.symbol}</span>
                        <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded ml-1.5 uppercase font-medium">
                          {tx.asset_type}
                        </span>
                      </td>
                      <td className="py-2.5 font-bold">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isBuy ? 'bg-successGreen/10 text-successGreen border border-successGreen/15' : 'bg-dangerRed/10 text-dangerRed border border-dangerRed/15'
                        }`}>
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-mono">{tx.quantity}</td>
                      <td className="py-2.5 text-right font-mono">${tx.price.toLocaleString()}</td>
                      <td className="py-2.5 text-right font-mono">${(tx.quantity * tx.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="py-2.5 text-center">
                        <button
                          onClick={() => handleDeleteTransaction(tx.id)}
                          className="p-1 hover:bg-dangerRed/10 hover:text-dangerRed text-slate-500 rounded transition-all cursor-pointer"
                          title="Delete transaction log"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-600 text-xs">
                    No transactions recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
