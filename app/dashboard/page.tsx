'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation/Navigation';
import { analyzeStreak, recordActivity } from '@/lib/streak/calculator';
import { createFocusSession, createProposal, getAllProposals } from '@/lib/storage/database';
import { getProductivityStats } from '@/lib/analytics/calculator';
import type { StreakAnalysis } from '@/lib/streak/calculator';
import type { ProductivityStats } from '@/lib/analytics/calculator';
import type { Proposal } from '@/lib/storage/database';

// Add this at the top after imports
import { trackEvent } from '@/lib/storage/database';

// Add this helper function
const createTestData = async () => {
  // Create some test proposals
  const testProposals = [
    {
      title: 'Website Redesign Proposal',
      content: 'Professional website redesign with modern UI/UX...',
      jobDescription: 'Looking for web designer...',
      keywords: ['design', 'website', 'UI/UX'],
      wordCount: 450,
      readabilityScore: 68,
      status: 'sent' as const,
      tags: ['web', 'design'],
    },
    {
      title: 'Mobile App Development',
      content: 'React Native mobile app development...',
      jobDescription: 'Need mobile developer...',
      keywords: ['React Native', 'mobile', 'iOS', 'Android'],
      wordCount: 520,
      readabilityScore: 72,
      status: 'won' as const,
      tags: ['mobile', 'development'],
    },
    {
      title: 'Logo Design Project',
      content: 'Creative logo design for startup...',
      jobDescription: 'Startup needs logo...',
      keywords: ['logo', 'design', 'branding'],
      wordCount: 320,
      readabilityScore: 75,
      status: 'draft' as const,
      tags: ['design', 'branding'],
    },
  ];

  for (const proposal of testProposals) {
    await createProposal(proposal);
    await trackEvent('proposal_created', { title: proposal.title });
  }

  // Create test focus session
  const now = new Date();
  await createFocusSession({
    title: 'Deep Work Session',
    startTime: now,
    duration: 45,
    tabsSnapshot: [],
    distractionsArchived: 2,
    pomodoroCount: 2,
    interruptions: [],
    tags: ['work'],
  });

  alert('Test data created! Refresh the page.');
};

export default function DashboardPage() {
  const [streak, setStreak] = useState<StreakAnalysis | null>(null);
  const [stats, setStats] = useState<ProductivityStats | null>(null);
  const [recentProposals, setRecentProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [streakData, statsData, proposals] = await Promise.all([
        Promise.resolve(analyzeStreak()),
        getProductivityStats('week'),
        getAllProposals({ limit: 5 }),
      ]);

      setStreak(streakData);
      setStats(statsData);
      setRecentProposals(proposals);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRecordActivity = () => {
    const updated = recordActivity();
    setStreak(analyzeStreak(updated));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <Navigation />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">
            Welcome back! 👋
          </h1>
          {stats && stats.proposals.total === 0 && (
            <button
              onClick={createTestData}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
            >
              📊 Generate Test Data
            </button>
          )}
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Here's what's happening with your productivity
          </p>
        </div>

        {/* Streak Card */}
        {streak && (
          <div className="mb-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-5xl font-bold mb-2">{streak.streak.currentStreak}</div>
                <div className="text-lg opacity-90">Day Streak 🔥</div>
              </div>
              <button
                onClick={handleRecordActivity}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg font-semibold transition-colors backdrop-blur-sm"
              >
                Record Today
              </button>
            </div>
            <div className="text-sm opacity-90">{streak.message}</div>
          </div>
        )}

        {/* Quick Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
              <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Proposals This Week</div>
              <div className="text-3xl font-bold text-slate-800 dark:text-slate-200">
                {stats.proposals.total}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
              <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Win Rate</div>
              <div className="text-3xl font-bold text-green-600">
                {stats.proposals.winRate}%
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
              <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Words Written</div>
              <div className="text-3xl font-bold text-blue-600">
                {stats.writing.totalWords.toLocaleString()}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
              <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Focus Time</div>
              <div className="text-3xl font-bold text-purple-600">
                {Math.floor(stats.focus.totalMinutes / 60)}h
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Link
            href="/proposals/new"
            className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow group"
          >
            <div className="text-4xl mb-3">📝</div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2 group-hover:text-primary-600">
              New Proposal
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Start writing with AI-powered keyword extraction
            </p>
          </Link>

          <Link
            href="/focus"
            className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow group"
          >
            <div className="text-4xl mb-3">🎯</div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2 group-hover:text-primary-600">
              Start Focus Session
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Begin a Pomodoro session for deep work
            </p>
          </Link>

          <Link
            href="/analytics"
            className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow group"
          >
            <div className="text-4xl mb-3">📈</div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2 group-hover:text-primary-600">
              View Analytics
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Check your productivity insights
            </p>
          </Link>
        </div>

        {/* Recent Proposals */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">
              Recent Proposals
            </h2>
            <Link
              href="/proposals"
              className="text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              View All →
            </Link>
          </div>

          {recentProposals.length > 0 ? (
            <div className="space-y-3">
              {recentProposals.map((proposal) => (
                <Link
                  key={proposal.id}
                  href={`/proposals/${proposal.id}`}
                  className="block p-4 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-primary-500 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                      {proposal.title}
                    </h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${proposal.status === 'won' ? 'bg-green-100 text-green-700' :
                        proposal.status === 'sent' ? 'bg-blue-100 text-blue-700' :
                          proposal.status === 'lost' ? 'bg-red-100 text-red-700' :
                            'bg-slate-100 text-slate-700'
                      }`}>
                      {proposal.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>{proposal.wordCount} words</span>
                    <span>Readability: {proposal.readabilityScore}</span>
                    <span>{new Date(proposal.updatedAt).toLocaleDateString()}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
              <div className="text-4xl mb-2">📝</div>
              <p>No proposals yet. Create your first one!</p>
              <Link
                href="/proposals/new"
                className="inline-block mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                Create Proposal
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
