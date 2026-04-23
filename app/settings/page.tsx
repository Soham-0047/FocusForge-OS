'use client';

import { useState, useEffect } from 'react';
import { Navigation } from '@/components/Navigation/Navigation';
import { getUserSettings, saveUserSettings } from '@/lib/storage/database';
import { sessionManager } from '@/lib/focus/sessionManager';

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    name: '',
    theme: 'system' as 'light' | 'dark' | 'system',
    defaultTone: 'formal',
    pomodoroLength: 25,
    shortBreakLength: 5,
    longBreakLength: 15,
    autoSave: true,
    aiEnabled: true,
    notificationsEnabled: false,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const userSettings = await getUserSettings('default');
    if (userSettings) {
      setSettings({
        name: '',
        theme: userSettings.theme,
        defaultTone: userSettings.defaultTone,
        pomodoroLength: userSettings.pomodoroLength,
        shortBreakLength: 5,
        longBreakLength: 15,
        autoSave: userSettings.autoSave,
        aiEnabled: userSettings.aiEnabled,
        notificationsEnabled: userSettings.notificationsEnabled,
      });
    }
  };

  const handleSave = async () => {
    await saveUserSettings({
      userId: 'default',
      theme: settings.theme,
      defaultTone: settings.defaultTone,
      pomodoroLength: settings.pomodoroLength,
      autoSave: settings.autoSave,
      aiEnabled: settings.aiEnabled,
      notificationsEnabled: settings.notificationsEnabled,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });

    // Update session manager config
    sessionManager.updateConfig({
      focusDuration: settings.pomodoroLength,
      shortBreakDuration: settings.shortBreakLength,
      longBreakDuration: settings.longBreakLength,
      sessionsUntilLongBreak: 4,
    });

    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <Navigation />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">
            Settings
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Customize your FocusForge experience
          </p>
        </div>

        <div className="space-y-6">
          {/* Appearance */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">
              Appearance
            </h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Theme
              </label>
              <select
                value={settings.theme}
                onChange={(e) => setSettings({ ...settings, theme: e.target.value as any })}
                className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System</option>
              </select>
            </div>
          </div>

          {/* Writing */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">
              Writing Preferences
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Default Tone
                </label>
                <select
                  value={settings.defaultTone}
                  onChange={(e) => setSettings({ ...settings, defaultTone: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                >
                  <option value="formal">Formal & Professional</option>
                  <option value="confident">Confident & Assertive</option>
                  <option value="friendly">Friendly & Warm</option>
                  <option value="persuasive">Persuasive & Impactful</option>
                  <option value="concise">Concise & Direct</option>
                  <option value="technical">Technical & Precise</option>
                </select>
              </div>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={settings.autoSave}
                  onChange={(e) => setSettings({ ...settings, autoSave: e.target.checked })}
                  className="w-5 h-5 rounded"
                />
                <div>
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    Auto-Save
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    Automatically save your work every 2 seconds
                  </div>
                </div>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={settings.aiEnabled}
                  onChange={(e) => setSettings({ ...settings, aiEnabled: e.target.checked })}
                  className="w-5 h-5 rounded"
                />
                <div>
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    AI Writing Assistant
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    Enable AI-powered suggestions and rewrites (3/day free)
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Focus */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">
              Focus Sessions
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Focus Duration (minutes)
                </label>
                <input
                  type="number"
                  value={settings.pomodoroLength}
                  onChange={(e) => setSettings({ ...settings, pomodoroLength: parseInt(e.target.value) })}
                  min="5"
                  max="120"
                  className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Short Break (minutes)
                </label>
                <input
                  type="number"
                  value={settings.shortBreakLength}
                  onChange={(e) => setSettings({ ...settings, shortBreakLength: parseInt(e.target.value) })}
                  min="1"
                  max="30"
                  className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Long Break (minutes)
                </label>
                <input
                  type="number"
                  value={settings.longBreakLength}
                  onChange={(e) => setSettings({ ...settings, longBreakLength: parseInt(e.target.value) })}
                  min="5"
                  max="60"
                  className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900"
                />
              </div>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={settings.notificationsEnabled}
                  onChange={(e) => setSettings({ ...settings, notificationsEnabled: e.target.checked })}
                  className="w-5 h-5 rounded"
                />
                <div>
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    Desktop Notifications
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    Get notified when your focus sessions complete
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-semibold"
            >
              Save Settings
            </button>
            {saved && (
              <span className="text-green-600 dark:text-green-400 font-medium">
                ✓ Settings saved!
              </span>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
