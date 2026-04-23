/**
 * Focus Session Manager
 * Handles Pomodoro timing, tab snapshots, and session state management
 * Includes cross-tab synchronization via BroadcastChannel
 */

import { createFocusSession, updateFocusSession, getFocusSession } from '../storage/database';
import type { FocusSession, TabSnapshot, Interruption } from '../storage/database';

export type SessionState = 'idle' | 'focus' | 'break' | 'paused';

export interface SessionConfig {
  focusDuration: number; // minutes
  shortBreakDuration: number; // minutes
  longBreakDuration: number; // minutes
  sessionsUntilLongBreak: number;
}

export interface ActiveSession {
  id: number;
  state: SessionState;
  startTime: Date;
  endTime?: Date;
  currentDuration: number; // seconds elapsed
  targetDuration: number; // seconds total
  pomodoroCount: number;
  interruptions: Interruption[];
  tabsSnapshot: TabSnapshot[];
  distractionsArchived: number;
}

const DEFAULT_CONFIG: SessionConfig = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  sessionsUntilLongBreak: 4,
};

class FocusSessionManager {
  private activeSession: ActiveSession | null = null;
  private intervalId: NodeJS.Timeout | null = null;
  private broadcastChannel: BroadcastChannel | null = null;
  private config: SessionConfig = DEFAULT_CONFIG;
  private listeners: Map<string, Set<Function>> = new Map();
  private lastVisibilityState: boolean = true;
  private visibilityChangeTime: number = Date.now();

  constructor() {
    if (typeof window !== 'undefined') {
      this.initBroadcastChannel();
      this.setupVisibilityTracking();
    }
  }

  /**
   * Initialize BroadcastChannel for cross-tab sync
   */
  private initBroadcastChannel(): void {
    try {
      this.broadcastChannel = new BroadcastChannel('focusforge-session');
      this.broadcastChannel.onmessage = (event) => {
        this.handleBroadcastMessage(event.data);
      };
    } catch (error) {
      console.error('BroadcastChannel not supported:', error);
    }
  }

  /**
   * Handle messages from other tabs
   */
  private handleBroadcastMessage(data: any): void {
    if (data.type === 'session-update') {
      this.activeSession = data.session;
      this.emit('session-sync', this.activeSession);
    } else if (data.type === 'session-end') {
      this.activeSession = null;
      this.emit('session-end', null);
    }
  }

  /**
   * Broadcast session update to other tabs
   */
  private broadcast(type: string, session: ActiveSession | null): void {
    if (this.broadcastChannel) {
      this.broadcastChannel.postMessage({ type, session });
    }
  }

  /**
   * Setup visibility change tracking for interruption detection
   */
  private setupVisibilityTracking(): void {
    document.addEventListener('visibilitychange', () => {
      const now = Date.now();
      const isVisible = !document.hidden;

      if (!isVisible && this.lastVisibilityState) {
        // Tab became hidden - potential interruption start
        this.visibilityChangeTime = now;
      } else if (isVisible && !this.lastVisibilityState) {
        // Tab became visible - potential interruption end
        const duration = Math.floor((now - this.visibilityChangeTime) / 1000);
        
        if (duration > 5 && this.activeSession?.state === 'focus') {
          // Only count as interruption if hidden for more than 5 seconds during focus
          this.recordInterruption('window_blur', duration);
        }
      }

      this.lastVisibilityState = isVisible;
    });
  }

