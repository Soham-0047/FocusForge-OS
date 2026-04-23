'use client';

import { useState } from 'react';
import { saveUserSettings } from '@/lib/storage/database';
import { seedDefaultTemplates } from '@/lib/storage/database';

interface OnboardingProps {
  onComplete: () => void;
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(1);
  const [userData, setUserData] = useState({
    name: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    defaultTone: 'formal',
    pomodoroLength: 25,
    autoSave: true,
    aiEnabled: true,
    notificationsEnabled: false,
  });

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1);
    } else {
      completeOnboarding();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const completeOnboarding = async () => {
    // Save user settings
    await saveUserSettings({
      userId: 'default', // In production, use actual user ID
      theme: 'system',
      ...userData,
    });

    // Seed templates
    await seedDefaultTemplates();

    // Mark onboarding as complete
    localStorage.setItem('onboarding_complete', 'true');

    onComplete();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-6">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full p-8">
        {/* Progress */}
        <div className="flex items-center justify-between mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center flex-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-colors ${
                  i <= step
                    ? 'bg-primary-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                }`}
              >
                {i}
              </div>
              {i < 4 && (
                <div
                  className={`flex-1 h-1 mx-2 transition-colors ${
                    i < step
                      ? 'bg-primary-600'
                      : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Welcome */}
        {step === 1 && (
          <div className="text-center">
            <div className="text-6xl mb-4">👋</div>
            <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-4">
              Welcome to FocusForge OS!
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Let's set up your productivity workspace in just a few steps.
            </p>
            <input
              type="text"
              value={userData.name}
              onChange={(e) => setUserData({ ...userData, name: e.target.value })}
              placeholder="What's your name?"
              className="w-full max-w-sm mx-auto px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 focus:border-primary-500 focus:outline-none text-center text-lg"
            />
          </div>
        )}

        {/* Step 2: Work Preferences */}
        {step === 2 && (
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">
              Your Work Style
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Customize FocusForge to match your workflow
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Default Tone for Proposals
                </label>
                <select
                  value={userData.defaultTone}
                  onChange={(e) => setUserData({ ...userData, defaultTone: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                >
                  <option value="formal">Formal & Professional</option>
                  <option value="confident">Confident & Assertive</option>
                  <option value="friendly">Friendly & Warm</option>
                  <option value="persuasive">Persuasive & Impactful</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Focus Session Length
                </label>
                <select
                  value={userData.pomodoroLength}
                  onChange={(e) => setUserData({ ...userData, pomodoroLength: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                >
                  <option value="15">15 minutes</option>
                  <option value="25">25 minutes (Classic Pomodoro)</option>
                  <option value="45">45 minutes (Deep Work)</option>
                  <option value="90">90 minutes (Ultra Focus)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Features */}
        {step === 3 && (
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">
              Enable Features
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Choose which features you want to use
            </p>

            <div className="space-y-4">
              <label className="flex items-center justify-between p-4 border border-slate-300 dark:border-slate-600 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    AI Writing Assistant
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    Get AI-powered suggestions and rewrites (3/day free)
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={userData.aiEnabled}
                  onChange={(e) => setUserData({ ...userData, aiEnabled: e.target.checked })}
                  className="w-5 h-5"
                />
              </label>

              <label className="flex items-center justify-between p-4 border border-slate-300 dark:border-slate-600 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    Auto-Save
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    Automatically save your work every 2 seconds
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={userData.autoSave}
                  onChange={(e) => setUserData({ ...userData, autoSave: e.target.checked })}
                  className="w-5 h-5"
                />
              </label>

              <label className="flex items-center justify-between p-4 border border-slate-300 dark:border-slate-600 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    Desktop Notifications
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    Get notified when your focus sessions complete
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={userData.notificationsEnabled}
                  onChange={(e) => setUserData({ ...userData, notificationsEnabled: e.target.checked })}
                  className="w-5 h-5"
                />
              </label>
            </div>
          </div>
        )}

        {/* Step 4: Ready */}
        {step === 4 && (
          <div className="text-center">
            <div className="text-6xl mb-4">🚀</div>
            <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-4">
              You're All Set{userData.name ? `, ${userData.name}` : ''}!
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              FocusForge is configured and ready to help you write better proposals and maintain deep focus.
            </p>
            
            <div className="bg-primary-50 dark:bg-primary-900/20 rounded-xl p-6 text-left mb-6">
              <h3 className="font-bold text-primary-900 dark:text-primary-200 mb-3">
                What's Next?
              </h3>
              <ul className="space-y-2 text-sm text-primary-800 dark:text-primary-300">
                <li className="flex items-start gap-2">
                  <span>✅</span>
                  <span>Create your first proposal using AI-powered keyword extraction</span>
                </li>
                <li className="flex items-start gap-2">
                  <span>✅</span>
                  <span>Start a focus session to build your productivity streak</span>
                </li>
                <li className="flex items-start gap-2">
                  <span>✅</span>
                  <span>Check your analytics to track your progress</span>
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-3 mt-8">
          {step > 1 && (
            <button
              onClick={handleBack}
              className="flex-1 px-6 py-3 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
            >
              Back
            </button>
          )}
          <button
            onClick={handleNext}
            disabled={step === 1 && !userData.name}
            className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {step === 4 ? "Let's Go!" : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
