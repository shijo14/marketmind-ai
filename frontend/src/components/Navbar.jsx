import React from 'react';
import { LayoutDashboard, TrendingUp, History, Briefcase, Star, LogOut, MessageSquareCode, Bell } from 'lucide-react';

export default function Navbar({ currentView, setView, user, onLogout }) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'analysis', label: 'Analysis', icon: TrendingUp },
    { id: 'backtest', label: 'Backtester', icon: History },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'watchlist', label: 'Watchlist', icon: Star },
    { id: 'alerts', label: 'Alerts', icon: Bell },
  ];

  return (
    <nav className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setView('dashboard')}>
        <div className="bg-gradient-to-tr from-accentIndigo to-accentTeal p-2 rounded-lg text-white font-bold text-lg glow-border">
          MM
        </div>
        <span className="text-xl font-bold tracking-tight text-white glow-text">
          MarketMind <span className="text-accentIndigo">AI</span>
        </span>
      </div>

      <div className="hidden md:flex items-center space-x-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-accentIndigo/10 text-accentIndigo border border-accentIndigo/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              <Icon className="w-4.5 h-4.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center space-x-4">
        {user ? (
          <div className="flex items-center space-x-4">
            <span className="text-sm text-slate-400 hidden sm:inline">
              Logged in as: <strong className="text-slate-200">{user.email}</strong>
            </span>
            <button
              onClick={onLogout}
              className="flex items-center space-x-1 px-3.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800/30 hover:bg-dangerRed/10 hover:text-dangerRed hover:border-dangerRed/30 transition-all text-xs font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setView('login')}
              className="px-4 py-1.5 rounded-lg text-sm text-slate-300 hover:text-white transition-all"
            >
              Sign In
            </button>
            <button
              onClick={() => setView('register')}
              className="px-4 py-1.5 rounded-lg text-sm bg-accentIndigo text-white hover:bg-accentIndigo/90 font-medium transition-all shadow-glow"
            >
              Sign Up
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
