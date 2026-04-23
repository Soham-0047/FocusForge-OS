'use client';

import { useState, useEffect } from 'react';
import { getProductivityStats, generateInsights, getChartData } from '@/lib/analytics/calculator';
import { analyzeStreak } from '@/lib/streak/calculator';
import type { ProductivityStats, InsightData } from '@/lib/analytics/calculator';
import type { StreakAnalysis } from '@/lib/streak/calculator';

export function AnalyticsDashboard() {
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [stats, setStats] = useState<ProductivityStats | null>(null);
  const [insights, setInsights] = useState<InsightData[]>([]);
  const [streak, setStreak] = useState<StreakAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, insightsData, streakData] = await Promise.all([
        getProductivityStats(period),
        generateInsights(),
        Promise.resolve(analyzeStreak()),
      ]);

      setStats(statsData);
      setInsights(insightsData);
      setStreak(streakData);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!stats || !streak) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600 dark:text-slate-400">No data available yet. Start creating proposals!</p>
      </div>
    );
  }

  const getInsightIcon = (type: InsightData['type']) => {
    switch (type) {
      case 'success': return '✅';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      case 'tip': return '💡';
      default: return '📊';
    }
  };

  const getInsightColor = (type: InsightData['type']) => {
    switch (type) {
      case 'success': return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
      case 'warning': return 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800';
      case 'info': return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800';
      case 'tip': return 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800';
      default: return 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">
          Analytics
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setPeriod('week')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              period === 'week'
                ? 'bg-primary-600 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600'
            }`}
          >
            This Week
          </button>
          <button
            onClick={() => setPeriod('month')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              period === 'month'
                ? 'bg-primary-600 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600'
            }`}
          >
            This Month
          </button>
        </div>
      </div>

      {/* Streak Card */}
      <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-5xl font-bold mb-2">{streak.streak.currentStreak}</div>
            <div className="text-lg opacity-90">Day Streak 🔥</div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold">{streak.stats.consistencyScore}%</div>
            <div className="text-sm opacity-90">Consistency</div>
          </div>
        </div>
        <div className="text-sm opacity-90">{streak.message}</div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Proposals */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Total Proposals</div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-2">
            {stats.proposals.total}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className={`px-2 py-1 rounded ${stats.trends.weekOverWeek >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {stats.trends.weekOverWeek >= 0 ? '+' : ''}{stats.trends.weekOverWeek}%
            </span>
            <span className="text-slate-500">vs last period</span>
          </div>
        </div>

        {/* Win Rate */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Win Rate</div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-2">
            {stats.proposals.winRate}%
          </div>
          <div className="text-xs text-slate-500">
            {stats.proposals.won} won / {stats.proposals.sent} sent
          </div>
        </div>

        {/* Words Written */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Words Written</div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-2">
            {stats.writing.totalWords.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500">
            {stats.writing.avgWordsPerDay}/day average
          </div>
        </div>

        {/* Focus Time */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Focus Time</div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-2">
            {Math.floor(stats.focus.totalMinutes / 60)}h {stats.focus.totalMinutes % 60}m
          </div>
          <div className="text-xs text-slate-500">
            {stats.focus.totalPomodoros} pomodoros completed
          </div>
        </div>
      </div>

      {/* Insights */}
      {insights.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">
            Insights & Recommendations
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {insights.slice(0, 6).map((insight, i) => (
              <div
                key={i}
                className={`p-4 rounded-xl border ${getInsightColor(insight.type)}`}
              >
                <div className="flex items-start gap-3">
                  <div className="text-2xl">{getInsightIcon(insight.type)}</div>
                  <div className="flex-1">
                    <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                      {insight.title}
                    </div>
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      {insight.description}
                    </div>
                    {insight.metric && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                          {insight.metric.value}
                        </span>
                        {insight.metric.change !== undefined && (
                          <span className={`text-xs px-2 py-0.5 rounded ${
                            insight.metric.change >= 0
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {insight.metric.change >= 0 ? '+' : ''}{insight.metric.change}%
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Proposal Breakdown */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4">
            Proposal Status
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Draft</span>
              <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {stats.proposals.draft}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Sent</span>
              <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {stats.proposals.sent}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Won</span>
              <span className="text-lg font-bold text-green-600">
                {stats.proposals.won}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Lost</span>
              <span className="text-lg font-bold text-red-600">
                {stats.proposals.lost}
              </span>
            </div>
          </div>
        </div>

        {/* Writing Stats */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4">
            Writing Quality
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Avg Readability</span>
              <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {stats.writing.avgReadabilityScore}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Avg Words/Proposal</span>
              <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {stats.proposals.avgWordCount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Most Productive</span>
              <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {stats.writing.mostProductiveDay}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Peak Hour</span>
              <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {stats.trends.mostActiveHour === 0 ? '12 AM' :
                 stats.trends.mostActiveHour < 12 ? `${stats.trends.mostActiveHour} AM` :
                 stats.trends.mostActiveHour === 12 ? '12 PM' :
                 `${stats.trends.mostActiveHour - 12} PM`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
