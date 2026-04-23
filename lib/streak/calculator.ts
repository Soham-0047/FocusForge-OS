/**
 * Streak Calculator
 * Daily streak tracking with timezone handling, grace periods, and burnout detection
 * Features: Multi-timezone support, missed day recovery, weekly patterns, burnout alerts
 */

import { format, parseISO, differenceInDays, startOfDay, isToday, isYesterday, addDays } from 'date-fns';
import { utcToZonedTime, zonedTimeToUtc } from 'date-fns-tz';

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  totalDays: number;
  lastActivityDate: string; // ISO date string
  streakDates: string[]; // Array of ISO date strings
  weeklyPattern: number[]; // [Sun, Mon, Tue, Wed, Thu, Fri, Sat] activity counts
}

export interface StreakAnalysis {
  streak: StreakData;
  status: 'active' | 'grace' | 'broken' | 'recovery';
  message: string;
  burnoutRisk: 'low' | 'medium' | 'high';
  suggestions: string[];
  stats: {
    activeDaysThisWeek: number;
    activeDaysThisMonth: number;
    averageWeeklyDays: number;
    consistencyScore: number; // 0-100
  };
}

const GRACE_PERIOD_HOURS = 36; // Allow 36 hours before breaking streak
const BURNOUT_THRESHOLD = 28; // Consecutive days before burnout warning
const RECOVERY_MODE_THRESHOLD = 3; // Days per week minimum for healthy pattern

/**
 * Get user's timezone (with fallback)
 */
export function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

/**
 * Get current date in user's timezone as ISO string (YYYY-MM-DD)
 */
export function getTodayInTimezone(timezone?: string): string {
  const tz = timezone || getUserTimezone();
  const now = new Date();
  const zonedDate = utcToZonedTime(now, tz);
  return format(startOfDay(zonedDate), 'yyyy-MM-dd');
}

/**
 * Convert ISO date string to user's timezone
 */
export function dateToTimezone(isoDate: string, timezone?: string): Date {
  const tz = timezone || getUserTimezone();
  const date = parseISO(isoDate);
  return utcToZonedTime(date, tz);
}

/**
 * Calculate days between two ISO date strings
 */
export function daysBetween(date1: string, date2: string): number {
  const d1 = startOfDay(parseISO(date1));
  const d2 = startOfDay(parseISO(date2));
  return Math.abs(differenceInDays(d1, d2));
}

/**
 * Initialize new streak data
 */
export function initializeStreak(): StreakData {
  return {
    currentStreak: 0,
    longestStreak: 0,
    totalDays: 0,
    lastActivityDate: '',
    streakDates: [],
    weeklyPattern: [0, 0, 0, 0, 0, 0, 0], // Sun-Sat
  };
}

/**
 * Load streak from storage (localStorage/IndexedDB)
 */
export function loadStreak(): StreakData {
  try {
    const stored = localStorage.getItem('focusforge_streak');
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error loading streak:', error);
  }
  return initializeStreak();
}

/**
 * Save streak to storage
 */
export function saveStreak(streak: StreakData): void {
  try {
    localStorage.setItem('focusforge_streak', JSON.stringify(streak));
  } catch (error) {
    console.error('Error saving streak:', error);
  }
}

/**
 * Update weekly pattern based on activity date
 */
function updateWeeklyPattern(pattern: number[], date: string): number[] {
  const dayOfWeek = parseISO(date).getDay(); // 0 = Sunday, 6 = Saturday
  const newPattern = [...pattern];
  newPattern[dayOfWeek] = (newPattern[dayOfWeek] || 0) + 1;
  return newPattern;
}

/**
 * Record activity for today
 * Handles streak calculation, grace periods, and timezone edges
 */
