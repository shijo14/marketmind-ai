import React from 'react';
import { Shield, TrendingUp, TrendingDown, Layers } from 'lucide-react';

export default function IndicatorsSummary({ latest }) {
  if (!latest || Object.keys(latest).length === 0) {
    return (
      <div className="glass-panel p-6 rounded-xl text-center text-slate-500">
        Run an analysis to view technical indicators
      </div>
    );
  }

  const { price, rsi, ema50, ema200, bollinger, support_levels, resistance_levels, adx, pattern } = latest;

  // RSI status evaluation
  const getRsiColor = (val) => {
    if (val < 30) return 'text-successGreen';
    if (val > 70) return 'text-dangerRed';
    return 'text-slate-300';
  };

  const getRsiLabel = (val) => {
    if (val < 30) return 'Oversold (Buy Territory)';
    if (val > 70) return 'Overbought (Sell Territory)';
    return 'Neutral Zone';
  };

  // EMA status evaluation
  const emaBullish = ema50 > ema200;

  // Bollinger Position Evaluation
  const getBollingerPosition = () => {
    if (!bollinger || !price) return 'N/A';
    const { upper, lower, middle } = bollinger;
    const range = upper - lower;
    if (range === 0) return 'Consolidating';
    
    const pct = ((price - lower) / range) * 100;
    if (pct >= 85) return 'Trading near Upper Band (Resistance)';
    if (pct <= 15) return 'Trading near Lower Band (Support)';
    return 'Trading near Middle Band (Consolidation)';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
      {/* Indicator Meters */}
      <div className="glass-panel p-6 rounded-xl flex flex-col justify-between">
        <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center space-x-2">
          <Layers className="w-4 h-4 text-accentIndigo" />
          <span>Technical Indicator Readings</span>
        </h3>

        <div className="space-y-5">
          {/* RSI Gauge */}
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-400 mb-1.5">
              <span>Relative Strength Index (14)</span>
              <span className={`font-semibold ${getRsiColor(rsi)}`}>
                {rsi?.toFixed(1)} — {getRsiLabel(rsi)}
              </span>
            </div>
            <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden relative">
              {/* Highlight oversold/overbought zone boundaries */}
              <div className="absolute left-[30%] right-[30%] top-0 bottom-0 bg-slate-800/40 border-l border-r border-slate-700/50"></div>
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  rsi < 30 ? 'bg-successGreen' : rsi > 70 ? 'bg-dangerRed' : 'bg-accentIndigo'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, rsi || 50))}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>0 (Oversold)</span>
              <span>30</span>
              <span>70</span>
              <span>100 (Overbought)</span>
            </div>
          </div>

          {/* EMA Status */}
          <div className="flex items-center justify-between border-t border-slate-800/80 pt-4">
            <span className="text-xs text-slate-400">50 EMA vs 200 EMA Crossover</span>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-200">
                ${ema50?.toFixed(2)} / ${ema200?.toFixed(2)}
              </span>
              <span className={`flex items-center space-x-1 text-xs px-2 py-0.5 rounded font-medium ${
                emaBullish ? 'bg-successGreen/10 text-successGreen' : 'bg-dangerRed/10 text-dangerRed'
              }`}>
                {emaBullish ? (
                  <>
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Bullish</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>Bearish</span>
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Bollinger Bands status */}
          <div className="flex items-center justify-between border-t border-slate-800/80 pt-4">
            <span className="text-xs text-slate-400">Bollinger Position</span>
            <span className="text-xs font-medium text-slate-200 text-right">
              {getBollingerPosition()}
            </span>
          </div>

          {/* ADX and Pattern */}
          <div className="flex items-center justify-between border-t border-slate-800/80 pt-4">
            <span className="text-xs text-slate-400">ADX Trend Strength (14)</span>
            <span className={`text-xs font-semibold ${adx > 25 ? 'text-successGreen' : 'text-slate-400'}`}>
              {adx?.toFixed(1)} {adx > 25 ? '(Strong Trend)' : '(Weak/Sideways)'}
            </span>
          </div>
          
          <div className="flex items-center justify-between border-t border-slate-800/80 pt-4">
            <span className="text-xs text-slate-400">Recent Candlestick Pattern</span>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${
              pattern !== 'None' ? 'bg-accentIndigo/10 text-accentIndigo border-accentIndigo/20' : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              {pattern}
            </span>
          </div>
        </div>
      </div>

      {/* Support & Resistance zones */}
      <div className="glass-panel p-6 rounded-xl flex flex-col justify-between">
        <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center space-x-2">
          <Shield className="w-4 h-4 text-accentTeal" />
          <span>Fractal Support & Resistance</span>
        </h3>

        <div className="grid grid-cols-2 gap-4 h-full">
          {/* Support Levels List */}
          <div className="bg-slate-950/30 border border-slate-900 rounded-lg p-3.5">
            <span className="text-[11px] font-semibold text-successGreen uppercase tracking-wider block mb-2">
              Support Zones (Floor)
            </span>
            <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
              {support_levels && support_levels.length > 0 ? (
                support_levels.map((lvl, index) => (
                  <div key={index} className="flex justify-between text-xs text-slate-300">
                    <span className="text-slate-500">#{index+1}</span>
                    <span className="font-semibold">${lvl.toLocaleString()}</span>
                  </div>
                ))
              ) : (
                <span className="text-xs text-slate-600">No levels detected</span>
              )}
            </div>
          </div>

          {/* Resistance Levels List */}
          <div className="bg-slate-950/30 border border-slate-900 rounded-lg p-3.5">
            <span className="text-[11px] font-semibold text-dangerRed uppercase tracking-wider block mb-2">
              Resistance Zones (Ceiling)
            </span>
            <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
              {resistance_levels && resistance_levels.length > 0 ? (
                resistance_levels.map((lvl, index) => (
                  <div key={index} className="flex justify-between text-xs text-slate-300">
                    <span className="text-slate-500">#{index+1}</span>
                    <span className="font-semibold">${lvl.toLocaleString()}</span>
                  </div>
                ))
              ) : (
                <span className="text-xs text-slate-600">No levels detected</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