  /**
   * Event emitter
   */
  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: Function): void {
    this.listeners.get(event)?.delete(callback);
  }

  private emit(event: string, data: any): void {
    this.listeners.get(event)?.forEach(callback => callback(data));
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<SessionConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): SessionConfig {
    return { ...this.config };
  }

  /**
   * Start a new focus session
   */
  async startSession(title?: string): Promise<number> {
    if (this.activeSession) {
      throw new Error('A session is already active');
    }

    const now = new Date();
    const targetDuration = this.config.focusDuration * 60; // Convert to seconds

    // Capture current tabs
    const tabs = await this.captureCurrentTabs();

    // Create database entry
    const sessionId = await createFocusSession({
      title: title || `Focus Session ${now.toLocaleTimeString()}`,
      startTime: now,
      duration: 0,
      tabsSnapshot: tabs,
      distractionsArchived: 0,
      pomodoroCount: 0,
      interruptions: [],
      tags: ['focus'],
    });

    // Create active session
    this.activeSession = {
      id: sessionId,
      state: 'focus',
      startTime: now,
      currentDuration: 0,
      targetDuration,
      pomodoroCount: 0,
      interruptions: [],
      tabsSnapshot: tabs,
      distractionsArchived: 0,
    };

    // Start timer
    this.startTimer();

    // Broadcast to other tabs
    this.broadcast('session-update', this.activeSession);

    this.emit('session-start', this.activeSession);

    return sessionId;
  }

  /**
   * Pause current session
   */
  pauseSession(): void {
    if (!this.activeSession || this.activeSession.state === 'paused') {
      return;
    }

    this.stopTimer();
    this.activeSession.state = 'paused';
    this.broadcast('session-update', this.activeSession);
    this.emit('session-pause', this.activeSession);
  }

  /**
   * Resume paused session
   */
  resumeSession(): void {
    if (!this.activeSession || this.activeSession.state !== 'paused') {
      return;
    }

    this.activeSession.state = 'focus';
    this.startTimer();
    this.broadcast('session-update', this.activeSession);
    this.emit('session-resume', this.activeSession);
  }

  /**
   * End current session
   */
  async endSession(): Promise<void> {
    if (!this.activeSession) {
      return;
    }

    this.stopTimer();

    // Update database
    await updateFocusSession(this.activeSession.id, {
      endTime: new Date(),
      duration: Math.floor(this.activeSession.currentDuration / 60), // Convert to minutes
      interruptions: this.activeSession.interruptions,
      distractionsArchived: this.activeSession.distractionsArchived,
      pomodoroCount: this.activeSession.pomodoroCount,
    });

    const endedSession = this.activeSession;
    this.activeSession = null;

    this.broadcast('session-end', null);
    this.emit('session-end', endedSession);
  }

  /**
   * Start timer loop
   */
  private startTimer(): void {
    this.stopTimer(); // Clear any existing timer

    this.intervalId = setInterval(() => {
      if (!this.activeSession) return;

      this.activeSession.currentDuration++;

      // Check if target duration reached
      if (this.activeSession.currentDuration >= this.activeSession.targetDuration) {
        this.handleTimerComplete();
      }

      // Emit tick event
      this.emit('timer-tick', {
        current: this.activeSession.currentDuration,
        target: this.activeSession.targetDuration,
        percentage: (this.activeSession.currentDuration / this.activeSession.targetDuration) * 100,
      });
    }, 1000);
  }

  /**
   * Stop timer loop
   */
  private stopTimer(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Handle timer completion
   */
  private handleTimerComplete(): void {
    if (!this.activeSession) return;

    const wasInFocus = this.activeSession.state === 'focus';

    if (wasInFocus) {
      // Focus session completed
      this.activeSession.pomodoroCount++;
      
      // Play sound notification
      this.playNotificationSound();
      
      // Show notification
      this.showNotification('Focus session complete!', 'Time for a break 🎉');

      // Determine break type
      const isLongBreak = this.activeSession.pomodoroCount % this.config.sessionsUntilLongBreak === 0;
      const breakDuration = isLongBreak ? this.config.longBreakDuration : this.config.shortBreakDuration;

      // Start break
      this.activeSession.state = 'break';
      this.activeSession.currentDuration = 0;
      this.activeSession.targetDuration = breakDuration * 60;

      this.emit('focus-complete', {
        pomodoroCount: this.activeSession.pomodoroCount,
        isLongBreak,
      });
    } else {
      // Break completed
      this.showNotification('Break complete!', 'Ready to focus? 💪');
      
      this.emit('break-complete', this.activeSession);

      // Auto-end or prompt for next session
      this.endSession();
    }

    this.broadcast('session-update', this.activeSession);
  }

  /**
   * Record an interruption
   */
  recordInterruption(type: Interruption['type'], duration?: number): void {
    if (!this.activeSession || this.activeSession.state !== 'focus') {
      return;
    }

    const interruption: Interruption = {
      timestamp: new Date(),
      duration: duration || 0,
      type,
    };

    this.activeSession.interruptions.push(interruption);
    this.emit('interruption', interruption);
  }

  /**
   * Archive distraction tabs
   */
  archiveDistraction(): void {
    if (!this.activeSession) return;

    this.activeSession.distractionsArchived++;
    this.emit('distraction-archived', this.activeSession.distractionsArchived);
  }

  /**
   * Capture current browser tabs
   */
  private async captureCurrentTabs(): Promise<TabSnapshot[]> {
    // Browser-specific implementation
    // For Chrome extension, use chrome.tabs API
    // For web app, return empty array or simulate
    
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      return new Promise((resolve) => {
        chrome.tabs.query({ currentWindow: true }, (tabs) => {
          const snapshots = tabs.map(tab => ({
            url: tab.url || '',
            title: tab.title || '',
            favicon: tab.favIconUrl,
            timestamp: new Date(),
          }));
          resolve(snapshots);
        });
      });
    }

    return [];
  }

  /**
   * Play notification sound
   */
  private playNotificationSound(): void {
    try {
      const audio = new Audio('/sounds/notification.mp3');
      audio.play().catch(() => {
        // Ignore errors (user interaction may be required)
      });
    } catch (error) {
      console.error('Error playing sound:', error);
    }
  }

  /**
   * Show browser notification
   */
  private async showNotification(title: string, body: string): Promise<void> {
    if (!('Notification' in window)) {
      return;
    }

    if (Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/icon-192.png' });
    } else if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        new Notification(title, { body, icon: '/icon-192.png' });
      }
    }
  }

  /**
   * Get current active session
   */
  getActiveSession(): ActiveSession | null {
    return this.activeSession ? { ...this.activeSession } : null;
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.stopTimer();
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
    }
    this.listeners.clear();
  }
}

// Export singleton instance
export const sessionManager = new FocusSessionManager();

// Export utility functions
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function getSessionProgress(current: number, target: number): number {
  return Math.min(100, (current / target) * 100);
}