export function recordActivity(existingStreak?: StreakData, timezone?: string): StreakData {
  const streak = existingStreak || loadStreak();
  const today = getTodayInTimezone(timezone);
  
  // Don't record if already recorded today
  if (streak.lastActivityDate === today) {
    return streak;
  }
  
  const lastDate = streak.lastActivityDate;
  let currentStreak = streak.currentStreak;
  
  // Handle first activity ever
  if (!lastDate) {
    currentStreak = 1;
  } else {
    const daysSinceLastActivity = daysBetween(lastDate, today);
    
    if (daysSinceLastActivity === 0) {
      // Same day - shouldn't happen due to check above, but handle it
      return streak;
    } else if (daysSinceLastActivity === 1) {
      // Consecutive day - increment streak
      currentStreak += 1;
    } else if (daysSinceLastActivity === 2) {
      // Within grace period (missed 1 day)
      currentStreak += 1;
      console.log('Grace period applied - streak maintained');
    } else {
      // Streak broken - start new streak
      currentStreak = 1;
    }
  }
  
  // Update streak data
  const updatedStreak: StreakData = {
    currentStreak,
    longestStreak: Math.max(streak.longestStreak, currentStreak),
    totalDays: streak.totalDays + 1,
    lastActivityDate: today,
    streakDates: [...streak.streakDates, today].slice(-365), // Keep last year
    weeklyPattern: updateWeeklyPattern(streak.weeklyPattern, today),
  };
  
  saveStreak(updatedStreak);
  return updatedStreak;
}

/**
 * Calculate consistency score (0-100)
 * Based on: streak length, weekly pattern balance, and total activity
 */
function calculateConsistencyScore(streak: StreakData): number {
  let score = 0;
  
  // Current streak contribution (max 40 points)
  score += Math.min(40, streak.currentStreak * 2);
  
  // Weekly pattern balance (max 30 points)
  const activeDays = streak.weeklyPattern.filter(d => d > 0).length;
  score += (activeDays / 7) * 30;
  
  // Total days contribution (max 30 points)
  score += Math.min(30, (streak.totalDays / 100) * 30);
  
  return Math.round(Math.min(100, score));
}

/**
 * Detect burnout risk based on activity patterns
 */
function detectBurnoutRisk(streak: StreakData): 'low' | 'medium' | 'high' {
  // Check consecutive days
  if (streak.currentStreak > BURNOUT_THRESHOLD) {
    return 'high';
  }
  
  // Check weekly intensity
  const recentDays = streak.streakDates.slice(-7);
  if (recentDays.length === 7) {
    return 'medium';
  }
  
  // Check all 7 days activity
  const activeDaysInWeek = streak.weeklyPattern.filter(d => d > 0).length;
  if (activeDaysInWeek === 7 && streak.currentStreak > 14) {
    return 'medium';
  }
  
  return 'low';
}

/**
 * Generate personalized suggestions based on streak status
 */
function generateSuggestions(analysis: Partial<StreakAnalysis>): string[] {
  const suggestions: string[] = [];
  const { streak, status, burnoutRisk } = analysis;
  
  if (!streak) return suggestions;
  
  // Burnout warnings
  if (burnoutRisk === 'high') {
    suggestions.push('🔥 You\'ve been on fire! Consider taking a rest day to avoid burnout');
    suggestions.push('Aim for 4-5 active days per week for sustainable productivity');
  } else if (burnoutRisk === 'medium') {
    suggestions.push('Great consistency! Remember to schedule rest days');
  }
  
  // Streak status suggestions
  if (status === 'broken') {
    suggestions.push('Streak broken, but you\'re building a new one! Keep going');
    suggestions.push('Tip: Set a daily reminder to maintain your streak');
  } else if (status === 'grace') {
    suggestions.push('You\'re in the grace period - log activity today to maintain your streak!');
  } else if (status === 'active' && streak.currentStreak >= 7) {
    suggestions.push(`Amazing! ${streak.currentStreak} days strong 🔥`);
  }
  
  // Pattern-based suggestions
  const weakDays = streak.weeklyPattern
    .map((count, index) => ({ day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index], count }))
    .filter(d => d.count === 0)
    .map(d => d.day);
  
  if (weakDays.length > 0 && weakDays.length < 4) {
    suggestions.push(`Try to be active on ${weakDays.join(', ')} to build a balanced routine`);
  }
  
  // Milestone celebrations
  if (streak.currentStreak === 7) {
    suggestions.push('🎉 First week complete! You\'re building a solid habit');
  } else if (streak.currentStreak === 30) {
    suggestions.push('🎉 30-day streak! You\'re officially consistent');
  } else if (streak.currentStreak === 100) {
    suggestions.push('🎉 100 days! You\'re a productivity champion!');
  }
  
  return suggestions;
}

