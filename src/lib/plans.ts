/**
 * Subscription plan definitions. This module is client-safe (no server-only
 * SDK imports) so it can be used in UI. Stripe price IDs live in server env and
 * are resolved in the checkout route — never shipped to the browser.
 */
export type PlanId = "starter" | "pro" | "scale";

export interface PlanDef {
  id: PlanId;
  name: string;
  priceMonthly: number;
  description: string;
  features: string[];
  highlighted?: boolean;
}

export const PLANS: PlanDef[] = [
  {
    id: "starter",
    name: "Starter",
    priceMonthly: 29,
    description: "For solo operators getting organized.",
    features: [
      "Up to 100 customers",
      "Unlimited estimates & invoices",
      "AI estimate generator",
      "Email follow-ups",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    priceMonthly: 79,
    description: "For growing crews that live in the field.",
    features: [
      "Unlimited customers",
      "Job scheduling & crew assignment",
      "AI Business Assistant",
      "Automated follow-up campaigns",
      "Project gallery & customer portal",
    ],
    highlighted: true,
  },
  {
    id: "scale",
    name: "Scale",
    priceMonthly: 199,
    description: "For multi-crew operations and franchises.",
    features: [
      "Everything in Pro",
      "Multiple locations",
      "Advanced analytics",
      "Priority support & onboarding",
    ],
  },
];
