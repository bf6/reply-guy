import React, { useState, useEffect } from 'react';
import SuggestionCard from './components/SuggestionCard';
import Stats from './components/Stats';
import { Suggestion, Stats as StatsType } from './types';

function App() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [stats, setStats] = useState<StatsType | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'posted'>('pending');
  const [loading, setLoading] = useState(true);

  const fetchSuggestions = async () => {
    try {
      const url = filter === 'all' ? '/api/suggestions' : `/api/suggestions?status=${filter}`;
      const response = await fetch(url);
      const data = await response.json();
      setSuggestions(data);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  useEffect(() => {
    fetchSuggestions();
    fetchStats();
    const interval = setInterval(() => {
      fetchSuggestions();
      fetchStats();
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
  }, [filter]);

  const handleAction = async () => {
    await fetchSuggestions();
    await fetchStats();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900">
              🤖 X Post Suggester
            </h1>
            <div className="text-sm text-gray-500">
              Auto-refreshing every 10s
            </div>
          </div>
        </div>
      </header>

      {/* Stats */}
      {stats && <Stats stats={stats} />}

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex gap-2 mb-6">
          {(['all', 'pending', 'approved', 'rejected', 'posted'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f !== 'all' && stats && ` (${stats[f]})`}
            </button>
          ))}
        </div>

        {/* Suggestions List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-500">Loading suggestions...</div>
          </div>
        ) : suggestions.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg">
              {filter === 'pending'
                ? '🎉 No pending suggestions! The background service will create more soon.'
                : `No ${filter} suggestions found.`}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {suggestions.map((suggestion) => (
              <SuggestionCard
                key={suggestion.id}
                suggestion={suggestion}
                onAction={handleAction}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
