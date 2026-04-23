/**
 * IndexedDB Database Layer using Dexie.js
 * Stores proposals, templates, sessions, and analytics offline-first
 */

import Dexie, { Table } from 'dexie';

// Database Models
export interface Proposal {
  id?: number;
  title: string;
  content: string;
  jobDescription?: string;
  keywords: string[];
  createdAt: Date;
  updatedAt: Date;
  wordCount: number;
  readabilityScore: number;
  status: 'draft' | 'review' | 'sent' | 'won' | 'lost';
  templateId?: number;
  version: number;
  tags: string[];
}

export interface Template {
  id?: number;
  name: string;
  description: string;
  content: string;
  sections: TemplateSection[];
  category: 'proposal' | 'cover_letter' | 'email' | 'custom';
  isPremium: boolean;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TemplateSection {
  id: string;
  title: string;
  content: string;
  placeholder: string;
  order: number;
  required: boolean;
}

export interface FocusSession {
  id?: number;
  title: string;
  startTime: Date;
  endTime?: Date;
  duration: number; // minutes
  tabsSnapshot: TabSnapshot[];
  distractionsArchived: number;
  pomodoroCount: number;
  interruptions: Interruption[];
  notes?: string;
  tags: string[];
}

export interface TabSnapshot {
  url: string;
  title: string;
  favicon?: string;
  timestamp: Date;
}

export interface Interruption {
  timestamp: Date;
  duration: number; // seconds
  type: 'tab_switch' | 'window_blur' | 'manual';
}

export interface AnalyticsEvent {
  id?: number;
  type: 'proposal_created' | 'proposal_sent' | 'focus_session' | 'word_written' | 'template_used' | 'ai_used';
  timestamp: Date;
  metadata: Record<string, any>;
  value?: number; // For quantitative tracking (word count, duration, etc.)
}

export interface UserSettings {
  id?: number;
  userId: string;
  theme: 'light' | 'dark' | 'system';
  defaultTone: string;
  pomodoroLength: number; // minutes
  breakLength: number; // minutes
  autoSave: boolean;
  aiEnabled: boolean;
  notificationsEnabled: boolean;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
}

// Dexie Database Class
export class FocusForgeDB extends Dexie {
  proposals!: Table<Proposal>;
  templates!: Table<Template>;
  focusSessions!: Table<FocusSession>;
  analyticsEvents!: Table<AnalyticsEvent>;
  userSettings!: Table<UserSettings>;

