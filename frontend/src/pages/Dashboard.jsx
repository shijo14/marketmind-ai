import React, { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, Compass, LineChart, Globe, Landmark, ShieldAlert, Sparkles, ShoppingCart } from 'lucide-react';
import AiRecommendations from '../components/AiRecommendations';
import TopPicks from '../components/TopPicks';
import PurchaseModal from '../components/PurchaseModal';

export default function Dashboard({ setView, setSelectedSymbol, setSelectedAssetType, token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [portfolioData, setPortfolioData] = useState(null);

  // Purchase Modal states
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [purchaseSymbol, setPurchaseSymbol] = useState('');
  const [purchaseAssetType, setPurchaseAssetType] = useState('stock');
  const [purchasePrice, setPurchasePrice] = useState(0);

  const handleBuyAsset = (symbol, type, price) => {
    setPurchaseSymbol(symbol);
    setPurchaseAssetType(type);
    setPurchasePrice(price || 0);
    setPurchaseOpen(true);
  };

  useEffect(() => {
    fetchMarketData();
    if (token) {
      fetchPortfolioData();
    }
  }, [token]);

  const fetchPortfolioData = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/portfolio/summary', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const result = await response.json();
        setPortfolioData(result);
      }
    } catch (e) {
      console.error('Failed to fetch portfolio', e);
    }
  };

  const fetchMarketData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8000/api/market/summary');
      if (response.ok) {
        const result = await response.json();
        setData(result);
      } else {
        setError('Failed to load market summary data.');
      }
    } catch (e) {
      setError('Could not connect to the backend server.');
    } finally {
      setLoading(false);
    }
  };

  const handleAssetClick = (symbol, type) => {
    setSelectedSymbol(symbol);
    setSelectedAssetType(type);
    setView('analysis');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-120px)] space-y-3">
        <div className="w-10 h-10 border-4 border-accentIndigo border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm animate-pulse">Assembling live market intelligence feeds...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-120px)] space-y-4 max-w-md mx-auto text-center px-4">
        <ShieldAlert className="w-12 h-12 text-dangerRed" />
        <h3 className="text-lg font-bold text-white">Connection Error</h3>
        <p className="text-xs text-slate-400 leading-relaxed">{error}</p>
        <button 
          onClick={fetchMarketData}
          className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition text-xs font-semibold"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { top_gainers, top_losers, sentiment_index, active_assets, forex } = data || {};
  const economics = {
    interest_rate: { current: 5.25, direction: 'flat' },
    inflation_rate: { current: 3.4, direction: 'down' },
    gdp_growth: { current: 2.1, direction: 'up' },
    unemployment_rate: { current: 3.9, direction: 'up' }
  };

  // Get Sentiment Dial Details
  const getSentimentLabel = (score) => {
    if (score < 25) return { text: 'Extreme Fear', color: 'text-dangerRed' };
    if (score < 45) return { text: 'Fear', color: 'text-rose-400' };
    if (score < 55) return { text: 'Neutral', color: 'text-slate-400' };
    if (score < 75) return { text: 'Greed', color: 'text-emerald-400' };
    return { text: 'Extreme Greed', color: 'text-successGreen font-bold' };
  };
  const sentiment = getSentimentLabel(sentiment_index || 50);

  return (
    <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between relative overflow-hidden bg-gradient-to-r from-accentIndigo/10 via-transparent to-accentTeal/10">
        <div className="space-y-1 mb-4 md:mb-0">
          <h1 className="text-2xl font-extrabold text-white flex items-center space-x-2">
            <Sparkles className="w-6 h-6 text-accentIndigo" />
            <span>Market Intelligence Dashboard</span>
          </h1>
          <p className="text-xs text-slate-400">
            Real-time stock and cryptocurrency tracker, mathematical technical overlays, and forecasting.
          </p>
        </div>
        <div className="flex items-center space-x-2 text-[10px] bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-slate-400">
          <div className="w-2 h-2 rounded-full bg-successGreen animate-ping"></div>
          <span>Active Connections: <strong>Finnhub, CoinGecko, VADER Sentiment</strong></span>
        </div>
      </div>

      {/* User Portfolio Section */}
      {token && portfolioData && portfolioData.holdings && portfolioData.holdings.length > 0 && (
        <div className="glass-panel p-6 rounded-xl border border-accentIndigo/30 bg-accentIndigo/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 bg-accentIndigo/10 rounded-bl-full w-32 h-32 pointer-events-none"></div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2 mb-4">
            <Landmark className="w-5 h-5 text-accentTeal" />
            <span>Your Personal Portfolio</span>
          </h2>
          
          <div className="flex flex-col sm:flex-row gap-6 mb-6">
            <div className="bg-slate-900/60 p-4 rounded-lg flex-1 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1">Total Value</span>
              <span className="text-2xl font-black text-white">${portfolioData.summary.total_value.toLocaleString()}</span>
            </div>
            <div className="bg-slate-900/60 p-4 rounded-lg flex-1 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1">Total Return</span>
              <div className="flex items-baseline space-x-2">
                <span className={`text-2xl font-black ${portfolioData.summary.net_profit >= 0 ? 'text-successGreen' : 'text-dangerRed'}`}>
                  ${portfolioData.summary.net_profit > 0 ? '+' : ''}{portfolioData.summary.net_profit.toLocaleString()}
                </span>
                <span className={`text-xs font-semibold ${portfolioData.summary.net_profit >= 0 ? 'text-successGreen' : 'text-dangerRed'}`}>
                  ({portfolioData.summary.net_profit_percent > 0 ? '+' : ''}{portfolioData.summary.net_profit_percent.toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/60 text-[10px] text-slate-400 uppercase font-semibold">
                  <th className="py-2">Asset</th>
                  <th className="py-2 text-right">Holdings</th>
                  <th className="py-2 text-right">Avg Buy</th>
                  <th className="py-2 text-right">Current Price</th>
                  <th className="py-2 text-right">P/L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-xs">
                {portfolioData.holdings.map((hold, idx) => (
                  <tr 
                    key={idx}
                    onClick={() => handleAssetClick(hold.symbol, hold.asset_type)}
                    className="hover:bg-slate-800/40 cursor-pointer transition-all group"
                  >
                    <td className="py-3">
                      <span className="font-bold text-white group-hover:text-accentIndigo block">{hold.symbol}</span>
                    </td>
                    <td className="py-3 text-right font-medium text-slate-200">
                      {hold.quantity}
                    </td>
                    <td className="py-3 text-right text-slate-400">
                      ${hold.avg_buy_price.toLocaleString()}
                    </td>
                    <td className="py-3 text-right font-semibold text-slate-200">
                      ${hold.current_price.toLocaleString()}
                    </td>
                    <td className={`py-3 text-right font-bold ${hold.pnl >= 0 ? 'text-successGreen' : 'text-dangerRed'}`}>
                      {hold.pnl > 0 ? '+' : ''}{hold.pnl.toLocaleString()} ({hold.pnl_percent > 0 ? '+' : ''}{hold.pnl_percent.toFixed(2)}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI Daily Briefing */}
      {token && <AiRecommendations token={token} />}

      {/* AI Top Suggestions & Buying */}
      <TopPicks 
        token={token}
        onSelectAsset={handleAssetClick}
        onBuyAsset={handleBuyAsset}
      />

      {/* Sentiment & Quick Stats Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sentiment Index Card */}
        <div className="glass-panel p-6 rounded-xl flex flex-col items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-400 flex items-center space-x-2 self-start">
            <Compass className="w-4.5 h-4.5 text-accentIndigo" />
            <span>Market Sentiment Index</span>
          </h3>
          <div className="py-6 flex flex-col items-center space-y-2">
            <div className={`text-5xl font-black glow-text ${sentiment.color}`}>
              {sentiment_index}%
            </div>
            <span className={`text-sm font-medium ${sentiment.color}`}>
              {sentiment.text}
            </span>
          </div>
          <p className="text-[10px] text-slate-500 text-center leading-relaxed">
            Sentiment index calculated based on percentage of default assets moving positively in the last 24h window.
          </p>
        </div>

        {/* Top Gainers Card */}
        <div className="glass-panel p-6 rounded-xl">
          <h3 className="text-sm font-semibold text-slate-400 mb-4 flex items-center space-x-2">
            <ArrowUpRight className="w-4.5 h-4.5 text-successGreen" />
            <span>Top Gainers (24h)</span>
          </h3>
          <div className="space-y-3">
            {top_gainers?.slice(0, 4).map((asset, idx) => (
              <div 
                key={idx}
                onClick={() => handleAssetClick(asset.symbol, asset.asset_type)}
                className="flex items-center justify-between text-xs p-2 rounded-lg hover:bg-slate-800/40 border border-transparent hover:border-slate-800 cursor-pointer transition-all"
              >
                <div>
                  <span className="font-bold text-white block">{asset.symbol}</span>
                  <span className="text-[10px] text-slate-500">{asset.name}</span>
                </div>
                <div className="text-right">
                  <span className="font-semibold text-slate-200 block">${asset.price.toLocaleString()}</span>
                  <span className="text-successGreen font-medium flex items-center justify-end text-[10px]">
                    +{asset.change_percent.toFixed(2)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Losers Card */}
        <div className="glass-panel p-6 rounded-xl">
          <h3 className="text-sm font-semibold text-slate-400 mb-4 flex items-center space-x-2">
            <ArrowDownRight className="w-4.5 h-4.5 text-dangerRed" />
            <span>Top Losers (24h)</span>
          </h3>
          <div className="space-y-3">
            {top_losers?.slice(0, 4).map((asset, idx) => (
              <div 
                key={idx}
                onClick={() => handleAssetClick(asset.symbol, asset.asset_type)}
                className="flex items-center justify-between text-xs p-2 rounded-lg hover:bg-slate-800/40 border border-transparent hover:border-slate-800 cursor-pointer transition-all"
              >
                <div>
                  <span className="font-bold text-white block">{asset.symbol}</span>
                  <span className="text-[10px] text-slate-500">{asset.name}</span>
                </div>
                <div className="text-right">
                  <span className="font-semibold text-slate-200 block">${asset.price.toLocaleString()}</span>
                  <span className="text-dangerRed font-medium flex items-center justify-end text-[10px]">
                    {asset.change_percent.toFixed(2)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Asset Tracker Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Crypto Feed */}
        <div className="glass-panel p-6 rounded-xl">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center space-x-2 border-b border-slate-800 pb-2">
            <Compass className="w-4.5 h-4.5 text-accentTeal" />
            <span>Cryptocurrency Tracker</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/60 text-[10px] text-slate-500 uppercase font-semibold">
                  <th className="py-2.5">Asset</th>
                  <th className="py-2.5 text-right">Price (USD)</th>
                  <th className="py-2.5 text-right">24h Change</th>
                  <th className="py-2.5 text-right hidden sm:table-cell">Market Cap</th>
                  {token && <th className="py-2.5 text-center">Buy</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-xs">
                {data?.cryptos?.map((coin, idx) => {
                  const isUp = coin.change_percent >= 0;
                  return (
                    <tr 
                      key={idx}
                      onClick={() => handleAssetClick(coin.symbol, 'crypto')}
                      className="hover:bg-slate-800/35 cursor-pointer transition-all group"
                    >
                      <td className="py-3 pr-2">
                        <span className="font-bold text-white group-hover:text-accentIndigo transition-all block">{coin.symbol}</span>
                        <span className="text-[10px] text-slate-500">{coin.name}</span>
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-200">
                        ${coin.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className={`py-3 text-right font-medium ${isUp ? 'text-successGreen' : 'text-dangerRed'}`}>
                        {isUp ? '+' : ''}{coin.change_percent.toFixed(2)}%
                      </td>
                      <td className="py-3 text-right text-slate-400 hidden sm:table-cell">
                        ${(coin.market_cap / 1e9).toFixed(1)}B
                      </td>
                      {token && (
                        <td className="py-3 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBuyAsset(coin.symbol, 'crypto', coin.price);
                            }}
                            className="p-1 hover:bg-successGreen/10 text-successGreen rounded transition-all cursor-pointer inline-flex items-center justify-center"
                            title={`Buy ${coin.symbol}`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stocks Feed */}
        <div className="glass-panel p-6 rounded-xl">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center space-x-2 border-b border-slate-800 pb-2">
            <LineChart className="w-4.5 h-4.5 text-accentIndigo" />
            <span>Stock Tracker (US & Indian presets)</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/60 text-[10px] text-slate-500 uppercase font-semibold">
                  <th className="py-2.5">Ticker</th>
                  <th className="py-2.5 text-right">Price</th>
                  <th className="py-2.5 text-right">24h Change</th>
                  <th className="py-2.5 text-right hidden sm:table-cell">Volume</th>
                  {token && <th className="py-2.5 text-center">Buy</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-xs">
                {data?.stocks?.map((stock, idx) => {
                  const isUp = stock.change_percent >= 0;
                  return (
                    <tr 
                      key={idx}
                      onClick={() => handleAssetClick(stock.symbol, 'stock')}
                      className="hover:bg-slate-800/35 cursor-pointer transition-all group"
                    >
                      <td className="py-3 pr-2">
                        <span className="font-bold text-white group-hover:text-accentIndigo transition-all block">{stock.symbol}</span>
                        <span className="text-[10px] text-slate-500">{stock.name}</span>
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-200">
                        ${stock.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className={`py-3 text-right font-medium ${isUp ? 'text-successGreen' : 'text-dangerRed'}`}>
                        {isUp ? '+' : ''}{stock.change_percent.toFixed(2)}%
                      </td>
                      <td className="py-3 text-right text-slate-400 hidden sm:table-cell">
                        {(stock.volume / 1e6).toFixed(1)}M
                      </td>
                      {token && (
                        <td className="py-3 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBuyAsset(stock.symbol, 'stock', stock.price);
                            }}
                            className="p-1 hover:bg-successGreen/10 text-successGreen rounded transition-all cursor-pointer inline-flex items-center justify-center"
                            title={`Buy ${stock.symbol}`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Forex and Economic Dashboard Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Forex Card */}
        <div className="glass-panel p-6 rounded-xl lg:col-span-1">
          <h3 className="text-sm font-semibold text-slate-400 mb-4 flex items-center space-x-2">
            <Globe className="w-4.5 h-4.5 text-accentIndigo" />
            <span>Forex Exchange Rates</span>
          </h3>
          <div className="space-y-3.5">
            {forex && Object.entries(forex).map(([pair, rate], idx) => (
              <div key={idx} className="flex justify-between items-center text-xs text-slate-300 border-b border-slate-800/40 pb-2">
                <span className="font-semibold text-slate-400">{pair.replace('_', ' / ')}</span>
                <span className="font-mono font-bold text-slate-200">{rate}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Macroeconomic Dashboard Card */}
        <div className="glass-panel p-6 rounded-xl lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-400 mb-4 flex items-center space-x-2">
            <Landmark className="w-4.5 h-4.5 text-accentTeal" />
            <span>Macroeconomic Dashboard (FRED Data Sources)</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Interest Rate */}
            <div className="bg-slate-950/40 p-4 border border-slate-900 rounded-xl">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">
                Interest Rate
              </span>
              <div className="flex items-baseline space-x-1.5 mt-2">
                <span className="text-xl font-bold text-white">{economics.interest_rate.current}%</span>
                <span className="text-[9px] text-slate-400">Flat</span>
              </div>
              <p className="text-[9px] text-slate-600 mt-1 leading-normal">
                US Federal Funds target rate.
              </p>
            </div>

            {/* Inflation Rate */}
            <div className="bg-slate-950/40 p-4 border border-slate-900 rounded-xl">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">
                Inflation (CPI)
              </span>
              <div className="flex items-baseline space-x-1.5 mt-2">
                <span className="text-xl font-bold text-emerald-400">{economics.inflation_rate.current}%</span>
                <span className="text-[9px] text-emerald-500">Down</span>
              </div>
              <p className="text-[9px] text-slate-600 mt-1 leading-normal">
                12-month change in Consumer Price Index.
              </p>
            </div>

            {/* GDP Growth */}
            <div className="bg-slate-950/40 p-4 border border-slate-900 rounded-xl">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">
                Real GDP Growth
              </span>
              <div className="flex items-baseline space-x-1.5 mt-2">
                <span className="text-xl font-bold text-white">+{economics.gdp_growth.current}%</span>
                <span className="text-[9px] text-slate-400">Up</span>
              </div>
              <p className="text-[9px] text-slate-600 mt-1 leading-normal">
                Quarterly annualized growth rate.
              </p>
            </div>

            {/* Unemployment Rate */}
            <div className="bg-slate-950/40 p-4 border border-slate-900 rounded-xl">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">
                Unemployment
              </span>
              <div className="flex items-baseline space-x-1.5 mt-2">
                <span className="text-xl font-bold text-rose-400">{economics.unemployment_rate.current}%</span>
                <span className="text-[9px] text-rose-500">Up</span>
              </div>
              <p className="text-[9px] text-slate-600 mt-1 leading-normal">
                U-3 measure of total unemployed labor force.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Purchase Modal overlay */}
      <PurchaseModal
        isOpen={purchaseOpen}
        onClose={() => setPurchaseOpen(false)}
        symbol={purchaseSymbol}
        assetType={purchaseAssetType}
        currentPrice={purchasePrice}
        token={token}
        onSuccess={fetchPortfolioData}
      />
    </div>
  );
}
