import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Analysis from './pages/Analysis';
import Backtest from './pages/Backtest';
import Portfolio from './pages/Portfolio';
import Watchlist from './pages/Watchlist';
import Alerts from './pages/Alerts';
import Login from './pages/Login';
import Register from './pages/Register';
import AIChatbot from './components/AIChatbot';

export default function App() {
  const [view, setView] = useState('dashboard');
  const [token, setToken] = useState(localStorage.getItem('marketmind_token') || null);
  const [user, setUser] = useState(null);
  
  // Selected asset state shared between views (Defaults to BTC)
  const [selectedSymbol, setSelectedSymbol] = useState('BTC');
  const [selectedAssetType, setSelectedAssetType] = useState('crypto');
  const [chatbotOpen, setChatbotOpen] = useState(false);

  useEffect(() => {
    if (token) {
      validateSession();
    }
  }, [token]);

  const validateSession = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        // Clear expired token
        handleLogout();
      }
    } catch (e) {
      // Backend offline, keep token for local mock fallbacks
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('marketmind_token');
    setToken(null);
    setUser(null);
    setView('dashboard');
  };

  // State router renderer
  const renderCurrentView = () => {
    switch (view) {
      case 'dashboard':
        return (
          <Dashboard
            setView={setView}
            setSelectedSymbol={setSelectedSymbol}
            setSelectedAssetType={setSelectedAssetType}
            token={token}
          />
        );
      case 'analysis':
        return (
          <Analysis
            symbol={selectedSymbol}
            assetType={selectedAssetType}
            setSymbol={setSelectedSymbol}
            setAssetType={setSelectedAssetType}
            token={token}
            setView={setView}
          />
        );
      case 'backtest':
        return <Backtest token={token} />;
      case 'portfolio':
        return <Portfolio token={token} />;
      case 'watchlist':
        return (
          <Watchlist
            setView={setView}
            setSelectedSymbol={setSelectedSymbol}
            setSelectedAssetType={setSelectedAssetType}
            token={token}
          />
        );
      case 'alerts':
        return <Alerts token={token} />;
      case 'login':
        return (
          <Login
            setView={setView}
            setToken={setToken}
            setUser={setUser}
          />
        );
      case 'register':
        return <Register setView={setView} />;
      default:
        return (
          <Dashboard
            setView={setView}
            setSelectedSymbol={setSelectedSymbol}
            setSelectedAssetType={setSelectedAssetType}
            token={token}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-darkBg text-slate-100 flex flex-col relative pb-16 selection:bg-accentIndigo/30 selection:text-white">
      {/* Background Neon Glow Orbs */}
      <div className="absolute top-1/4 left-1/10 w-96 h-96 bg-accentIndigo/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/3 right-1/10 w-96 h-96 bg-accentTeal/5 rounded-full blur-[120px] pointer-events-none"></div>

      <Navbar 
        currentView={view} 
        setView={setView} 
        user={user} 
        onLogout={handleLogout} 
      />

      <main className="flex-1 w-full min-h-[calc(100vh-140px)] z-10">
        {renderCurrentView()}
      </main>

      {/* Persistent Floating Chatbot */}
      <AIChatbot 
        isOpen={chatbotOpen} 
        setIsOpen={setChatbotOpen} 
        token={token} 
      />
      
      {/* Footer */}
      <footer className="w-full text-center py-4 text-[10px] text-slate-600 border-t border-slate-900/60 z-0">
        MarketMind AI © {new Date().getFullYear()} — Premium Personal Trend Analysis Platform
      </footer>
    </div>
  );
}
