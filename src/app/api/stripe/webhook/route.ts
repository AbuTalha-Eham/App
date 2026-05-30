import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

export const runtime = "nodejs";

/**
 * Stripe webhook handler. Verifies the signature and reconciles subscription
 * state. When Supabase is configured, subscription status is written to the
 * `subscriptions` table via the service-role (admin) client.
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  if (!stripe || !env.stripeWebhookSecret) {
    return NextResponse.json({ error: "Stripe not configured." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, env.stripeWebhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await upsertSubscription({
          customerId: typeof session.customer === "string" ? session.customer : null,
          subscriptionId:
            typeof session.subscription === "string" ? session.subscription : null,
          status: "active",
          plan: (session.metadata?.plan as string) ?? null,
          email: session.customer_details?.email ?? null,
        });
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await upsertSubscription({
          customerId: typeof sub.customer === "string" ? sub.customer : null,
          subscriptionId: sub.id,
          status: sub.status,
          plan: (sub.metadata?.plan as string) ?? null,
          email: null,
        });
        break;
      }
      default:
        // Unhandled event types are acknowledged so Stripe stops retrying.
        break;
    }
  } catch (err) {
    console.error(`Error handling webhook ${event.type}:`, err);
    return NextResponse.json({ error: "Webhook handler failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

async function upsertSubscription(record: {
  customerId: string | null;
  subscriptionId: string | null;
  status: string;
  plan: string | null;
  email: string | null;
}) {
  const admin = createAdminClient();
  if (!admin) {
    // No Supabase service role configured — log only (demo / partial setup).
    console.info("[stripe] subscription event (not persisted):", record);
    return;
  }
  const { error } = await admin.from("subscriptions").upsert(
    {
      stripe_customer_id: record.customerId,
      stripe_subscription_id: record.subscriptionId,
      status: record.status,
      plan: record.plan,
      email: record.email,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" },
  );
  if (error) {
    console.error("[stripe] failed to persist subscription:", error.message);
  }
}
