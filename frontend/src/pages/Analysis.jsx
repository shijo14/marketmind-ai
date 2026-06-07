import React, { useState, useEffect } from 'react';
import { Search, Star, AlertTriangle, Newspaper, Bot, FileText, PlusCircle, Check, ShoppingCart, Bell } from 'lucide-react';
import TradingViewWidget from '../components/TradingViewWidget';
import IndicatorsSummary from '../components/IndicatorsSummary';
import PredictionChart from '../components/PredictionChart';
import TopPicks from '../components/TopPicks';
import PurchaseModal from '../components/PurchaseModal';

export default function Analysis({ symbol, assetType, setSymbol, setAssetType, token, setView }) {
  const [searchSymbol, setSearchSymbol] = useState(symbol);
  const [searchType, setSearchType] = useState(assetType);
  const [analysisData, setAnalysisData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isWatchlisted, setIsWatchlisted] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);

  useEffect(() => {
    if (symbol) {
      fetchAnalysis();
      checkWatchlistStatus();
    }
  }, [symbol, assetType]);

  const fetchAnalysis = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:8000/api/market/analysis?symbol=${symbol}&asset_type=${assetType}`);
      if (response.ok) {
        const result = await response.json();
        setAnalysisData(result);
      } else {
        setError('Asset analysis request failed. Verify symbol name and asset type.');
      }
    } catch (e) {
      setError('Could not connect to analysis endpoint. Ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const checkWatchlistStatus = async () => {
    if (!token) return;
    try {
      const r = await fetch('http://localhost:8000/api/watchlist', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (r.ok) {
        const list = await r.json();
        const found = list.some(item => item.symbol === symbol.toUpperCase());
        setIsWatchlisted(found);
      }
    } catch (e) {}
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchSymbol.trim()) return;
    setSymbol(searchSymbol.trim().toUpperCase());
    setAssetType(searchType);
  };

  const handleAddToWatchlist = async () => {
    if (!token) {
      alert('You must be signed in to add items to your watchlist.');
      return;
    }
    setWatchlistLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/watchlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          symbol: symbol,
          name: symbol,
          asset_type: assetType
        })
      });
      if (response.ok) {
        setIsWatchlisted(true);
      } else {
        const d = await response.json();
        alert(d.detail || 'Failed to add item to watchlist.');
      }
    } catch (e) {
      alert('Network error writing watchlist item.');
    } finally {
      setWatchlistLoading(false);
    }
  };

  const getSentimentBadgeClass = (score) => {
    if (score >= 0.2) return 'bg-successGreen/10 text-successGreen border-successGreen/25';
    if (score <= -0.2) return 'bg-dangerRed/10 text-dangerRed border-dangerRed/25';
    return 'bg-slate-800 text-slate-400 border-slate-700/50';
  };

  // Convert AI report markup text to clean paragraphs
  const renderAiReportText = (text) => {
    if (!text) return null;
    return text.split('\n').map((line, idx) => {
      if (line.startsWith('### ')) {
        return <h4 key={idx} className="text-sm font-bold text-accentIndigo mt-4 mb-2">{line.replace('### ', '')}</h4>;
      }
      if (line.startsWith('**Outlook: ')) {
        const outlook = line.replace('**Outlook: ', '').replace('**', '');
        let style = 'bg-slate-800 border-slate-700 text-slate-300';
        if (outlook.includes('BUY') || outlook.includes('BULLISH')) style = 'bg-successGreen/15 border-successGreen/20 text-successGreen';
        if (outlook.includes('SELL') || outlook.includes('BEARISH')) style = 'bg-dangerRed/15 border-dangerRed/20 text-dangerRed';
        return (
          <div key={idx} className={`my-3 p-3 rounded-lg border font-bold text-sm inline-block ${style}`}>
            Outlook: {outlook}
          </div>
        );
      }
      if (line.startsWith('- ')) {
        return <li key={idx} className="ml-5 list-disc text-slate-300 text-xs my-1">{line.substring(2)}</li>;
      }
      if (line.startsWith('**') && line.endsWith('**')) {
        return <p key={idx} className="text-xs text-white font-semibold my-2">{line.replace(/\*\*/g, '')}</p>;
      }
      return <p key={idx} className="text-xs text-slate-400 my-1 leading-relaxed">{line.replace(/\*\*/g, '')}</p>;
    });
  };

  return (
    <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
      {/* Search and Title Bar */}
      <div className="glass-panel p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <input
              type="text"
              value={searchSymbol}
              onChange={(e) => setSearchSymbol(e.target.value)}
              placeholder="Search ticker (e.g. BTC, AAPL)..."
              className="bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-accentIndigo w-full sm:w-[220px] transition-all"
            />
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          </div>
          <select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
          >
            <option value="stock">Stock</option>
            <option value="crypto">Crypto</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 bg-accentIndigo text-white rounded-lg hover:bg-accentIndigo/90 font-medium text-xs shadow-glow transition-all"
          >
            Analyze
          </button>
        </form>

        {symbol && (
          <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 border-slate-800/80 pt-3 sm:pt-0">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight flex items-baseline space-x-2">
                <span>{symbol}</span>
                <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded uppercase font-medium">
                  {assetType}
                </span>
              </h2>
            </div>
            {token && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleAddToWatchlist}
                  disabled={isWatchlisted || watchlistLoading}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    isWatchlisted
                      ? 'bg-successGreen/10 border-successGreen/20 text-successGreen'
                      : 'bg-slate-800/40 border-slate-700 hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  {isWatchlisted ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Watchlisted</span>
                    </>
                  ) : (
                    <>
                      <Star className="w-3.5 h-3.5" />
                      <span>Watchlist</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => setView('alerts')}
                  className="flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 bg-slate-800/40 hover:bg-slate-800 text-slate-350 transition-all cursor-pointer"
                  title="Create price alert for this asset"
                >
                  <Bell className="w-3.5 h-3.5 text-accentIndigo" />
                  <span>Set Alert</span>
                </button>

                <button
                  onClick={() => setPurchaseOpen(true)}
                  className="flex items-center space-x-1 px-3.5 py-2 rounded-lg text-xs font-extrabold bg-successGreen hover:bg-successGreen/90 text-white shadow-glow transition-all cursor-pointer animate-pulse"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Buy {symbol}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>


      {/* AI Top Picks Suggestions */}
      {!symbol && !loading && !error && (
        <TopPicks 
          onSelectAsset={(sym, type) => {
            setSearchSymbol(sym);
            setSymbol(sym);
            setAssetType(type);
          }} 
        />
      )}


      {loading ? (
        <div className="flex flex-col items-center justify-center h-[350px] space-y-3">
          <div className="w-8 h-8 border-3 border-accentIndigo border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 text-xs animate-pulse">Running indicator calculus and news parsing...</p>
        </div>
      ) : error ? (
        <div className="glass-panel p-12 text-center rounded-2xl flex flex-col items-center justify-center space-y-3 max-w-lg mx-auto">
          <AlertTriangle className="w-10 h-10 text-dangerRed" />
          <h3 className="font-bold text-white text-base">Analysis Error</h3>
          <p className="text-xs text-slate-400 leading-relaxed">{error}</p>
        </div>
      ) : analysisData ? (
        <div className="space-y-6">
          {/* Row 1: TradingView Chart and indicators reading */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <TradingViewWidget symbol={symbol} assetType={assetType} />
            </div>
            <div className="lg:col-span-1">
              <IndicatorsSummary latest={analysisData.latest_indicators} />
            </div>
          </div>

          {/* Row 2: Prediction Corridor and News sentiment */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <PredictionChart predictions={analysisData.predictions} />
            </div>

            {/* News Sentiment Feed */}
            <div className="glass-panel p-6 rounded-xl lg:col-span-1 flex flex-col justify-between h-[360px]">
              <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center space-x-2 border-b border-slate-800 pb-2">
                <Newspaper className="w-4.5 h-4.5 text-accentTeal" />
                <span>Financial News Sentiment</span>
              </h3>
              
              <div className="flex-1 overflow-y-auto space-y-3.5 pr-1.5">
                {analysisData.news && analysisData.news.length > 0 ? (
                  analysisData.news.map((item, idx) => (
                    <div key={idx} className="bg-slate-950/20 border border-slate-900 rounded-lg p-3 hover:border-slate-800 transition-all space-y-1.5">
                      <div className="flex justify-between items-start gap-1">
                        <a 
                          href={item.url} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-xs font-semibold text-slate-200 hover:text-accentIndigo line-clamp-2 leading-snug"
                        >
                          {item.title}
                        </a>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border inline-block ${getSentimentBadgeClass(item.sentiment_score)}`}>
                          {item.sentiment_label}
                        </span>
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-500">
                        <span>{item.source}</span>
                        <span>{new Date(item.published_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-slate-600 text-xs py-10">
                    No relevant news articles found
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: AI report panel */}
          <div className="glass-panel p-6 rounded-xl">
            <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center space-x-2 border-b border-slate-800 pb-2.5">
              <Bot className="w-5 h-5 text-accentIndigo" />
              <span>AI Market Insights & Recommendation Thesis</span>
            </h3>
            
            <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-5 space-y-1 relative overflow-hidden">
              <div className="absolute right-0 top-0 w-24 h-24 bg-accentIndigo/5 rounded-full blur-xl pointer-events-none"></div>
              {analysisData.latest_indicators && Object.keys(analysisData.latest_indicators).length > 0 ? (
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2 text-xs font-bold text-accentIndigo bg-accentIndigo/10 px-3 py-1.5 rounded-lg border border-accentIndigo/20 w-fit">
                      <SparklesIcon className="w-3.5 h-3.5" />
                      <span>DYNAMIC CONTEXT REPORT GENERATED</span>
                    </div>
                    <div>
                      {renderAiReportText(
                        `### Executive Outlook for **${symbol}**\n\n` +
                        `**Current Price:** $${(analysisData.latest_indicators.price || 0).toLocaleString()}\n` +
                        `**Calculated Indicators:** RSI at ${(analysisData.latest_indicators.rsi || 0).toFixed(1)} (${(analysisData.latest_indicators.rsi || 50) < 30 ? 'Oversold' : (analysisData.latest_indicators.rsi || 50) > 70 ? 'Overbought' : 'Neutral'}). ` +
                        `The short-term trend is ${(analysisData.latest_indicators.ema50 || 0) > (analysisData.latest_indicators.ema200 || 0) ? 'Bullish' : 'Bearish'} because the 50 EMA ($${(analysisData.latest_indicators.ema50 || 0).toFixed(2)}) is ${(analysisData.latest_indicators.ema50 || 0) > (analysisData.latest_indicators.ema200 || 0) ? 'above' : 'below'} the 200 EMA ($${(analysisData.latest_indicators.ema200 || 0).toFixed(2)}).\n\n` +
                        `**Expected 7-Day Performance:** Our model predicts a 7-day target price of **$${(analysisData.predictions.summary.forecasted_price_7d || 0).toLocaleString()}**, representing a expected return of **${(analysisData.predictions.summary.expected_return_pct || 0) > 0 ? '+' : ''}${(analysisData.predictions.summary.expected_return_pct || 0).toFixed(2)}%** with a **${analysisData.predictions.summary.predicted_trend || 'NEUTRAL'}** bias.\n\n` +
                        `**News Sentiment Factor:** Social and news feeds return a net score of **${(analysisData.net_sentiment_score || 0) > 0 ? '+' : ''}${(analysisData.net_sentiment_score || 0).toFixed(2)}** indicating **${(analysisData.net_sentiment_score || 0) >= 0.2 ? 'Optimistic buying interest' : (analysisData.net_sentiment_score || 0) <= -0.2 ? 'Pessimistic selling sentiment' : 'Balanced general media focus'}**.\n\n` +
                        `**Outlook: ${(analysisData.predictions.summary.expected_return_pct || 0) >= 1.5 ? 'BULLISH (BUY)' : (analysisData.predictions.summary.expected_return_pct || 0) <= -1.5 ? 'BEARISH (SELL)' : 'NEUTRAL (HOLD)'}**\n\n` +
                        `*Technical Thesis:* Prices are trading in a ${(analysisData.latest_indicators.ema50 || 0) > (analysisData.latest_indicators.ema200 || 0) ? 'healthy uptrend channel' : 'distribution pullback channel'}. ` +
                        `The key immediate support floors sit around **$${((analysisData.latest_indicators.support_levels && analysisData.latest_indicators.support_levels[0]) || (analysisData.latest_indicators.price || 0) * 0.95).toLocaleString()}**, while selling resistance ceilings are clustered at **$${((analysisData.latest_indicators.resistance_levels && analysisData.latest_indicators.resistance_levels[0]) || (analysisData.latest_indicators.price || 0) * 1.05).toLocaleString()}**. ` +
                        `The forecast corridor projects stability. Traders should monitor volume breakouts past these key pivot points.`
                      )}
                    </div>
                  </div>
              ) : (
                <p className="text-xs text-slate-500">Run search to assemble report...</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel p-12 text-center rounded-2xl flex flex-col items-center justify-center space-y-4 max-w-lg mx-auto">
          <Search className="w-10 h-10 text-slate-500" />
          <h3 className="font-bold text-white text-base">Select an Asset</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Enter a stock symbol or crypto ticker in the search bar above to fetch technical charts, indicator gauges, predictions, and sentiment analyses.
          </p>
        </div>
      )}

      {/* Purchase Modal overlay */}
      <PurchaseModal
        isOpen={purchaseOpen}
        onClose={() => setPurchaseOpen(false)}
        symbol={symbol}
        assetType={assetType}
        currentPrice={analysisData?.latest_indicators?.price || 0}
        token={token}
      />
    </div>
  );
}

// Sparkles local SVG icon to avoid bundle failures
function SparklesIcon(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="m5 3 1 2.5L8.5 6 6 7 5 9.5 4 7 1.5 6 4 5.5z" />
      <path d="m19 17 1 2.5 2.5.5-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" />
    </svg>
  );
}
