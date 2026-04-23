/**
 * Stripe Integration for FocusForge OS
 * Handles Pro subscription checkout and management
 */

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const PRICE_ID = process.env.STRIPE_PRICE_ID || 'price_1234567890'; // Your Stripe price ID
const SUCCESS_URL = process.env.NEXT_PUBLIC_APP_URL + '/success';
const CANCEL_URL = process.env.NEXT_PUBLIC_APP_URL + '/pricing';

/**
 * Create Stripe checkout session
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, email, plan = 'pro' } = body;

    if (!STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: 'Stripe not configured' },
        { status: 500 }
      );
    }

    // Create Stripe checkout session
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'mode': 'subscription',
        'payment_method_types[]': 'card',
        'line_items[0][price]': PRICE_ID,
        'line_items[0][quantity]': '1',
        'success_url': SUCCESS_URL,
        'cancel_url': CANCEL_URL,
        'customer_email': email,
        'client_reference_id': userId,
        'allow_promotion_codes': 'true',
        'billing_address_collection': 'auto',
        'metadata[userId]': userId,
        'metadata[plan]': plan,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Stripe error:', error);
      return NextResponse.json(
        { error: 'Failed to create checkout session' },
        { status: 500 }
      );
    }

    const session = await response.json();

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Get subscription status
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const customerId = searchParams.get('customerId');

    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID required' },
        { status: 400 }
      );
    }

    if (!STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: 'Stripe not configured' },
        { status: 500 }
      );
    }

    // Get customer subscriptions
    const response = await fetch(
      `https://api.stripe.com/v1/subscriptions?customer=${customerId}&status=active`,
      {
        headers: {
          'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
        },
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch subscription' },
        { status: 500 }
      );
    }

    const data = await response.json();
    const subscription = data.data[0];

    if (!subscription) {
      return NextResponse.json({
        status: 'inactive',
        plan: 'free',
      });
    }

    return NextResponse.json({
      status: subscription.status,
      plan: 'pro',
      currentPeriodEnd: subscription.current_period_end,
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    });
  } catch (error) {
    console.error('Subscription status error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
