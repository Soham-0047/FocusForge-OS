'use client';

import { Navigation } from '@/components/Navigation/Navigation';
import { FocusTimer } from '@/components/FocusWorkspace/FocusTimer';

export default function FocusPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">
            Focus Mode
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Start a Pomodoro session for deep, distraction-free work
          </p>
        </div>
        <FocusTimer />
      </main>
    </div>
  );
}
