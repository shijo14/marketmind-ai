import React, { useState } from 'react';
import { UserPlus, Mail, Lock, ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function Register({ setView }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password || !confirmPassword) return;

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:8000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim(),
          password: password
        })
      });

      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          setView('login');
        }, 1500);
      } else {
        const data = await response.json();
        setError(data.detail || 'Registration failed. Email might already exist.');
      }
    } catch (e) {
      setError('Could not connect to registration services.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-140px)] px-4 fade-in">
      <div className="w-full max-w-sm glass-panel p-8 rounded-2xl relative">
        <div className="absolute -top-10 -left-10 w-28 h-28 bg-accentIndigo/10 rounded-full blur-2xl pointer-events-none"></div>

        {success ? (
          <div className="text-center py-8 space-y-3 flex flex-col items-center justify-center">
            <CheckCircle2 className="w-12 h-12 text-successGreen animate-bounce" />
            <h3 className="text-lg font-bold text-white">Registration Successful!</h3>
            <p className="text-xs text-slate-400">
              Your credentials are saved. Redirecting to login...
            </p>
          </div>
        ) : (
          <>
            <div className="text-center mb-6 space-y-1">
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center justify-center space-x-2">
                <UserPlus className="w-5 h-5 text-accentIndigo" />
                <span>Create an Account</span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Sign up to unlock strategy backtesting and portfolio metrics.
              </p>
            </div>

            {error && (
              <div className="mb-4 bg-dangerRed/10 border border-dangerRed/20 text-dangerRed p-3 rounded-lg flex items-start space-x-2 text-[11px]">
                <ShieldAlert className="w-4 h-4 mt-0.2 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accentIndigo"
                    required
                  />
                  <Mail className="w-4 h-4 text-slate-600 absolute left-3 top-2.5" />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                  Password (min. 6 characters)
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accentIndigo"
                    required
                  />
                  <Lock className="w-4 h-4 text-slate-600 absolute left-3 top-2.5" />
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accentIndigo"
                    required
                  />
                  <Lock className="w-4 h-4 text-slate-600 absolute left-3 top-2.5" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-accentIndigo hover:bg-accentIndigo/95 disabled:bg-slate-800 text-white rounded-lg font-bold text-xs shadow-glow transition-all flex items-center justify-center space-x-1 cursor-pointer"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <span>Register</span>
                )}
              </button>
            </form>

            <div className="mt-6 text-center text-xs text-slate-500">
              Already have an account?{' '}
              <button 
                onClick={() => setView('login')}
                className="text-accentIndigo hover:underline font-semibold"
              >
                Sign In
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
