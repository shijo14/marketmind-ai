import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, X, MessageCircle, Bot } from 'lucide-react';

export default function AIChatbot({ isOpen, setIsOpen, token }) {
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: "Hello! I am **MarketMind AI**, your financial intelligence assistant. I analyze real-time technical indicators, news sentiment, and future ML predictions. \n\nAsk me about any asset: e.g. **'Is BTC a buy?'** or **'Analyze Apple stock'**."
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const quickPrompts = [
    { text: 'Is BTC a buy?', display: 'BTC Outlook' },
    { text: 'Analyze Apple stock', display: 'Apple (AAPL)' },
    { text: 'Should I hold Ethereum?', display: 'ETH Hold Check' },
    { text: 'Compare indicators for TSLA', display: 'Tesla Stats' }
  ];

  const handleSend = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    // Clear input if we used the keyboard text box
    if (!textToSend) setInput('');

    if (!token) {
      setMessages((prev) => [...prev, { sender: 'ai', text: 'Please sign in or register to interact with the MarketMind AI Assistant.' }]);
      return;
    }

    // Append user message
    setMessages((prev) => [...prev, { sender: 'user', text }]);
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: text })
      });

      if (response.ok) {
        const data = await response.json();
        setMessages((prev) => [...prev, { sender: 'ai', text: data.response }]);
      } else {
        setMessages((prev) => [
          ...prev, 
          { sender: 'ai', text: 'Sorry, I encountered an issue accessing my intelligence banks. Please verify your connection or authorization.' }
        ]);
      }
    } catch (e) {
      setMessages((prev) => [
        ...prev, 
        { sender: 'ai', text: 'Error connecting to the API server. Ensure the backend FastAPI server is running on port 8000.' }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper to convert simple markdown (bold, lists, headers) to HTML lines safely
  const renderMessageContent = (txt) => {
    return txt.split('\n').map((line, idx) => {
      let renderedLine = line;
      
      // Handle Headers
      if (line.startsWith('### ')) {
        return <h4 key={idx} className="text-sm font-bold text-accentIndigo mt-3 mb-1">{line.replace('### ', '')}</h4>;
      }
      if (line.startsWith('**Outlook: ')) {
        const outlookText = line.replace('**Outlook: ', '').replace('**', '');
        let bgClass = 'bg-slate-800 text-slate-300';
        if (outlookText.includes('BUY') || outlookText.includes('BULLISH')) bgClass = 'bg-successGreen/15 text-successGreen';
        if (outlookText.includes('SELL') || outlookText.includes('BEARISH')) bgClass = 'bg-dangerRed/15 text-dangerRed';
        return (
          <div key={idx} className={`my-2 p-2 rounded-lg border border-white/5 font-bold text-xs inline-block ${bgClass}`}>
            Outlook: {outlookText}
          </div>
        );
      }

      // Handle Bold
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIndex = 0;
      let match;
      
      while ((match = boldRegex.exec(line)) !== null) {
        if (match.index > lastIndex) {
          parts.push(line.substring(lastIndex, match.index));
        }
        parts.push(<strong key={match.index} className="text-white font-semibold">{match[1]}</strong>);
        lastIndex = boldRegex.lastIndex;
      }
      if (lastIndex < line.length) {
        parts.push(line.substring(lastIndex));
      }
      
      renderedLine = parts.length > 0 ? parts : renderedLine;

      // Handle Bullet Points
      if (line.startsWith('- ')) {
        return (
          <li key={idx} className="ml-4 list-disc text-xs text-slate-300 my-1">
            {line.substring(2)}
          </li>
        );
      }

      return (
        <p key={idx} className="text-xs text-slate-300 my-1 leading-relaxed">
          {renderedLine}
        </p>
      );
    });
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 bg-accentIndigo hover:bg-accentIndigo/90 text-white p-3.5 rounded-full shadow-glow flex items-center justify-center transition-all duration-300 hover:scale-110"
        title="Open AI Market Assistant"
      >
        <MessageCircle className="w-6 h-6 animate-pulse" />
      </button>
    );
  }

  return (
    <div className="fixed top-20 right-4 bottom-4 w-[380px] z-50 glass-panel border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn">
      {/* Header */}
      <div className="p-4 border-b border-slate-800/80 bg-slate-950/60 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Bot className="w-5 h-5 text-accentIndigo" />
          <span className="font-semibold text-sm text-slate-200">AI Assistant</span>
          <span className="text-[10px] bg-accentIndigo/10 text-accentIndigo border border-accentIndigo/20 px-1.5 py-0.2 rounded font-medium">
            Active
          </span>
        </div>
        <button 
          onClick={() => setIsOpen(false)}
          className="text-slate-400 hover:text-white p-1 hover:bg-slate-800/60 rounded-lg transition-all"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-950/20">
        {messages.map((msg, index) => {
          const isAI = msg.sender === 'ai';
          return (
            <div key={index} className={`flex ${isAI ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[85%] rounded-xl p-3 text-xs leading-relaxed border ${
                isAI 
                  ? 'bg-slate-900/60 text-slate-300 border-slate-800/60 rounded-tl-none' 
                  : 'bg-accentIndigo/10 text-white border-accentIndigo/20 rounded-tr-none'
              }`}>
                {isAI && (
                  <div className="flex items-center space-x-1.5 text-[10px] font-bold text-accentIndigo mb-1">
                    <Sparkles className="w-3 h-3" />
                    <span>MARKETMIND AI</span>
                  </div>
                )}
                <div className="space-y-1">{renderMessageContent(msg.text)}</div>
              </div>
            </div>
          );
        })}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-900/60 text-slate-400 border border-slate-800/60 rounded-xl rounded-tl-none p-3 text-xs flex items-center space-x-2">
              <Bot className="w-3.5 h-3.5 text-accentIndigo animate-bounce" />
              <span className="animate-pulse">Thinking... analyzing indicators...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Panel */}
      <div className="p-3 bg-slate-950/40 border-t border-slate-800/50">
        <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1.5">
          Quick Queries
        </span>
        <div className="flex flex-wrap gap-1.5">
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              disabled={isLoading}
              onClick={() => handleSend(qp.text)}
              className="text-[10px] bg-slate-800/50 hover:bg-accentIndigo/10 text-slate-300 hover:text-accentIndigo border border-slate-800 hover:border-accentIndigo/20 px-2 py-1 rounded-md transition-all cursor-pointer"
            >
              {qp.display}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 bg-slate-950/70 border-t border-slate-800 flex items-center space-x-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about BTC or Apple..."
          className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-accentIndigo focus:ring-1 focus:ring-accentIndigo transition-all"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="bg-accentIndigo hover:bg-accentIndigo/95 disabled:bg-slate-800 text-white p-2 rounded-lg transition-all"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