/**
 * Get current streak status
 * Determines if streak is active, in grace period, or broken
 */
function getStreakStatus(streak: StreakData, timezone?: string): 'active' | 'grace' | 'broken' | 'recovery' {
  if (!streak.lastActivityDate) return 'broken';
  
  const today = getTodayInTimezone(timezone);
  const lastDate = streak.lastActivityDate;
  const daysSince = daysBetween(lastDate, today);
  
  if (daysSince === 0) {
    return 'active'; // Activity logged today
  } else if (daysSince === 1) {
    return 'grace'; // Within grace period (1 day)
  } else {
    // Check for recovery mode (3+ days per week)
    const recentWeek = streak.streakDates.slice(-7);
    if (recentWeek.length >= RECOVERY_MODE_THRESHOLD) {
      return 'recovery';
    }
    return 'broken';
  }
}

/**
 * Calculate weekly and monthly activity stats
 */
function calculateActivityStats(streak: StreakData, timezone?: string): StreakAnalysis['stats'] {
  const today = getTodayInTimezone(timezone);
  const todayDate = parseISO(today);
  
  // This week
  const weekStart = addDays(startOfDay(todayDate), -6); // Last 7 days
  const activeDaysThisWeek = streak.streakDates.filter(date => {
    const d = parseISO(date);
    return d >= weekStart && d <= todayDate;
  }).length;
  
  // This month
  const monthStart = addDays(startOfDay(todayDate), -29); // Last 30 days
  const activeDaysThisMonth = streak.streakDates.filter(date => {
    const d = parseISO(date);
    return d >= monthStart && d <= todayDate;
  }).length;
  
  // Average weekly days
  const totalWeeks = Math.max(1, Math.ceil(streak.totalDays / 7));
  const averageWeeklyDays = parseFloat((streak.totalDays / totalWeeks).toFixed(1));
  
  return {
    activeDaysThisWeek,
    activeDaysThisMonth,
    averageWeeklyDays,
    consistencyScore: calculateConsistencyScore(streak),
  };
}

/**
 * Get comprehensive streak analysis
 * Main function to call for full streak information
 */
export function analyzeStreak(existingStreak?: StreakData, timezone?: string): StreakAnalysis {
  const streak = existingStreak || loadStreak();
  const status = getStreakStatus(streak, timezone);
  const burnoutRisk = detectBurnoutRisk(streak);
  const stats = calculateActivityStats(streak, timezone);
  
  // Generate status message
  let message: string;
  switch (status) {
    case 'active':
      message = `${streak.currentStreak} day streak! Keep it up! 🔥`;
      break;
    case 'grace':
      message = 'Grace period active - log activity today to save your streak!';
      break;
    case 'broken':
      message = 'Start a new streak today!';
      break;
    case 'recovery':
      message = 'Recovery mode - you\'re maintaining a healthy pace';
      break;
  }
  
  const analysis: StreakAnalysis = {
    streak,
    status,
    message,
    burnoutRisk,
    suggestions: [],
    stats,
  };
  
  analysis.suggestions = generateSuggestions(analysis);
  
  return analysis;
}

/**
 * Reset streak (useful for testing or user request)
 */
export function resetStreak(): StreakData {
  const newStreak = initializeStreak();
  saveStreak(newStreak);
  return newStreak;
}

/**
 * Export streak data for backup
 */
export function exportStreak(streak?: StreakData): string {
  const data = streak || loadStreak();
  return JSON.stringify(data, null, 2);
}

/**
 * Import streak data from backup
 */
export function importStreak(jsonData: string): StreakData {
  try {
    const streak = JSON.parse(jsonData) as StreakData;
    saveStreak(streak);
    return streak;
  } catch (error) {
    console.error('Error importing streak:', error);
    throw new Error('Invalid streak data format');
  }
}
