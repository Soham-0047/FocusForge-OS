/**
 * Global Type Definitions for FocusForge OS
 */

// User Types
export interface User {
  id: string;
  email: string;
  name: string;
  plan: 'free' | 'pro';
  createdAt: Date;
  timezone: string;
}

// AI Service Types
export interface AIRequest {
  prompt: string;
  tone: ToneType;
  action: 'rewrite' | 'improve' | 'summarize' | 'expand';
  userId?: string;
  isPro?: boolean;
}

export interface AIResponse {
  text: string;
  cached: boolean;
  remaining: number;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export type ToneType = 'formal' | 'confident' | 'concise' | 'friendly' | 'technical' | 'persuasive';

// Proposal Types
export interface ProposalMetadata {
  client?: string;
  project?: string;
  budget?: string;
  deadline?: string;
  tags: string[];
}

// Export Types
export type ExportFormat = 'pdf' | 'docx' | 'md' | 'txt';

export interface ExportMetadata {
  author?: string;
  company?: string;
  email?: string;
  phone?: string;
  website?: string;
}

// Component Props
export interface EditorProps {
  initialContent?: string;
  onSave?: (content: string) => void;
  onExtract?: (keywords: any[]) => void;
  onReadabilityChange?: (score: any) => void;
}

export interface AnalyticsDashboardProps {
  period: 'week' | 'month' | 'custom';
  customStart?: Date;
  customEnd?: Date;
}

// API Response Types
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Notification Types
export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}
