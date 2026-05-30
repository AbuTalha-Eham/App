import Stripe from "stripe";
import { env, features } from "@/lib/env";
import type { PlanId } from "@/lib/plans";

/**
 * Lazily-constructed Stripe client. Returns `null` when Stripe is not
 * configured so billing UIs can show a demo state.
 *
 * SERVER ONLY — do not import this module from client components (it pulls in
 * the Node Stripe SDK). Use `@/lib/plans` for client-safe plan data.
 */
let cached: Stripe | null | undefined;

export function getStripe(): Stripe | null {
  if (cached !== undefined) return cached;
  cached =
    features.stripe && env.stripeSecretKey
      ? new Stripe(env.stripeSecretKey, {
          // Cast guards against minor SDK version drift in the pinned literal.
          apiVersion: "2024-12-18.acacia" as Stripe.StripeConfig["apiVersion"],
        })
      : null;
  return cached;
}

/** Resolve the configured Stripe price ID for a plan (server-side env). */
export function priceIdForPlan(plan: PlanId): string | undefined {
  return env.stripePrices[plan];
}
