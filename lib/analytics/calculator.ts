/**
 * Analytics Aggregation Engine
 * Calculates insights, trends, and productivity metrics from local data
 */

import { db, AnalyticsEvent, Proposal, FocusSession } from '../storage/database';
import { addDays, startOfDay, startOfWeek, startOfMonth, differenceInDays } from 'date-fns';

export interface ProductivityStats {
  period: {
    start: Date;
    end: Date;
    label: string;
  };
  proposals: {
    total: number;
    sent: number;
    won: number;
    lost: number;
    draft: number;
    winRate: number;
    avgWordCount: number;
  };
  writing: {
    totalWords: number;
    avgWordsPerDay: number;
    avgReadabilityScore: number;
    mostProductiveDay: string;
  };
  focus: {
    totalSessions: number;
    totalMinutes: number;
    avgSessionLength: number;
    totalPomodoros: number;
    avgInterruptions: number;
  };
  trends: {
    weekOverWeek: number; // Percentage change
    mostActiveHour: number;
    consistencyScore: number; // 0-100
  };
}

export interface InsightData {
  type: 'success' | 'warning' | 'info' | 'tip';
  title: string;
  description: string;
  metric?: {
    value: string | number;
    change?: number;
  };
  action?: {
    label: string;
    type: 'internal' | 'external';
  };
}

/**
 * Calculate moving average for trend analysis
 */
function calculateEMA(values: number[], period: number = 7): number[] {
  if (values.length === 0) return [];
  
  const k = 2 / (period + 1);
  const ema: number[] = [values[0]];
  
  for (let i = 1; i < values.length; i++) {
    ema.push(values[i] * k + ema[i - 1] * (1 - k));
  }
  
  return ema;
}

/**
 * Get proposals within date range
 */
async function getProposalsInRange(startDate: Date, endDate: Date): Promise<Proposal[]> {
  return await db.proposals
    .where('createdAt')
    .between(startDate, endDate, true, true)
    .toArray();
}

/**
 * Get focus sessions within date range
 */
async function getFocusSessionsInRange(startDate: Date, endDate: Date): Promise<FocusSession[]> {
  return await db.focusSessions
    .where('startTime')
    .between(startDate, endDate, true, true)
    .toArray();
}

/**
 * Calculate proposal statistics
 */
function calculateProposalStats(proposals: Proposal[]) {
  const total = proposals.length;
  const sent = proposals.filter(p => p.status === 'sent' || p.status === 'won' || p.status === 'lost').length;
  const won = proposals.filter(p => p.status === 'won').length;
  const lost = proposals.filter(p => p.status === 'lost').length;
  const draft = proposals.filter(p => p.status === 'draft').length;
  
  const winRate = sent > 0 ? (won / sent) * 100 : 0;
  
  const avgWordCount = total > 0
    ? proposals.reduce((sum, p) => sum + p.wordCount, 0) / total
    : 0;
  
  return {
    total,
    sent,
    won,
    lost,
    draft,
    winRate: Math.round(winRate * 10) / 10,
    avgWordCount: Math.round(avgWordCount),
  };
}

/**
 * Calculate writing statistics
 */
function calculateWritingStats(proposals: Proposal[], startDate: Date, endDate: Date) {
  const totalWords = proposals.reduce((sum, p) => sum + p.wordCount, 0);
  const days = Math.max(1, differenceInDays(endDate, startDate) + 1);
  const avgWordsPerDay = Math.round(totalWords / days);
  
  const avgReadabilityScore = proposals.length > 0
    ? proposals.reduce((sum, p) => sum + p.readabilityScore, 0) / proposals.length
    : 0;
  
  // Find most productive day
  const wordsByDay = new Map<string, number>();
  proposals.forEach(p => {
    const day = p.createdAt.toISOString().split('T')[0];
    wordsByDay.set(day, (wordsByDay.get(day) || 0) + p.wordCount);
  });
  
  let mostProductiveDay = 'N/A';
  let maxWords = 0;
  wordsByDay.forEach((words, day) => {
    if (words > maxWords) {
      maxWords = words;
      mostProductiveDay = new Date(day).toLocaleDateString('en-US', { weekday: 'long' });
    }
  });
  
  return {
    totalWords,
    avgWordsPerDay,
    avgReadabilityScore: Math.round(avgReadabilityScore * 10) / 10,
    mostProductiveDay,
  };
}

/**
 * Calculate focus session statistics
 */
function calculateFocusStats(sessions: FocusSession[]) {
  const totalSessions = sessions.length;
  const totalMinutes = sessions.reduce((sum, s) => sum + s.duration, 0);
  const avgSessionLength = totalSessions > 0 ? Math.round(totalMinutes / totalSessions) : 0;
  const totalPomodoros = sessions.reduce((sum, s) => sum + s.pomodoroCount, 0);
  
  const avgInterruptions = totalSessions > 0
    ? sessions.reduce((sum, s) => sum + s.interruptions.length, 0) / totalSessions
    : 0;
  
  return {
    totalSessions,
    totalMinutes,
    avgSessionLength,
    totalPomodoros,
    avgInterruptions: Math.round(avgInterruptions * 10) / 10,
  };
}

