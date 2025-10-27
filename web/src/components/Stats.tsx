import React from 'react';
import { Stats as StatsType } from '../types';

interface Props {
  stats: StatsType;
}

function Stats({ stats }: Props) {
  const total = stats.pending + stats.approved + stats.rejected + stats.posted;

  return (
    <div className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="text-sm font-medium text-gray-500 mb-1">Total</div>
            <div className="text-2xl font-bold text-gray-900">{total}</div>
          </div>

          <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
            <div className="text-sm font-medium text-yellow-700 mb-1">⏳ Pending</div>
            <div className="text-2xl font-bold text-yellow-900">{stats.pending}</div>
          </div>

          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <div className="text-sm font-medium text-green-700 mb-1">✅ Approved</div>
            <div className="text-2xl font-bold text-green-900">{stats.approved}</div>
          </div>

          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <div className="text-sm font-medium text-blue-700 mb-1">📮 Posted</div>
            <div className="text-2xl font-bold text-blue-900">{stats.posted}</div>
          </div>

          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <div className="text-sm font-medium text-red-700 mb-1">❌ Rejected</div>
            <div className="text-2xl font-bold text-red-900">{stats.rejected}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Stats;
