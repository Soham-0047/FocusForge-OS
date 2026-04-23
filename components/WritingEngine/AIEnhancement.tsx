'use client';

import { useState } from 'react';

interface AIEnhancementProps {
  content: string;
  onApply: (enhancedContent: string) => void;
}

export function AIEnhancement({ content, onApply }: AIEnhancementProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [enhanced, setEnhanced] = useState('');
  const [action, setAction] = useState<'rewrite' | 'improve' | 'summarize' | 'expand'>('improve');
  const [tone, setTone] = useState('formal');
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState('');

  const handleEnhance = async () => {
    if (!content || content.length < 10) {
      setError('Please write at least 10 characters first');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      // THIS IS WHERE GROQ API IS USED!
      const response = await fetch('/api/groq-proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: content,
          tone: tone,
          action: action,
          userId: 'default', // In production, use actual user ID
          isPro: false, // Set to true for Pro users
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'AI enhancement failed');
      }

      setEnhanced(data.text);
      setRemaining(data.remaining);
    } catch (err: any) {
      setError(err.message || 'Failed to enhance content');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    onApply(enhanced);
    setIsOpen(false);
    setEnhanced('');
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:shadow-lg transition-all font-semibold"
      >
        ✨ AI Enhance
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-96 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 p-4 z-50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-200">
              AI Enhancement
            </h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-slate-700"
            >
              ✕
            </button>
          </div>

          {/* Action Selection */}
          <div className="mb-3">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Action
            </label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value as any)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-sm"
            >
              <option value="improve">Improve Writing</option>
              <option value="rewrite">Rewrite Completely</option>
              <option value="summarize">Summarize</option>
              <option value="expand">Expand & Add Details</option>
            </select>
          </div>

          {/* Tone Selection */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Tone
            </label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-sm"
            >
              <option value="formal">Formal</option>
              <option value="confident">Confident</option>
              <option value="friendly">Friendly</option>
              <option value="persuasive">Persuasive</option>
              <option value="concise">Concise</option>
              <option value="technical">Technical</option>
            </select>
          </div>

          {/* Info */}
          <div className="mb-4 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
            <p className="text-xs text-purple-800 dark:text-purple-300">
              <strong>🤖 Using Groq AI:</strong> Fast LLaMA 3 inference
              {remaining !== null && (
                <span className="block mt-1">
                  Remaining today: <strong>{remaining}/3</strong> (Free tier)
                </span>
              )}
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
              <p className="text-xs text-red-800 dark:text-red-300">
                {error}
              </p>
            </div>
          )}

          {/* Enhanced Result */}
          {enhanced && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Enhanced Version
              </label>
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 max-h-40 overflow-y-auto text-sm">
                {enhanced}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            {!enhanced ? (
              <button
                onClick={handleEnhance}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin">⚡</span>
                    Enhancing...
                  </span>
                ) : (
                  '✨ Enhance with AI'
                )}
              </button>
            ) : (
              <>
                <button
                  onClick={handleApply}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                >
                  ✓ Apply Changes
                </button>
                <button
                  onClick={() => setEnhanced('')}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600"
                >
                  Try Again
                </button>
              </>
            )}
          </div>

          {/* Upgrade CTA */}
          {remaining !== null && remaining <= 1 && (
            <div className="mt-3 p-3 bg-gradient-to-r from-primary-50 to-blue-50 dark:from-primary-900/20 dark:to-blue-900/20 rounded-lg border border-primary-200 dark:border-primary-800">
              <p className="text-xs text-primary-800 dark:text-primary-300">
                <strong>Running low?</strong> Upgrade to Pro for unlimited AI enhancements!
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
