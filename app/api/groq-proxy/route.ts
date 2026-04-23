/**
 * Groq AI Proxy - Vercel Edge Function
 * UPDATED: Better error handling and logging
 */

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'llama-3.1-8b-instant';
const MAX_TOKENS = 1024;
const RATE_LIMIT_FREE = 3;
const TIMEOUT_MS = 30000;

/**
 * Call Groq API
 */
async function callGroqAPI(prompt: string, systemPrompt: string): Promise<any> {
  const apiKey = process.env.GROQ_API_KEY;
  
  if (!apiKey) {
    console.error('❌ GROQ_API_KEY not found in environment variables');
    throw new Error('GROQ_API_KEY not configured');
  }

  console.log('🔑 API Key present:', apiKey.substring(0, 10) + '...');
  console.log('📤 Calling Groq API...');
  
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
      }),
    });
    
    console.log('📥 Groq response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Groq API error:', response.status, errorText);
      throw new Error(`Groq API error: ${response.status} - ${errorText}`);
    }
    
    const data = await response.json();
    console.log('✅ Groq response received');
    return data;
    
  } catch (error: any) {
    console.error('❌ Groq API call failed:', error.message);
    throw error;
  }
}

/**
 * Main API route handler
 */
export async function POST(req: NextRequest) {
  console.log('🚀 AI Enhancement request received');
  
  try {
    const body = await req.json();
    const { prompt, tone = 'formal', action = 'rewrite', userId = 'anonymous', isPro = false } = body;
    
    console.log('📝 Request details:', { action, tone, promptLength: prompt?.length });
    
    // Validate input
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Invalid prompt' },
        { status: 400 }
      );
    }
    
    // Build system prompt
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
    const data = await callGroqAPI(prompt, systemPrompt);
    
    if (data.choices && data.choices[0] && data.choices[0].message) {
      const text = data.choices[0].message.content;
      
      return NextResponse.json({
        text,
        cached: false,
        remaining: isPro ? -1 : RATE_LIMIT_FREE - 1,
        usage: data.usage,
      });
    } else {
      console.error('❌ Invalid Groq response structure:', data);
      throw new Error('Invalid response from Groq API');
    }
    
  } catch (error: any) {
    console.error('❌ API route error:', error.message);
    
    return NextResponse.json(
      {
        error: 'AI enhancement failed',
        message: error.message || 'Unknown error',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint for health check
 */
export async function GET(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  
  return NextResponse.json({
    status: 'ok',
    hasApiKey: !!apiKey,
    apiKeyPrefix: apiKey ? apiKey.substring(0, 10) + '...' : 'NOT SET',
    model: DEFAULT_MODEL,
  });
}
