import React, { useState, useEffect } from 'react';
import { Sparkles, Loader } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function AiRecommendations({ token }) {
  const [recommendation, setRecommendation] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      fetchRecommendation();
    }
  }, [token]);

  const fetchRecommendation = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8000/api/ai/daily-recommendation', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setRecommendation(data.recommendation);
      } else {
        setError('Failed to fetch recommendation.');
      }
    } catch (e) {
      setError('Could not connect to AI service.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) return null;

  return (
    <div className="glass-panel p-6 rounded-xl border border-accentIndigo/40 bg-accentIndigo/10 relative overflow-hidden my-6">
      <div className="absolute top-0 right-0 p-8 bg-accentIndigo/20 rounded-bl-full w-32 h-32 pointer-events-none blur-2xl"></div>
      
      <div className="flex items-center justify-between mb-4 relative z-10">
        <h2 className="text-lg font-bold text-white flex items-center space-x-2">
          <Sparkles className="w-5 h-5 text-accentIndigo animate-pulse" />
          <span>MarketMind Daily AI Briefing</span>
        </h2>
      </div>

      <div className="relative z-10">
        {loading ? (
          <div className="flex items-center space-x-2 text-slate-400 text-sm py-4">
            <Loader className="w-4 h-4 animate-spin text-accentIndigo" />
            <span>Analyzing your portfolio and market trends...</span>
          </div>
        ) : error ? (
          <div className="text-sm text-dangerRed py-2">{error}</div>
        ) : (
          <div className="prose prose-invert prose-sm max-w-none text-slate-300">
            <ReactMarkdown>{recommendation}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
