import React, { useState, useEffect } from 'react';
import { Star, Search, Trash2, ShieldAlert, LineChart, ShoppingCart, Bell } from 'lucide-react';
import PurchaseModal from '../components/PurchaseModal';

export default function Watchlist({ setView, setSelectedSymbol, setSelectedAssetType, token }) {
  const [watchlist, setWatchlist] = useState([]);
  const [livePrices, setLivePrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
    if (token) {
      fetchWatchlistAndPrices();
    }
  }, [token]);

  const fetchWatchlistAndPrices = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch watchlist items
      const wlResponse = await fetch('http://localhost:8000/api/watchlist', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!wlResponse.ok) {
        setError('Failed to fetch watchlist.');
        setLoading(false);
        return;
      }
      const wlData = await wlResponse.json();
      setWatchlist(wlData);

      // 2. Fetch live prices to cross-reference
      let priceLookup = {};
      
      // Try to fetch live prices, fallback to generating individual mock prices if general live endpoint doesn't exist
      const summaryResponse = await fetch('http://localhost:8000/api/market/summary');
      if (summaryResponse.ok) {
        const summaryData = await summaryResponse.json();
        const allPrices = [...(summaryData.top_gainers || []), ...(summaryData.top_losers || []), ...(summaryData.active_assets || [])];
        allPrices.forEach(asset => {
          priceLookup[asset.symbol.toUpperCase()] = asset;
        });
      }

      setLivePrices(priceLookup);
    } catch (e) {
      setError('Could not connect to watchlist services.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteItem = async (symbol) => {
    try {
      const response = await fetch(`http://localhost:8000/api/watchlist/${symbol}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setWatchlist(prev => prev.filter(item => item.symbol !== symbol.toUpperCase()));
      } else {
        alert('Failed to remove item.');
      }
    } catch (e) {
      alert('Error connecting to API.');
    }
  };

  const handleAnalyze = (symbol, type) => {
    setSelectedSymbol(symbol);
    setSelectedAssetType(type);
    setView('analysis');
  };

  if (!token) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-120px)] space-y-4 max-w-md mx-auto text-center px-4">
        <Star className="w-12 h-12 text-accentIndigo" />
        <h3 className="text-lg font-bold text-white">Watchlist Manager</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Monitor your favorite assets at a glance. Please sign in or register to customize your watchlists.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-120px)] space-y-3">
        <div className="w-8 h-8 border-3 border-accentIndigo border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-xs animate-pulse">Loading watchlisted indicators...</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
      {/* Page Title */}
      <div className="glass-panel p-6 rounded-2xl relative overflow-hidden bg-gradient-to-r from-accentIndigo/10 via-transparent to-transparent">
        <h1 className="text-xl font-bold text-white flex items-center space-x-2">
          <Star className="w-5 h-5 text-accentIndigo fill-current" />
          <span>My Favorite Watchlist</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Real-time price feed and quick analysis triggers for your pinned stocks and cryptocurrencies.
        </p>
      </div>

      {error && (
        <div className="bg-dangerRed/10 border border-dangerRed/20 text-dangerRed p-4 rounded-xl flex items-start space-x-2.5 text-xs max-w-md">
          <ShieldAlert className="w-4 h-4 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="glass-panel p-6 rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-500 uppercase font-semibold">
                <th className="py-2.5">Asset</th>
                <th className="py-2.5">Type</th>
                <th className="py-2.5 text-right">Last Price</th>
                <th className="py-2.5 text-right">Daily Change</th>
                <th className="py-2.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-xs text-slate-300">
              {watchlist.length > 0 ? (
                watchlist.map((item, idx) => {
                  const sym = item.symbol.toUpperCase();
                  const live = livePrices[sym] || { price: null, change_percent: 0 };
                  const isUp = live.change_percent >= 0;
                  
                  return (
                    <tr key={idx} className="hover:bg-slate-900/15">
                      <td className="py-3">
                        <span className="font-bold text-white block">{sym}</span>
                        <span className="text-[10px] text-slate-500">{item.name}</span>
                      </td>
                      <td className="py-3">
                        <span className="text-[9px] bg-slate-800 text-slate-400 border border-slate-700/60 px-2 py-0.5 rounded uppercase font-medium">
                          {item.asset_type}
                        </span>
                      </td>
                      <td className="py-3 text-right font-semibold font-mono">
                        {live.price !== null ? `$${live.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '—'}
                      </td>
                      <td className={`py-3 text-right font-bold ${isUp ? 'text-successGreen' : 'text-dangerRed'}`}>
                        {live.price !== null ? (
                          <>
                            {isUp ? '+' : ''}
                            {live.change_percent.toFixed(2)}%
                          </>
                        ) : '—'}
                      </td>
                      <td className="py-3 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => handleAnalyze(sym, item.asset_type)}
                            className="flex items-center space-x-1 px-2.5 py-1 rounded bg-accentIndigo/10 text-accentIndigo border border-accentIndigo/20 hover:bg-accentIndigo hover:text-white transition-all text-[10px] font-bold cursor-pointer"
                          >
                            <LineChart className="w-3 h-3" />
                            <span>Analyze</span>
                          </button>
                          <button
                            onClick={() => setView('alerts')}
                            className="flex items-center space-x-1 px-2.5 py-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500 hover:text-white transition-all text-[10px] font-bold cursor-pointer"
                            title="Set Price Alert"
                          >
                            <Bell className="w-3 h-3" />
                            <span>Alert</span>
                          </button>
                          <button
                            onClick={() => handleBuyAsset(sym, item.asset_type, live.price)}
                            className="flex items-center space-x-1 px-2.5 py-1 rounded bg-successGreen/10 text-successGreen border border-successGreen/20 hover:bg-successGreen hover:text-white transition-all text-[10px] font-bold cursor-pointer"
                            title={`Buy ${sym}`}
                          >
                            <ShoppingCart className="w-3 h-3" />
                            <span>Buy</span>
                          </button>
                          <button
                            onClick={() => handleDeleteItem(sym)}
                            className="p-1 hover:bg-dangerRed/10 hover:text-dangerRed text-slate-500 rounded transition-all cursor-pointer"
                            title="Remove from watchlist"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-600 text-xs">
                    Your watchlist is empty. Go to the <span className="text-accentIndigo font-bold cursor-pointer" onClick={() => setView('analysis')}>Analysis page</span> to search for assets and pin them!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
      />
    </div>
  );
}
