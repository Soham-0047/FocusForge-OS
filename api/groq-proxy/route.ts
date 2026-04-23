/**
 * Groq AI Proxy - Vercel Edge Function
 * Provides streaming AI responses with rate limiting, caching, and fallback handling
 * Free tier: 3 requests per day per user
 */

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'llama-3.1-8b-instant'; // Fast and free
const MAX_TOKENS = 1024;
const RATE_LIMIT_FREE = 3; // 3 requests per day for free tier
const TIMEOUT_MS = 30000; // 30 second timeout

interface RateLimitData {
  count: number;
  lastReset: string; // ISO date
}

/**
 * Check rate limit for user (stored in edge KV or simple in-memory for MVP)
 * For production: Use Vercel Edge Config or Upstash Redis
 */
function checkRateLimit(userId: string, isPro: boolean): { allowed: boolean; remaining: number } {
  if (isPro) {
    return { allowed: true, remaining: -1 }; // Unlimited for Pro users
  }
  
  try {
    // For MVP: Use localStorage-like approach (will be edge KV in production)
    const key = `ratelimit_${userId}_${new Date().toISOString().split('T')[0]}`;
    const stored = globalThis.rateLimitCache?.get(key);
    
    let data: RateLimitData;
    if (stored) {
      data = JSON.parse(stored);
    } else {
      data = { count: 0, lastReset: new Date().toISOString().split('T')[0] };
    }
    
    // Reset if new day
    const today = new Date().toISOString().split('T')[0];
    if (data.lastReset !== today) {
      data = { count: 0, lastReset: today };
    }
    
    // Check limit
    if (data.count >= RATE_LIMIT_FREE) {
      return { allowed: false, remaining: 0 };
    }
    
    // Increment count
    data.count += 1;
    
    // Save back (in production, use edge KV)
    if (!globalThis.rateLimitCache) {
      globalThis.rateLimitCache = new Map();
    }
    globalThis.rateLimitCache.set(key, JSON.stringify(data));
    
    return { allowed: true, remaining: RATE_LIMIT_FREE - data.count };
  } catch (error) {
    console.error('Rate limit check error:', error);
    return { allowed: true, remaining: RATE_LIMIT_FREE }; // Fail open
  }
}

/**
 * Generate cache key for request
 */
function getCacheKey(prompt: string, tone: string): string {
  // Simple hash function for MVP
  let hash = 0;
  const str = `${prompt}_${tone}`;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return `cache_${Math.abs(hash)}`;
}

/**
 * Get cached response if available
 */
function getCachedResponse(cacheKey: string): string | null {
  try {
    if (!globalThis.responseCache) {
      globalThis.responseCache = new Map();
    }
    const cached = globalThis.responseCache.get(cacheKey);
    if (cached) {
      const { response, timestamp } = JSON.parse(cached);
      // Cache expires after 1 hour
      if (Date.now() - timestamp < 3600000) {
        return response;
      }
    }
  } catch (error) {
    console.error('Cache read error:', error);
  }
  return null;
}

/**
 * Save response to cache
 */
function cacheResponse(cacheKey: string, response: string): void {
  try {
    if (!globalThis.responseCache) {
      globalThis.responseCache = new Map();
    }
    // Limit cache size (keep last 100 entries)
    if (globalThis.responseCache.size > 100) {
      const firstKey = globalThis.responseCache.keys().next().value;
      globalThis.responseCache.delete(firstKey);
    }
    globalThis.responseCache.set(
      cacheKey,
      JSON.stringify({ response, timestamp: Date.now() })
    );
  } catch (error) {
    console.error('Cache write error:', error);
  }
}

/**
 * Call Groq API with timeout
 */
async function callGroqAPI(
  prompt: string,
  systemPrompt: string,
  stream: boolean = false
): Promise<Response> {
  const apiKey = process.env.GROQ_API_KEY;
  
  if (!apiKey) {
    throw new Error('GROQ_API_KEY not configured');
  }
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
  
  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: MAX_TOKENS,
        temperature: 0.7,
        stream,
      }),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`Groq API error: ${response.status}`);
    }
    
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

/**
 * Main API route handler
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, tone = 'formal', action = 'rewrite', userId = 'anonymous', isPro = false } = body;
    
    // Validate input
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Invalid prompt' },
        { status: 400 }
      );
    }
    
    if (prompt.length > 5000) {
      return NextResponse.json(
        { error: 'Prompt too long (max 5000 characters)' },
        { status: 400 }
      );
    }
    
    // Check rate limit
    const rateLimit = checkRateLimit(userId, isPro);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: 'Rate limit exceeded',
          message: 'You\'ve reached your daily limit. Upgrade to Pro for unlimited AI requests.',
          remaining: 0,
        },
        { status: 429 }
      );
    }
    
    // Check cache
    const cacheKey = getCacheKey(prompt, tone);
    const cached = getCachedResponse(cacheKey);
    
    if (cached) {
      return NextResponse.json({
        text: cached,
        cached: true,
        remaining: rateLimit.remaining,
      });
    }
    
    // Build system prompt based on action and tone
    let systemPrompt = '';
    switch (action) {
      case 'rewrite':
        systemPrompt = `You are a professional writing assistant. Rewrite the following text in a ${tone} tone while preserving the core message. Make it clear, compelling, and appropriate for business communication. Return only the rewritten text without any preamble.`;
        break;
      case 'improve':
        systemPrompt = `You are a professional writing assistant. Improve the following text by making it more ${tone}, fixing grammar, and enhancing clarity. Preserve the original structure and key points. Return only the improved text without any preamble.`;
        break;
      case 'summarize':
        systemPrompt = `You are a professional writing assistant. Provide a concise summary of the following text in a ${tone} tone. Extract key points and maintain professional language. Return only the summary without any preamble.`;
        break;
      case 'expand':
        systemPrompt = `You are a professional writing assistant. Expand on the following text by adding relevant details, examples, and context while maintaining a ${tone} tone. Return only the expanded text without any preamble.`;
        break;
      default:
        systemPrompt = `You are a professional writing assistant. Help improve the following text in a ${tone} tone. Return only the improved text without any preamble.`;
    }
    
    // Call Groq API
    try {
      const response = await callGroqAPI(prompt, systemPrompt, false);
      const data = await response.json();
      
      if (data.choices && data.choices[0] && data.choices[0].message) {
        const text = data.choices[0].message.content;
        
        // Cache the response
        cacheResponse(cacheKey, text);
        
        return NextResponse.json({
          text,
          cached: false,
          remaining: rateLimit.remaining,
          usage: data.usage,
        });
      } else {
        throw new Error('Invalid response from Groq API');
      }
    } catch (groqError) {
      console.error('Groq API error:', groqError);
      
      // Fallback: Return a helpful error message
      return NextResponse.json(
        {
          error: 'AI service temporarily unavailable',
          message: 'The AI service is currently unavailable. Please try again in a moment or continue with manual editing.',
          fallback: true,
        },
        { status: 503 }
      );
    }
  } catch (error) {
    console.error('API route error:', error);
    
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint for checking rate limit status
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId') || 'anonymous';
    const isPro = searchParams.get('isPro') === 'true';
    
    const rateLimit = checkRateLimit(userId, isPro);
    
    return NextResponse.json({
      remaining: rateLimit.remaining,
      limit: isPro ? -1 : RATE_LIMIT_FREE,
      resetDate: new Date().toISOString().split('T')[0],
    });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Type augmentation for global cache (for MVP, in production use Vercel KV)
declare global {
  var rateLimitCache: Map<string, string> | undefined;
  var responseCache: Map<string, string> | undefined;
}
