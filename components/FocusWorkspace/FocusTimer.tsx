'use client';

import { useState, useEffect } from 'react';
import { sessionManager, formatTime, getSessionProgress } from '@/lib/focus/sessionManager';
import type { ActiveSession, SessionState } from '@/lib/focus/sessionManager';
import { recordActivity } from '@/lib/streak/calculator';

export function FocusTimer() {
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [config, setConfig] = useState(sessionManager.getConfig());

  useEffect(() => {
    // Set up event listeners
    sessionManager.on('session-start', handleSessionUpdate);
    sessionManager.on('session-pause', handleSessionUpdate);
    sessionManager.on('session-resume', handleSessionUpdate);
    sessionManager.on('session-end', handleSessionEnd);
    sessionManager.on('timer-tick', handleTick);
    sessionManager.on('focus-complete', handleFocusComplete);
    sessionManager.on('break-complete', handleBreakComplete);

    // Load active session if exists
    const activeSession = sessionManager.getActiveSession();
    if (activeSession) {
      setSession(activeSession);
    }

    return () => {
      // Cleanup listeners
      sessionManager.off('session-start', handleSessionUpdate);
      sessionManager.off('session-pause', handleSessionUpdate);
      sessionManager.off('session-resume', handleSessionUpdate);
      sessionManager.off('session-end', handleSessionEnd);
      sessionManager.off('timer-tick', handleTick);
      sessionManager.off('focus-complete', handleFocusComplete);
      sessionManager.off('break-complete', handleBreakComplete);
    };
  }, []);

  const handleSessionUpdate = (updatedSession: ActiveSession) => {
    setSession(updatedSession);
  };

  const handleSessionEnd = () => {
    setSession(null);
  };

  const handleTick = () => {
    // Force re-render to update timer display
    const activeSession = sessionManager.getActiveSession();
    if (activeSession) {
      setSession({ ...activeSession });
    }
  };

  const handleFocusComplete = ({ pomodoroCount, isLongBreak }: any) => {
    // Record activity for streak
    recordActivity();
  };

  const handleBreakComplete = () => {
    // Session ended after break
  };

  const startSession = async () => {
    await sessionManager.startSession();
  };

  const pauseSession = () => {
    sessionManager.pauseSession();
  };

  const resumeSession = () => {
    sessionManager.resumeSession();
  };

  const endSession = () => {
    sessionManager.endSession();
  };

  const updateSettings = () => {
    sessionManager.updateConfig(config);
    setShowSettings(false);
  };

  const progress = session ? getSessionProgress(session.currentDuration, session.targetDuration) : 0;
  const timeRemaining = session ? session.targetDuration - session.currentDuration : 0;

  return (
    <div className="flex flex-col items-center justify-center p-8">
      {/* Timer Circle */}
      <div className="relative w-80 h-80 mb-8">
        {/* Progress Circle */}
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="160"
            cy="160"
            r="140"
            stroke="currentColor"
            strokeWidth="12"
            fill="none"
            className="text-slate-200 dark:text-slate-700"
          />
          <circle
            cx="160"
            cy="160"
            r="140"
            stroke="currentColor"
            strokeWidth="12"
            fill="none"
            strokeDasharray={`${2 * Math.PI * 140}`}
            strokeDashoffset={`${2 * Math.PI * 140 * (1 - progress / 100)}`}
            className={`transition-all duration-1000 ${
              session?.state === 'focus'
                ? 'text-primary-600'
                : session?.state === 'break'
                ? 'text-green-600'
                : 'text-slate-400'
            }`}
            strokeLinecap="round"
          />
        </svg>

        {/* Timer Display */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-6xl font-bold text-slate-800 dark:text-slate-200 mb-2">
            {session ? formatTime(timeRemaining) : '25:00'}
          </div>
          <div className="text-lg text-slate-600 dark:text-slate-400">
            {!session && 'Ready to focus'}
            {session?.state === 'focus' && 'Focus Time'}
            {session?.state === 'break' && 'Break Time'}
            {session?.state === 'paused' && 'Paused'}
          </div>
          {session && (
            <div className="mt-2 text-sm text-slate-500 dark:text-slate-500">
              Pomodoro {session.pomodoroCount}
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-4 mb-8">
        {!session && (
          <button
            onClick={startSession}
            className="px-8 py-3 bg-primary-600 text-white rounded-full font-semibold hover:bg-primary-700 transition-colors"
          >
            Start Focus
          </button>
        )}

        {session && session.state !== 'paused' && (
          <button
            onClick={pauseSession}
            className="px-8 py-3 bg-amber-600 text-white rounded-full font-semibold hover:bg-amber-700 transition-colors"
          >
            Pause
          </button>
        )}

        {session && session.state === 'paused' && (
          <button
            onClick={resumeSession}
            className="px-8 py-3 bg-green-600 text-white rounded-full font-semibold hover:bg-green-700 transition-colors"
          >
            Resume
          </button>
        )}

        {session && (
          <button
            onClick={endSession}
            className="px-8 py-3 bg-red-600 text-white rounded-full font-semibold hover:bg-red-700 transition-colors"
          >
            End Session
          </button>
        )}

        <button
          onClick={() => setShowSettings(!showSettings)}
          className="px-6 py-3 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
        >
          ⚙️
        </button>
      </div>

      {/* Stats */}
      {session && (
        <div className="grid grid-cols-3 gap-4 w-full max-w-md">
          <div className="p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm text-center">
            <div className="text-2xl font-bold text-primary-600">
              {session.pomodoroCount}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              Completed
            </div>
          </div>
          <div className="p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm text-center">
            <div className="text-2xl font-bold text-red-600">
              {session.interruptions.length}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              Interruptions
            </div>
          </div>
          <div className="p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm text-center">
            <div className="text-2xl font-bold text-green-600">
              {session.distractionsArchived}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              Archived
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-96 shadow-xl">
            <h3 className="text-xl font-bold mb-4 text-slate-800 dark:text-slate-200">
              Timer Settings
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Focus Duration (minutes)
                </label>
                <input
                  type="number"
                  value={config.focusDuration}
                  onChange={(e) => setConfig({ ...config, focusDuration: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                  min="1"
                  max="120"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Short Break (minutes)
                </label>
                <input
                  type="number"
                  value={config.shortBreakDuration}
                  onChange={(e) => setConfig({ ...config, shortBreakDuration: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                  min="1"
                  max="30"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Long Break (minutes)
                </label>
                <input
                  type="number"
                  value={config.longBreakDuration}
                  onChange={(e) => setConfig({ ...config, longBreakDuration: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                  min="1"
                  max="60"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Sessions Until Long Break
                </label>
                <input
                  type="number"
                  value={config.sessionsUntilLongBreak}
                  onChange={(e) => setConfig({ ...config, sessionsUntilLongBreak: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                  min="2"
                  max="10"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={updateSettings}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                Save
              </button>
              <button
                onClick={() => setShowSettings(false)}
                className="flex-1 px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
