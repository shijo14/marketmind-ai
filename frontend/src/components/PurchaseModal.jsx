import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Sparkles, Check } from 'lucide-react';

export default function PurchaseModal({ isOpen, onClose, symbol, assetType, currentPrice, token, onSuccess }) {
  const [quantity, setQuantity] = useState('1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [realPrice, setRealPrice] = useState(currentPrice || 0);
  const [priceLoading, setPriceLoading] = useState(false);

  useEffect(() => {
    if (isOpen && symbol) {
      setSuccess(false);
      setError('');
      setQuantity(assetType === 'crypto' ? '0.1' : '1');
      fetchLatestPrice();
    }
  }, [isOpen, symbol]);

  const fetchLatestPrice = async () => {
    setPriceLoading(true);
    try {
      const response = await fetch(`http://localhost:8000/api/market/price?symbol=${symbol}&asset_type=${assetType}`);
      if (response.ok) {
        const data = await response.json();
        setRealPrice(data.price);
      }
    } catch (e) {
      console.error('Failed to fetch latest price, using prefilled price', e);
    } finally {
      setPriceLoading(false);
    }
  };

  if (!isOpen) return null;

  const numericQty = parseFloat(quantity) || 0;
  const estimatedCost = numericQty * realPrice;

  const handleConfirmPurchase = async (e) => {
    e.preventDefault();
    if (numericQty <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:8000/api/portfolio/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          symbol: symbol.toUpperCase(),
          asset_type: assetType.toLowerCase(),
          type: 'BUY',
          quantity: numericQty,
          price: realPrice
        })
      });

      if (response.ok) {
        setSuccess(true);
        if (onSuccess) {
          onSuccess();
        }
        setTimeout(() => {
          onClose();
        }, 1800);
      } else {
        const errData = await response.json();
        setError(errData.detail || 'Failed to complete transaction.');
      }
    } catch (err) {
      setError('Could not connect to trading server. Ensure backend is online.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal Dialog */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative overflow-hidden z-10 fade-in">
        {/* Glow Element */}
        <div className="absolute top-0 right-0 p-8 bg-accentIndigo/10 rounded-bl-full w-24 h-24 pointer-events-none blur-2xl"></div>

        {/* Header */}
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-800/60">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-accentIndigo animate-pulse" />
            <h3 className="font-bold text-white text-base">Purchase Order</h3>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/50 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {success ? (
          <div className="py-8 text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 bg-successGreen/20 text-successGreen border border-successGreen/40 rounded-full flex items-center justify-center animate-bounce">
              <Check className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-white font-extrabold text-lg">Transaction Confirmed!</h4>
              <p className="text-xs text-slate-400 mt-1">
                Successfully logged purchase of <strong>{quantity} {symbol}</strong>.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirmPurchase} className="space-y-4">
            {/* Asset summary details */}
            <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-900 flex justify-between items-center">
              <div>
                <span className="text-[10px] bg-slate-800 text-slate-400 border border-slate-700/60 px-2 py-0.5 rounded uppercase font-medium">
                  {assetType}
                </span>
                <h4 className="text-white font-black text-xl mt-1 tracking-tight">{symbol}</h4>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Execution Price</span>
                <span className="text-base font-extrabold text-slate-200 font-mono">
                  {priceLoading ? (
                    <span className="animate-pulse">Fetching...</span>
                  ) : (
                    `$${realPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  )}
                </span>
              </div>
            </div>

            {error && (
              <div className="bg-dangerRed/10 border border-dangerRed/20 text-dangerRed p-3 rounded-lg flex items-start space-x-2.5 text-xs">
                <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Quantity Input */}
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">
                Quantity to Buy
              </label>
              <input
                type="number"
                step="any"
                min="0.0001"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Enter amount"
                className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-accentIndigo font-mono"
                required
              />
            </div>

            {/* Estimated Cost */}
            <div className="bg-slate-950/30 p-3 rounded-xl border border-slate-900/40 flex justify-between items-center text-xs">
              <span className="text-slate-400">Estimated Total Cost:</span>
              <span className="text-white font-bold font-mono">
                ${estimatedCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
              </span>
            </div>

            {/* Confirm buttons */}
            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 border border-slate-800 text-slate-300 rounded-xl hover:bg-slate-850 transition-all font-semibold text-xs text-center cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || priceLoading}
                className="flex-1 py-2.5 bg-accentIndigo hover:bg-accentIndigo/95 disabled:bg-slate-850 text-white rounded-xl font-extrabold text-xs shadow-glow transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <span>Confirm Buy</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
