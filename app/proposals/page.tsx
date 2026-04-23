'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation/Navigation';
import { getAllProposals, deleteProposal } from '@/lib/storage/database';
import type { Proposal } from '@/lib/storage/database';

export default function ProposalsPage() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'draft' | 'sent' | 'won' | 'lost'>('all');

  useEffect(() => {
    loadProposals();
  }, [filter]);

  const loadProposals = async () => {
    setLoading(true);
    try {
      const allProposals = await getAllProposals();
      const filtered = filter === 'all' 
        ? allProposals 
        : allProposals.filter(p => p.status === filter);
      setProposals(filtered);
    } catch (error) {
      console.error('Error loading proposals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this proposal?')) {
      await deleteProposal(id);
      loadProposals();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'won': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300';
      case 'sent': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';
      case 'lost': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
      case 'review': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">
              Proposals
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              Manage all your proposals in one place
            </p>
          </div>
          <Link
            href="/proposals/new"
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-semibold"
          >
            + New Proposal
          </Link>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {['all', 'draft', 'sent', 'won', 'lost'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status as any)}
              className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                filter === status
                  ? 'bg-primary-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {/* Proposals List */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : proposals.length > 0 ? (
          <div className="grid gap-4">
            {proposals.map((proposal) => (
              <div
                key={proposal.id}
                className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <Link
                      href={`/proposals/${proposal.id}`}
                      className="text-xl font-bold text-slate-800 dark:text-slate-200 hover:text-primary-600"
                    >
                      {proposal.title}
                    </Link>
                    <div className="flex items-center gap-3 mt-2 text-sm text-slate-500 dark:text-slate-400">
                      <span>📝 {proposal.wordCount} words</span>
                      <span>📊 Readability: {proposal.readabilityScore}</span>
                      <span>📅 {new Date(proposal.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(proposal.status)}`}>
                    {proposal.status}
                  </span>
                </div>

                {/* Keywords */}
                {proposal.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {proposal.keywords.slice(0, 5).map((keyword, i) => (
                      <span
                        key={i}
                        className="px-2 py-1 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 rounded text-xs"
                      >
                        {keyword}
                      </span>
                    ))}
                    {proposal.keywords.length > 5 && (
                      <span className="px-2 py-1 text-xs text-slate-500">
                        +{proposal.keywords.length - 5} more
                      </span>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <Link
                    href={`/proposals/${proposal.id}`}
                    className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(proposal.id!)}
                    className="px-3 py-1.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg text-sm hover:bg-red-200 dark:hover:bg-red-900/50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">📝</div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-2">
              No proposals yet
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Create your first proposal to get started
            </p>
            <Link
              href="/proposals/new"
              className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-semibold"
            >
              Create Proposal
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
