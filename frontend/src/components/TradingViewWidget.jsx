import React, { useEffect, useRef } from 'react';

export default function TradingViewWidget({ symbol, assetType }) {
  const container = useRef();

  useEffect(() => {
    // Clear container
    if (container.current) {
      container.current.innerHTML = '';
    }

    // Map symbol to TradingView exchange format
    const getTradingViewSymbol = (sym, type) => {
      const s = sym.toUpperCase();
      if (type === 'crypto') {
        // e.g. BTC -> BINANCE:BTCUSD
        return `BINANCE:${s}USD`;
      } else {
        // Stocks
        const nseStocks = ['RELIANCE', 'TCS', 'INFY'];
        if (nseStocks.includes(s)) {
          return `NSE:${s}`;
        }
        return `NASDAQ:${s}`;
      }
    };

    const tvSymbol = getTradingViewSymbol(symbol, assetType);

    // Create widget script element
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: tvSymbol,
      interval: "D",
      timezone: "Etc/UTC",
      theme: "dark",
      style: "1",
      locale: "en",
      enable_publishing: false,
      hide_side_toolbar: false,
      allow_symbol_change: false,
      calendar: false,
      studies: [
        "RSI@tv-basicstudies",
        "MACD@tv-basicstudies",
        "BB@tv-basicstudies"
      ],
      support_host: "https://www.tradingview.com"
    });

    if (container.current) {
      container.current.appendChild(script);
    }
  }, [symbol, assetType]);

  return (
    <div className="w-full h-[500px] rounded-xl overflow-hidden border border-slate-800/80 bg-slate-950/40 relative">
      <div className="absolute top-3 left-3 bg-slate-900/90 px-3 py-1 rounded text-xs text-slate-400 font-semibold border border-slate-800 z-10">
        Live Feed: {symbol} ({assetType === 'crypto' ? 'Crypto' : 'Stock'})
      </div>
      <div className="tradingview-widget-container h-full w-full" ref={container}>
        <div className="tradingview-widget-container__widget h-full w-full"></div>
      </div>
    </div>
  );
}
