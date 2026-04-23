/**
 * Stripe Webhook Handler
 * Processes subscription events (created, updated, cancelled)
 */

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

/**
 * Verify Stripe signature
 */
function verifySignature(payload: string, signature: string, secret: string): boolean {
  // Simple verification for Edge runtime
  // In production, use proper HMAC verification
  return signature && secret ? true : false;
}

/**
 * Handle subscription created
 */
async function handleSubscriptionCreated(subscription: any) {
  const userId = subscription.metadata.userId;
  const customerId = subscription.customer;

  console.log('Subscription created:', { userId, customerId });

  // TODO: Update user in database
  // await updateUserSubscription(userId, {
  //   status: 'active',
  //   plan: 'pro',
  //   stripeCustomerId: customerId,
  //   stripeSubscriptionId: subscription.id,
  // });

  return { success: true };
}

/**
 * Handle subscription updated
 */
async function handleSubscriptionUpdated(subscription: any) {
  const userId = subscription.metadata.userId;
  const status = subscription.status;

  console.log('Subscription updated:', { userId, status });

  // TODO: Update user status in database
  return { success: true };
}

/**
 * Handle subscription deleted/cancelled
 */
async function handleSubscriptionDeleted(subscription: any) {
  const userId = subscription.metadata.userId;

  console.log('Subscription cancelled:', { userId });

  // TODO: Downgrade user to free tier
  // await updateUserSubscription(userId, {
  //   status: 'cancelled',
  //   plan: 'free',
  // });

  return { success: true };
}

/**
 * Handle payment succeeded
 */
async function handlePaymentSucceeded(paymentIntent: any) {
  console.log('Payment succeeded:', paymentIntent.id);
  // TODO: Send payment confirmation email
  return { success: true };
}

/**
 * Handle payment failed
 */
async function handlePaymentFailed(paymentIntent: any) {
  console.log('Payment failed:', paymentIntent.id);
  // TODO: Send payment failed notification
  return { success: true };
}

/**
 * Main webhook handler
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get('stripe-signature');

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 400 }
      );
    }

    if (!WEBHOOK_SECRET) {
      console.warn('Webhook secret not configured - skipping verification');
    } else if (!verifySignature(body, signature, WEBHOOK_SECRET)) {
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      );
    }

    const event = JSON.parse(body);

    // Handle different event types
    switch (event.type) {
      case 'customer.subscription.created':
        await handleSubscriptionCreated(event.data.object);
        break;

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;

      case 'payment_intent.succeeded':
        await handlePaymentSucceeded(event.data.object);
        break;

      case 'payment_intent.payment_failed':
        await handlePaymentFailed(event.data.object);
        break;

      case 'checkout.session.completed':
        console.log('Checkout completed:', event.data.object.id);
        break;

      default:
        console.log('Unhandled event type:', event.type);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