/**
 * Calculate trend data
 */
async function calculateTrends(
  currentProposals: Proposal[],
  previousProposals: Proposal[],
  sessions: FocusSession[]
): Promise<ProductivityStats['trends']> {
  // Week-over-week change
  const currentTotal = currentProposals.length;
  const previousTotal = previousProposals.length;
  const weekOverWeek = previousTotal > 0
    ? ((currentTotal - previousTotal) / previousTotal) * 100
    : 0;
  
  // Most active hour (from focus sessions)
  const hourCounts = new Array(24).fill(0);
  sessions.forEach(session => {
    const hour = session.startTime.getHours();
    hourCounts[hour]++;
  });
  const mostActiveHour = hourCounts.indexOf(Math.max(...hourCounts));
  
  // Consistency score (based on daily activity distribution)
  const activityByDay = new Map<string, number>();
  currentProposals.forEach(p => {
    const day = p.createdAt.toISOString().split('T')[0];
    activityByDay.set(day, (activityByDay.get(day) || 0) + 1);
  });
  
  sessions.forEach(s => {
    const day = s.startTime.toISOString().split('T')[0];
    activityByDay.set(day, (activityByDay.get(day) || 0) + 1);
  });
  
  const activeDays = activityByDay.size;
  const totalPossibleDays = Math.min(30, differenceInDays(new Date(), currentProposals[0]?.createdAt || new Date()));
  const consistencyScore = totalPossibleDays > 0
    ? Math.round((activeDays / totalPossibleDays) * 100)
    : 0;
  
  return {
    weekOverWeek: Math.round(weekOverWeek * 10) / 10,
    mostActiveHour,
    consistencyScore: Math.min(100, consistencyScore),
  };
}

/**
 * Get productivity statistics for a time period
 */
export async function getProductivityStats(
  period: 'week' | 'month' | 'custom',
  customStart?: Date,
  customEnd?: Date
): Promise<ProductivityStats> {
  const now = new Date();
  let startDate: Date;
  let endDate: Date;
  let label: string;
  
  switch (period) {
    case 'week':
      startDate = startOfWeek(now);
      endDate = now;
      label = 'This Week';
      break;
    case 'month':
      startDate = startOfMonth(now);
      endDate = now;
      label = 'This Month';
      break;
    case 'custom':
      startDate = customStart || addDays(now, -30);
      endDate = customEnd || now;
      label = 'Custom Range';
      break;
    default:
      startDate = addDays(now, -7);
      endDate = now;
      label = 'Last 7 Days';
  }
  
  // Get data for current period
  const proposals = await getProposalsInRange(startDate, endDate);
  const sessions = await getFocusSessionsInRange(startDate, endDate);
  
  // Get data for previous period (for comparison)
  const previousStart = addDays(startDate, -(differenceInDays(endDate, startDate) + 1));
  const previousEnd = addDays(startDate, -1);
  const previousProposals = await getProposalsInRange(previousStart, previousEnd);
  
  // Calculate statistics
  const proposalStats = calculateProposalStats(proposals);
  const writingStats = calculateWritingStats(proposals, startDate, endDate);
  const focusStats = calculateFocusStats(sessions);
  const trends = await calculateTrends(proposals, previousProposals, sessions);
  
  return {
    period: {
      start: startDate,
      end: endDate,
      label,
    },
    proposals: proposalStats,
    writing: writingStats,
    focus: focusStats,
    trends,
  };
}

/**
 * Generate personalized insights based on user activity
 */
