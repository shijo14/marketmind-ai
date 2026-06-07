import React, { useState, useEffect } from 'react';
import { Bell, Smartphone, Send, PlusCircle, Trash, ToggleLeft, ToggleRight, AlertTriangle, ShieldAlert, CheckCircle } from 'lucide-react';

export default function Alerts({ token }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Alert Form States
  const [symbol, setSymbol] = useState('');
  const [assetType, setAssetType] = useState('stock');
  const [alertType, setAlertType] = useState('price_increase');
  const [targetPrice, setTargetPrice] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Phone test alerts state
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState('');

  // Topic calculation
  const [userEmail, setUserEmail] = useState('');

  useEffect(() => {
    if (token) {
      fetchAlerts();
      fetchUserData();
    }
  }, [token]);

  const fetchUserData = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const u = await response.json();
        setUserEmail(u.email);
      }
    } catch (e) {}
  };

  const fetchAlerts = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8000/api/alerts', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setAlerts(data);
      } else {
        setError('Failed to load alerts.');
      }
    } catch (e) {
      setError('Could not connect to alerts endpoints.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!symbol.trim() || !targetPrice) return;

    setFormLoading(true);
    setSuccessMsg('');
    try {
      const response = await fetch('http://localhost:8000/api/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          symbol: symbol.trim().toUpperCase(),
          asset_type: assetType,
          alert_type: alertType,
          target_price: parseFloat(targetPrice)
        })
      });

      if (response.ok) {
        setSymbol('');
        setTargetPrice('');
        setSuccessMsg('Price Alert successfully registered!');
        setTimeout(() => setSuccessMsg(''), 3000);
        await fetchAlerts();
      } else {
        const d = await response.json();
        alert(d.detail || 'Failed to create alert.');
      }
    } catch (e) {
      alert('Error connecting to alerts API.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteAlert = async (id) => {
    try {
      const response = await fetch(`http://localhost:8000/api/alerts/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setAlerts(prev => prev.filter(a => a.id !== id));
      } else {
        alert('Failed to delete alert.');
      }
    } catch (e) {
      alert('Error deleting alert.');
    }
  };

  const handleToggleAlert = async (id) => {
    try {
      const response = await fetch(`http://localhost:8000/api/alerts/${id}/toggle`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        await fetchAlerts();
      }
    } catch (e) {
      alert('Error toggling alert status.');
    }
  };

  const handleSendTestNotification = async () => {
    setTestLoading(true);
    setTestResult('');
    try {
      const response = await fetch('http://localhost:8000/api/alerts/test-phone', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setTestResult('success');
      } else {
        setTestResult('failed');
      }
    } catch (e) {
      setTestResult('failed');
    } finally {
      setTestLoading(false);
      setTimeout(() => setTestResult(''), 4000);
    }
  };

  // MD5-like string hashing for unique topic
  const getTopicName = () => {
    if (!userEmail) return 'marketmind_alerts_default';
    // Clean and create short pseudo-hash (JS uses toLowerCase, not lower)
    let clean = userEmail.trim().toLowerCase();
    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
      hash = (hash << 5) - hash + clean.charCodeAt(i);
      hash |= 0;
    }
    const hex = Math.abs(hash).toString(16).substring(0, 8);
    return `marketmind_alerts_${hex}`;
  };

  const topicName = getTopicName();

  if (!token) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-120px)] space-y-4 max-w-md mx-auto text-center px-4">
        <Bell className="w-12 h-12 text-accentIndigo animate-pulse" />
        <h3 className="text-lg font-bold text-white">AI Alerts Hub</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Configure real-time stock and crypto warnings on price increases and phone notifications on price decreases. Please sign in or register to enable.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
      {/* Overview Banner */}
      <div className="glass-panel p-6 rounded-2xl relative overflow-hidden bg-gradient-to-r from-accentIndigo/10 via-transparent to-transparent">
        <div className="absolute right-0 top-0 p-8 bg-accentIndigo/5 rounded-bl-full w-40 h-40 pointer-events-none blur-3xl"></div>
        <h1 className="text-xl font-bold text-white flex items-center space-x-2">
          <Bell className="w-5 h-5 text-accentIndigo animate-bounce" />
          <span>AI Alert & Notification Hub</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Set rules for your stocks or crypto. Increases send warning cards, while drops trigger priority sound alerts on your phone.
        </p>
      </div>

      {/* Main layout: 2 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Sync Phone Guide + Set Alert Form (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Sync Phone Guide */}
          <div className="glass-panel p-6 rounded-xl border border-accentIndigo/30 bg-accentIndigo/5">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2 mb-3">
              <Smartphone className="w-4 h-4 text-accentTeal" />
              <span>Connect to your Phone</span>
            </h3>
            
            <div className="text-xs text-slate-300 space-y-3">
              <p>Get instant push notifications on your phone lock screen without creating accounts:</p>
              
              <ol className="list-decimal pl-4 space-y-2 text-slate-400">
                <li>Install the free <strong>ntfy</strong> app from <a href="https://play.google.com/store/apps/details?id=io.heckel.ntfy" target="_blank" rel="noreferrer" className="text-accentIndigo hover:underline">Google Play</a> or <a href="https://apps.apple.com/us/app/ntfy/id1625394253" target="_blank" rel="noreferrer" className="text-accentIndigo hover:underline">App Store</a>.</li>
                <li>Tap <strong>+ (Subscribe)</strong> inside the app.</li>
                <li>Enter this unique topic: <br />
                  <span className="font-mono bg-slate-950 px-2 py-1.5 rounded border border-slate-800 text-white font-bold block mt-1.5 select-all text-center">
                    {topicName}
                  </span>
                </li>
              </ol>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSendTestNotification}
                  disabled={testLoading}
                  className="w-full py-2 bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-lg text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  {testLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-slate-450 border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Send className="w-3 h-3 text-accentIndigo" />
                      <span>Send Test Alert to Phone</span>
                    </>
                  )}
                </button>
                {testResult === 'success' && (
                  <p className="text-[10px] text-successGreen mt-2 text-center">✓ Test notification sent! Check your phone.</p>
                )}
                {testResult === 'failed' && (
                  <p className="text-[10px] text-dangerRed mt-2 text-center">✗ Failed to deliver. Verify your connection or ntfy topic settings.</p>
                )}
              </div>
            </div>
          </div>

          {/* Alert Creation Form */}
          <div className="glass-panel p-6 rounded-xl">
            <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-2 mb-4 flex items-center space-x-2">
              <PlusCircle className="w-4 h-4 text-accentIndigo" />
              <span>Set Price Alert Rule</span>
            </h3>

            <form onSubmit={handleCreateAlert} className="space-y-4">
              {/* Symbol */}
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                  Asset Ticker
                </label>
                <input
                  type="text"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  placeholder="e.g. BTC, AAPL, TSLA"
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
                  <option value="stock">Stock</option>
                  <option value="crypto">Crypto</option>
                </select>
              </div>

              {/* Alert Type */}
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                  Alert Condition
                </label>
                <select
                  value={alertType}
                  onChange={(e) => setAlertType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-350 focus:outline-none"
                >
                  <option value="price_increase">Price increases above (Warning Message)</option>
                  <option value="price_decrease">Price decreases below (Phone Alert)</option>
                </select>
              </div>

              {/* Target Price */}
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                  Trigger Price (USD)
                </label>
                <input
                  type="number"
                  step="any"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="e.g. 72000 or 180"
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
                  <span>Set Alert</span>
                )}
              </button>
              
              {successMsg && (
                <p className="text-xs text-successGreen text-center font-semibold mt-2 animate-pulse">{successMsg}</p>
              )}
            </form>
          </div>
        </div>

        {/* Right Side: Active Alerts & History Log (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Alerts Grid */}
          <div className="glass-panel p-6 rounded-xl">
            <h3 className="text-sm font-bold text-white mb-4 border-b border-slate-800 pb-2 flex items-center space-x-2">
              <Bell className="w-4 h-4 text-accentIndigo" />
              <span>Active Alert Rules</span>
            </h3>

            {loading ? (
              <div className="flex items-center justify-center py-12 text-slate-500 text-xs">
                <div className="w-5 h-5 border-2 border-accentIndigo border-t-transparent rounded-full animate-spin mr-2"></div>
                <span>Syncing rules...</span>
              </div>
            ) : error ? (
              <div className="text-center text-dangerRed text-xs py-8">{error}</div>
            ) : alerts.filter(a => !a.is_triggered).length === 0 ? (
              <div className="text-center text-slate-500 text-xs py-12">
                No active price alert rules set. Enter rules on the left to monitor assets.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] text-slate-500 uppercase font-semibold">
                      <th className="py-2">Asset</th>
                      <th className="py-2">Condition</th>
                      <th className="py-2 text-right">Target Price</th>
                      <th className="py-2 text-center">Status</th>
                      <th className="py-2 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-xs text-slate-300">
                    {alerts.filter(a => !a.is_triggered).map((alert, idx) => {
                      const isUp = alert.alert_type === 'price_increase';
                      return (
                        <tr key={idx} className="hover:bg-slate-900/10">
                          <td className="py-3">
                            <span className="font-bold text-slate-200 block">{alert.symbol}</span>
                            <span className="text-[9px] text-slate-500 uppercase">{alert.asset_type}</span>
                          </td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              isUp ? 'bg-amber-500/10 text-amber-400 border border-amber-500/15' : 'bg-red-500/10 text-rose-400 border border-red-500/15'
                            }`}>
                              {isUp ? '>= Price Increase' : '<= Price Decrease'}
                            </span>
                          </td>
                          <td className="py-3 text-right font-mono font-bold">${alert.target_price.toLocaleString()}</td>
                          <td className="py-3 text-center">
                            <button
                              onClick={() => handleToggleAlert(alert.id)}
                              className="text-slate-400 hover:text-white transition cursor-pointer"
                              title="Toggle active status"
                            >
                              {alert.is_active ? (
                                <ToggleRight className="w-6 h-6 text-successGreen" />
                              ) : (
                                <ToggleLeft className="w-6 h-6 text-slate-600" />
                              )}
                            </button>
                          </td>
                          <td className="py-3 text-center">
                            <button
                              onClick={() => handleDeleteAlert(alert.id)}
                              className="p-1 hover:bg-dangerRed/10 hover:text-dangerRed text-slate-500 rounded transition cursor-pointer"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Trigger History Log */}
          <div className="glass-panel p-6 rounded-xl">
            <h3 className="text-sm font-bold text-white mb-4 border-b border-slate-800 pb-2 flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-successGreen" />
              <span>Triggered Alert History</span>
            </h3>

            {alerts.filter(a => a.is_triggered).length === 0 ? (
              <div className="text-center text-slate-600 text-xs py-10">
                No alerts triggered yet.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[300px] overflow-y-auto pr-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] text-slate-500 uppercase font-semibold">
                      <th className="py-2">Time</th>
                      <th className="py-2">Asset</th>
                      <th className="py-2">Condition</th>
                      <th className="py-2 text-right">Trigger Price</th>
                      <th className="py-2 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-xs text-slate-450">
                    {alerts.filter(a => a.is_triggered).map((alert, idx) => {
                      const isUp = alert.alert_type === 'price_increase';
                      return (
                        <tr key={idx} className="hover:bg-slate-900/5">
                          <td className="py-2.5 text-[10px]">
                            {new Date(alert.triggered_at || alert.created_at).toLocaleString()}
                          </td>
                          <td className="py-2.5">
                            <span className="font-bold text-slate-400 block">{alert.symbol}</span>
                          </td>
                          <td className="py-2.5">
                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                              isUp ? 'bg-amber-500/5 text-amber-500 border border-amber-500/10' : 'bg-red-500/5 text-rose-500 border border-red-500/10'
                            }`}>
                              {isUp ? 'Increased above target' : 'Decreased below target'}
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-mono font-medium">${alert.target_price.toLocaleString()}</td>
                          <td className="py-2.5 text-center">
                            <button
                              onClick={() => handleDeleteAlert(alert.id)}
                              className="p-1 hover:bg-dangerRed/10 hover:text-dangerRed text-slate-600 rounded transition cursor-pointer"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
