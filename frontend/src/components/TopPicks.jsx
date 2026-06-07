import React, { useState, useEffect } from 'react';
import { Sparkles, TrendingUp, AlertCircle, ArrowRight, ShoppingCart } from 'lucide-react';

export default function TopPicks({ onSelectAsset, onBuyAsset, token }) {
  const [picks, setPicks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTopPicks();
  }, []);

  const fetchTopPicks = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8000/api/ai/suggestions');
      if (response.ok) {
        const data = await response.json();
        const rawPicks = data.picks || [];
        
        // Fetch prices for recommendations
        const picksWithPrices = await Promise.all(rawPicks.map(async (pick) => {
          try {
            const priceRes = await fetch(`http://localhost:8000/api/market/price?symbol=${pick.symbol}&asset_type=${pick.asset_type}`);
            if (priceRes.ok) {
              const priceData = await priceRes.json();
              return { ...pick, price: priceData.price };
            }
          } catch (e) {
            console.error('Failed to get price for suggested asset', e);
          }
          return { ...pick, price: 100.0 };
        }));
        
        setPicks(picksWithPrices);
      } else {
        setError('Failed to fetch AI suggestions.');
      }
    } catch (e) {
      setError('Could not connect to AI engine.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="glass-panel p-6 rounded-xl animate-pulse">
        <div className="flex items-center space-x-2 mb-4">
          <Sparkles className="w-5 h-5 text-accentIndigo" />
          <div className="h-5 bg-slate-800 rounded w-48"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-slate-900/50 rounded-xl p-4 h-28 border border-slate-800"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error || picks.length === 0) return null;

  return (
    <div className="glass-panel p-6 rounded-xl relative overflow-hidden mb-6">
      <div className="absolute top-0 right-0 p-8 bg-accentIndigo/10 rounded-bl-full w-40 h-40 pointer-events-none blur-3xl"></div>
      
      <div className="flex items-center justify-between mb-5 relative z-10">
        <h2 className="text-lg font-bold text-white flex items-center space-x-2">
          <TrendingUp className="w-5 h-5 text-successGreen" />
          <span>AI Investment Picks for Today</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
        {picks.map((pick, idx) => (
          <div 
            key={idx} 
            onClick={() => onSelectAsset(pick.symbol, pick.asset_type)}
            className="bg-slate-950/40 border border-slate-800 hover:border-accentIndigo/50 rounded-xl p-4 cursor-pointer transition-all hover:-translate-y-1 group relative overflow-hidden flex flex-col justify-between"
          >
            <div className="absolute top-0 right-0 w-16 h-16 bg-accentIndigo/5 rounded-full blur-xl group-hover:bg-accentIndigo/20 transition-all animate-pulse"></div>
            
            <div>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-bold text-white text-lg leading-none flex items-baseline space-x-2">
                    <span>{pick.symbol}</span>
                    {pick.price && (
                      <span className="text-xs text-accentTeal font-semibold font-mono">
                        ${pick.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    )}
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-1">{pick.name}</span>
                </div>
                <span className="text-[9px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded uppercase font-medium border border-slate-700 select-none">
                  {pick.asset_type}
                </span>
              </div>
              
              <p className="text-xs text-slate-350 leading-relaxed mt-2 line-clamp-2">
                {pick.thesis}
              </p>
            </div>
            
            <div className="mt-4 pt-2 border-t border-slate-850 flex items-center justify-between">
              <div className="flex items-center text-[10px] text-accentIndigo font-semibold group-hover:underline">
                <span>Analyze</span>
                <ArrowRight className="w-3 h-3 ml-1" />
              </div>
              
              {token && onBuyAsset && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onBuyAsset(pick.symbol, pick.asset_type, pick.price);
                  }}
                  className="flex items-center space-x-1 px-3 py-1 bg-successGreen hover:bg-successGreen/90 text-white rounded text-[10px] font-extrabold transition-all cursor-pointer shadow-sm hover:scale-105"
                >
                  <ShoppingCart className="w-3 h-3" />
                  <span>Buy Now</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
