import type { DatabaseShape, FollowUp, FollowUpType } from "@/lib/types";
import { daysUntil, uid } from "@/lib/utils";
import { estimateTotals } from "@/lib/calc";

export const FOLLOWUP_LABELS: Record<FollowUpType, string> = {
  estimate_reminder: "Estimate reminder",
  review_request: "Review request",
  re_engagement: "Re-engagement",
  check_in: "Check-in",
};

export const FOLLOWUP_DESCRIPTIONS: Record<FollowUpType, string> = {
  estimate_reminder: "Nudge customers who haven't responded to a sent estimate.",
  review_request: "Ask happy customers for a review after a completed job.",
  re_engagement: "Win back customers you haven't worked with in a while.",
  check_in: "A friendly touch-point to keep the relationship warm.",
};

/**
 * Scans the database and proposes follow-ups that don't already exist.
 * This is the deterministic automation engine powering the AI Follow-Up System
 * (works with zero configuration; OpenAI can refine copy when configured).
 */
export function suggestFollowUps(db: DatabaseShape): FollowUp[] {
  const out: FollowUp[] = [];
  const now = new Date();
  const businessName = db.settings.businessName;

  const existsFor = (type: FollowUpType, relatedId: string | null, customerId: string) =>
    db.followUps.some(
      (f) =>
        f.type === type &&
        f.customerId === customerId &&
        (relatedId ? f.relatedId === relatedId : true) &&
        (f.status === "scheduled" || f.status === "sent"),
    );

  const customerName = (id: string) => db.customers.find((c) => c.id === id)?.name ?? "there";
  const firstName = (id: string) => customerName(id).split(" ")[0];

  // 1) Estimate reminders: sent 3+ days ago, still awaiting a decision.
  for (const est of db.estimates) {
    if (est.status !== "sent" || !est.sentAt) continue;
    if (daysUntil(est.sentAt) > -3) continue; // sent within last 3 days -> skip
    if (existsFor("estimate_reminder", est.id, est.customerId)) continue;
    out.push({
      id: uid("fu"),
      customerId: est.customerId,
      type: "estimate_reminder",
      status: "scheduled",
      channel: "email",
      subject: `Following up on your estimate (${est.number})`,
      message: `Hi ${firstName(est.customerId)}, just checking in on the ${
        est.title || "estimate"
      } we sent for ${formatMoney(estimateTotals(est).total)}. Happy to answer questions or adjust the scope — would you like to pick a start date?`,
      dueDate: now.toISOString(),
      relatedId: est.id,
      createdAt: now.toISOString(),
      sentAt: null,
    });
  }

  // 2) Review requests: jobs completed in the last 21 days.
  for (const job of db.jobs) {
    if (job.status !== "completed") continue;
    if (daysUntil(job.end) < -21) continue; // too old
    if (existsFor("review_request", job.id, job.customerId)) continue;
    out.push({
      id: uid("fu"),
      customerId: job.customerId,
      type: "review_request",
      status: "scheduled",
      channel: "email",
      subject: "How did we do?",
      message: `Hi ${firstName(job.customerId)}, thank you for choosing ${businessName} for "${
        job.title
      }". If you have a moment, a quick review would mean a lot to our small business!`,
      dueDate: now.toISOString(),
      relatedId: job.id,
      createdAt: now.toISOString(),
      sentAt: null,
    });
  }

  // 3) Re-engagement: active/inactive customers not contacted in 60+ days.
  for (const c of db.customers) {
    if (c.status === "lead") continue;
    const stale = !c.lastContactedAt || daysUntil(c.lastContactedAt) <= -60;
    if (!stale) continue;
    if (existsFor("re_engagement", null, c.id)) continue;
    out.push({
      id: uid("fu"),
      customerId: c.id,
      type: "re_engagement",
      status: "scheduled",
      channel: "email",
      subject: "It's been a while — can we help?",
      message: `Hi ${firstName(c.id)}, it's been a few months since we last worked together. We'd love to help with any upcoming projects — want us to stop by for a free assessment?`,
      dueDate: now.toISOString(),
      relatedId: null,
      createdAt: now.toISOString(),
      sentAt: null,
    });
  }

  return out;
}

function formatMoney(n: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}