export async function generateInsights(): Promise<InsightData[]> {
  const insights: InsightData[] = [];
  
  const stats = await getProductivityStats('month');
  
  // Win rate insights
  if (stats.proposals.sent >= 5) {
    if (stats.proposals.winRate >= 30) {
      insights.push({
        type: 'success',
        title: 'Excellent Win Rate!',
        description: `Your ${stats.proposals.winRate}% win rate is above average. Keep using what works!`,
        metric: {
          value: `${stats.proposals.winRate}%`,
          change: stats.trends.weekOverWeek,
        },
      });
    } else if (stats.proposals.winRate < 15) {
      insights.push({
        type: 'warning',
        title: 'Improve Your Proposals',
        description: 'Your win rate could be higher. Try using our AI tone optimization.',
        metric: {
          value: `${stats.proposals.winRate}%`,
        },
        action: {
          label: 'Improve Writing',
          type: 'internal',
        },
      });
    }
  }
  
  // Consistency insights
  if (stats.trends.consistencyScore < 40) {
    insights.push({
      type: 'info',
      title: 'Build a Routine',
      description: 'Consistent daily activity leads to better results. Try setting a daily writing goal.',
      metric: {
        value: `${stats.trends.consistencyScore}%`,
      },
    });
  } else if (stats.trends.consistencyScore >= 70) {
    insights.push({
      type: 'success',
      title: 'Great Consistency!',
      description: 'You\'re maintaining an excellent routine. Your habit is strong!',
      metric: {
        value: `${stats.trends.consistencyScore}%`,
      },
    });
  }
  
  // Focus session insights
  if (stats.focus.totalSessions > 0) {
    if (stats.focus.avgInterruptions > 5) {
      insights.push({
        type: 'warning',
        title: 'Too Many Interruptions',
        description: `Average ${stats.focus.avgInterruptions} interruptions per session. Try our distraction blocking features.`,
        action: {
          label: 'Improve Focus',
          type: 'internal',
        },
      });
    } else if (stats.focus.avgInterruptions < 2) {
      insights.push({
        type: 'success',
        title: 'Deep Work Master',
        description: `Only ${stats.focus.avgInterruptions} interruptions per session. You're in the zone!`,
      });
    }
  }
  
  // Readability insights
  if (stats.proposals.total > 0) {
    if (stats.writing.avgReadabilityScore < 60) {
      insights.push({
        type: 'tip',
        title: 'Simplify Your Writing',
        description: 'Lower readability scores might hurt your proposals. Aim for 60-70.',
        metric: {
          value: stats.writing.avgReadabilityScore,
        },
        action: {
          label: 'Check Readability',
          type: 'internal',
        },
      });
    }
  }
  
  // Growth insights
  if (stats.trends.weekOverWeek > 20) {
    insights.push({
      type: 'success',
      title: 'Strong Growth!',
      description: `${Math.abs(stats.trends.weekOverWeek)}% increase from last period. You're on fire! 🔥`,
      metric: {
        value: `+${stats.trends.weekOverWeek}%`,
      },
    });
  }
  
  // Productivity time insights
  if (stats.trends.mostActiveHour >= 0) {
    const hourLabel = stats.trends.mostActiveHour === 0 ? '12 AM' :
                     stats.trends.mostActiveHour < 12 ? `${stats.trends.mostActiveHour} AM` :
                     stats.trends.mostActiveHour === 12 ? '12 PM' :
                     `${stats.trends.mostActiveHour - 12} PM`;
    
    insights.push({
      type: 'info',
      title: 'Your Peak Time',
      description: `You're most productive around ${hourLabel}. Schedule important work then.`,
    });
  }
  
  return insights;
}

/**
 * Get data for charts (time series, weekly pattern, etc.)
 */
export async function getChartData(
  type: 'daily_words' | 'weekly_sessions' | 'proposal_status' | 'win_rate_trend',
  days: number = 30
): Promise<any> {
  const endDate = new Date();
  const startDate = addDays(endDate, -days);
  
  switch (type) {
    case 'daily_words': {
      const proposals = await getProposalsInRange(startDate, endDate);
      const wordsByDay = new Map<string, number>();
      
      // Initialize all days with 0
      for (let d = new Date(startDate); d <= endDate; d = addDays(d, 1)) {
        const key = d.toISOString().split('T')[0];
        wordsByDay.set(key, 0);
      }
      
      // Fill in actual data
      proposals.forEach(p => {
        const day = p.createdAt.toISOString().split('T')[0];
        wordsByDay.set(day, (wordsByDay.get(day) || 0) + p.wordCount);
      });
      
      return Array.from(wordsByDay.entries()).map(([date, words]) => ({
        date,
        words,
      }));
    }
    
    case 'weekly_sessions': {
      const sessions = await getFocusSessionsInRange(startDate, endDate);
      const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const sessionsByDay = new Array(7).fill(0);
      
      sessions.forEach(s => {
        const dayOfWeek = s.startTime.getDay();
        sessionsByDay[dayOfWeek]++;
      });
      
      return weekDays.map((day, index) => ({
        day,
        sessions: sessionsByDay[index],
      }));
    }
    
    case 'proposal_status': {
      const proposals = await getProposalsInRange(startDate, endDate);
      const statusCounts = {
        draft: 0,
        review: 0,
        sent: 0,
        won: 0,
        lost: 0,
      };
      
      proposals.forEach(p => {
        statusCounts[p.status]++;
      });
      
      return Object.entries(statusCounts).map(([status, count]) => ({
        status,
        count,
      }));
    }
    
    case 'win_rate_trend': {
      const proposals = await db.proposals.toArray();
      const weeklyData: { week: string; winRate: number }[] = [];
      
      // Group by week and calculate win rate
      const proposalsByWeek = new Map<string, { sent: number; won: number }>();
      
      proposals.forEach(p => {
        if (p.status === 'sent' || p.status === 'won' || p.status === 'lost') {
          const weekStart = startOfWeek(p.createdAt);
          const weekKey = weekStart.toISOString().split('T')[0];
          
          const current = proposalsByWeek.get(weekKey) || { sent: 0, won: 0 };
          current.sent++;
          if (p.status === 'won') current.won++;
          proposalsByWeek.set(weekKey, current);
        }
      });
      
      proposalsByWeek.forEach((data, week) => {
        weeklyData.push({
          week,
          winRate: data.sent > 0 ? (data.won / data.sent) * 100 : 0,
        });
      });
      
      return weeklyData.sort((a, b) => a.week.localeCompare(b.week));
    }
    
    default:
      return [];
  }
}