  constructor() {
    super('FocusForgeDB');
    
    this.version(1).stores({
      proposals: '++id, title, status, createdAt, updatedAt, templateId, *tags',
      templates: '++id, name, category, isPremium, createdAt',
      focusSessions: '++id, title, startTime, endTime, *tags',
      analyticsEvents: '++id, type, timestamp',
      userSettings: '++id, userId',
    });
  }
}

// Create singleton instance
export const db = new FocusForgeDB();

/**
 * Database utility functions
 */

// Proposals
export async function createProposal(proposal: Omit<Proposal, 'id' | 'createdAt' | 'updatedAt' | 'version'>): Promise<number> {
  return await db.proposals.add({
    ...proposal,
    createdAt: new Date(),
    updatedAt: new Date(),
    version: 1,
  });
}

export async function updateProposal(id: number, updates: Partial<Proposal>): Promise<void> {
  const existing = await db.proposals.get(id);
  if (!existing) throw new Error('Proposal not found');
  
  await db.proposals.update(id, {
    ...updates,
    updatedAt: new Date(),
    version: existing.version + 1,
  });
}

export async function getProposal(id: number): Promise<Proposal | undefined> {
  return await db.proposals.get(id);
}

export async function getAllProposals(filter?: {
  status?: Proposal['status'];
  limit?: number;
}): Promise<Proposal[]> {
  let query = db.proposals.orderBy('updatedAt').reverse();
  
  if (filter?.status) {
    query = query.filter(p => p.status === filter.status);
  }
  
  if (filter?.limit) {
    return await query.limit(filter.limit).toArray();
  }
  
  return await query.toArray();
}

export async function deleteProposal(id: number): Promise<void> {
  await db.proposals.delete(id);
}

export async function searchProposals(searchTerm: string): Promise<Proposal[]> {
  const lowerTerm = searchTerm.toLowerCase();
  return await db.proposals
    .filter(p => 
      p.title.toLowerCase().includes(lowerTerm) ||
      p.content.toLowerCase().includes(lowerTerm) ||
      p.tags.some(tag => tag.toLowerCase().includes(lowerTerm))
    )
    .toArray();
}

// Templates
export async function createTemplate(template: Omit<Template, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>): Promise<number> {
  return await db.templates.add({
    ...template,
    usageCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function getTemplate(id: number): Promise<Template | undefined> {
  return await db.templates.get(id);
}

export async function getAllTemplates(category?: Template['category']): Promise<Template[]> {
  if (category) {
    return await db.templates
      .where('category')
      .equals(category)
      .toArray();
  }
  return await db.templates.toArray();
}

export async function incrementTemplateUsage(id: number): Promise<void> {
  const template = await db.templates.get(id);
  if (template) {
    await db.templates.update(id, {
      usageCount: template.usageCount + 1,
      updatedAt: new Date(),
    });
  }
}

// Focus Sessions
export async function createFocusSession(session: Omit<FocusSession, 'id'>): Promise<number> {
  return await db.focusSessions.add(session);
}

export async function updateFocusSession(id: number, updates: Partial<FocusSession>): Promise<void> {
  await db.focusSessions.update(id, updates);
}

export async function getFocusSession(id: number): Promise<FocusSession | undefined> {
  return await db.focusSessions.get(id);
}

export async function getRecentFocusSessions(limit: number = 10): Promise<FocusSession[]> {
  return await db.focusSessions
    .orderBy('startTime')
    .reverse()
    .limit(limit)
    .toArray();
}

// Analytics
export async function trackEvent(
  type: AnalyticsEvent['type'],
  metadata: Record<string, any> = {},
  value?: number
): Promise<number> {
  return await db.analyticsEvents.add({
    type,
    timestamp: new Date(),
    metadata,
    value,
  });
}

export async function getAnalyticsEvents(
  startDate: Date,
  endDate: Date,
  type?: AnalyticsEvent['type']
): Promise<AnalyticsEvent[]> {
  let query = db.analyticsEvents
    .where('timestamp')
    .between(startDate, endDate, true, true);
  
  const events = await query.toArray();
  
  if (type) {
    return events.filter(e => e.type === type);
  }
  
  return events;
}

// Settings
export async function saveUserSettings(settings: Omit<UserSettings, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
  const existing = await db.userSettings.where('userId').equals(settings.userId).first();
  
  if (existing) {
    await db.userSettings.update(existing.id!, {
      ...settings,
      updatedAt: new Date(),
    });
    return existing.id!;
  } else {
    return await db.userSettings.add({
      ...settings,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
}

export async function getUserSettings(userId: string): Promise<UserSettings | undefined> {
  return await db.userSettings.where('userId').equals(userId).first();
}

/**
 * Seed default templates (run on first app load)
 */
export async function seedDefaultTemplates(): Promise<void> {
  const existingCount = await db.templates.count();
  if (existingCount > 0) return; // Already seeded
  
  const defaultTemplates: Omit<Template, 'id' | 'usageCount' | 'createdAt' | 'updatedAt'>[] = [
    {
      name: 'Standard Proposal',
      description: 'Professional proposal template for freelance projects',
      category: 'proposal',
      isPremium: false,
      content: '',
      sections: [
        {
          id: 'intro',
          title: 'Introduction',
          content: '',
          placeholder: 'Introduce yourself and your expertise...',
          order: 1,
          required: true,
        },
        {
          id: 'understanding',
          title: 'Project Understanding',
          content: '',
          placeholder: 'Demonstrate your understanding of the project requirements...',
          order: 2,
          required: true,
        },
        {
          id: 'approach',
          title: 'Approach & Methodology',
          content: '',
          placeholder: 'Explain your approach to solving the problem...',
          order: 3,
          required: true,
        },
        {
          id: 'timeline',
          title: 'Timeline & Deliverables',
          content: '',
          placeholder: 'Outline project timeline and key deliverables...',
          order: 4,
          required: false,
        },
        {
          id: 'pricing',
          title: 'Investment',
          content: '',
          placeholder: 'Present your pricing structure...',
          order: 5,
          required: false,
        },
      ],
    },
    {
      name: 'Quick Pitch',
      description: 'Concise proposal for quick turnaround projects',
      category: 'proposal',
      isPremium: false,
      content: '',
      sections: [
        {
          id: 'hook',
          title: 'Opening',
          content: '',
          placeholder: 'Grab attention with a strong opening...',
          order: 1,
          required: true,
        },
        {
          id: 'solution',
          title: 'Your Solution',
          content: '',
          placeholder: 'Quickly explain how you\'ll solve their problem...',
          order: 2,
          required: true,
        },
        {
          id: 'cta',
          title: 'Next Steps',
          content: '',
          placeholder: 'Clear call-to-action...',
          order: 3,
          required: true,
        },
      ],
    },
    {
      name: 'Cover Letter - Technical',
      description: 'Technical role cover letter template',
      category: 'cover_letter',
      isPremium: false,
      content: '',
      sections: [
        {
          id: 'opening',
          title: 'Opening',
          content: '',
          placeholder: 'Professional greeting and introduction...',
          order: 1,
          required: true,
        },
        {
          id: 'experience',
          title: 'Relevant Experience',
          content: '',
          placeholder: 'Highlight technical experience and skills...',
          order: 2,
          required: true,
        },
        {
          id: 'closing',
          title: 'Closing',
          content: '',
          placeholder: 'Express enthusiasm and next steps...',
          order: 3,
          required: true,
        },
      ],
    },
  ];
  
  for (const template of defaultTemplates) {
    await createTemplate(template);
  }
  
  console.log('Default templates seeded');
}

/**
 * Export database for backup
 */
export async function exportDatabase(): Promise<string> {
  const data = {
    proposals: await db.proposals.toArray(),
    templates: await db.templates.toArray(),
    focusSessions: await db.focusSessions.toArray(),
    analyticsEvents: await db.analyticsEvents.toArray(),
    userSettings: await db.userSettings.toArray(),
  };
  
  return JSON.stringify(data, null, 2);
}

/**
 * Import database from backup
 */
export async function importDatabase(jsonData: string): Promise<void> {
  try {
    const data = JSON.parse(jsonData);
    
    // Clear existing data
    await db.proposals.clear();
    await db.templates.clear();
    await db.focusSessions.clear();
    await db.analyticsEvents.clear();
    await db.userSettings.clear();
    
    // Import new data
    if (data.proposals) await db.proposals.bulkAdd(data.proposals);
    if (data.templates) await db.templates.bulkAdd(data.templates);
    if (data.focusSessions) await db.focusSessions.bulkAdd(data.focusSessions);
    if (data.analyticsEvents) await db.analyticsEvents.bulkAdd(data.analyticsEvents);
    if (data.userSettings) await db.userSettings.bulkAdd(data.userSettings);
    
    console.log('Database imported successfully');
  } catch (error) {
    console.error('Error importing database:', error);
    throw new Error('Invalid database format');
  }
}
