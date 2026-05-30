import { NextResponse } from "next/server";
import { z } from "zod";
import { getStripe, priceIdForPlan } from "@/lib/stripe";
import { PLANS } from "@/lib/plans";
import { env } from "@/lib/env";

export const runtime = "nodejs";

const bodySchema = z.object({
  plan: z.enum(["starter", "pro", "scale"]),
  email: z.string().email().optional(),
});

export async function POST(request: Request) {
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      {
        error:
          "Billing is in demo mode. Add STRIPE_SECRET_KEY and price IDs to enable subscriptions.",
        demo: true,
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan." }, { status: 422 });
  }

  const plan = PLANS.find((p) => p.id === parsed.data.plan);
  const priceId = priceIdForPlan(parsed.data.plan);
  if (!plan || !priceId) {
    return NextResponse.json(
      { error: `Price ID for the ${parsed.data.plan} plan is not configured.` },
      { status: 422 },
    );
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: parsed.data.email,
      allow_promotion_codes: true,
      success_url: `${env.appUrl}/dashboard?checkout=success`,
      cancel_url: `${env.appUrl}/settings?checkout=cancelled`,
      metadata: { plan: plan.id },
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json({ error: "Could not start checkout." }, { status: 500 });
  }
}
