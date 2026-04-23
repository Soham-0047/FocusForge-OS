'use client';

import { Navigation } from '@/components/Navigation/Navigation';
import { ProposalEditor } from '@/components/WritingEngine/ProposalEditor';

export default function ProposalsPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">
            New Proposal
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Create a winning proposal with AI-powered assistance
          </p>
        </div>
        <ProposalEditor />
      </main>
    </div>
  );
}
