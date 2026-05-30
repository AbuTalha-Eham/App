import type { DatabaseShape, Job, JobStatus } from "@/lib/types";
import {
  effectiveInvoiceStatus,
  estimateTotals,
  invoiceBalance,
  invoiceTotals,
  round2,
} from "@/lib/calc";
import { daysUntil, sum } from "@/lib/utils";

export interface DashboardMetrics {
  revenueThisMonth: number;
  revenueLastMonth: number;
  revenueChangePct: number;
  outstanding: number;
  pipelineValue: number;
  conversionRate: number;
  acceptedCount: number;
  sentEstimateCount: number;
  activeCustomers: number;
  leads: number;
  jobsByStatus: Record<JobStatus, number>;
  monthlySeries: { label: string; value: number }[];
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function computeMetrics(db: DatabaseShape): DashboardMetrics {
  const now = new Date();
  const thisMonthStart = startOfMonth(now).getTime();
  const lastMonthStart = startOfMonth(
    new Date(now.getFullYear(), now.getMonth() - 1, 1),
  ).getTime();

  let revenueThisMonth = 0;
  let revenueLastMonth = 0;
  for (const inv of db.invoices) {
    for (const p of inv.payments) {
      const t = new Date(p.date).getTime();
      if (t >= thisMonthStart) revenueThisMonth += p.amount;
      else if (t >= lastMonthStart && t < thisMonthStart) revenueLastMonth += p.amount;
    }
  }

  const outstanding = round2(sum(db.invoices.map(invoiceBalance)));

  const sentEstimates = db.estimates.filter((e) =>
    ["sent", "accepted", "declined", "expired"].includes(e.status),
  );
  const accepted = db.estimates.filter((e) => e.status === "accepted");
  const pipelineValue = round2(
    sum(
      db.estimates
        .filter((e) => e.status === "sent" || e.status === "draft")
        .map((e) => estimateTotals(e).total),
    ),
  );

  const conversionRate = sentEstimates.length
    ? Math.round((accepted.length / sentEstimates.length) * 100)
    : 0;

  const jobsByStatus: Record<JobStatus, number> = {
    scheduled: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0,
    on_hold: 0,
  };
  for (const job of db.jobs) jobsByStatus[job.status] += 1;

  // Build a 6-month revenue series from payments.
  const monthlySeries: { label: string; value: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = d.getTime();
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1).getTime();
    const value = round2(
      sum(
        db.invoices.flatMap((inv) =>
          inv.payments
            .filter((p) => {
              const t = new Date(p.date).getTime();
              return t >= start && t < end;
            })
            .map((p) => p.amount),
        ),
      ),
    );
    monthlySeries.push({
      label: d.toLocaleDateString("en-US", { month: "short" }),
      value,
    });
  }

  const revenueChangePct = revenueLastMonth
    ? Math.round(((revenueThisMonth - revenueLastMonth) / revenueLastMonth) * 100)
    : revenueThisMonth > 0
      ? 100
      : 0;

  return {
    revenueThisMonth: round2(revenueThisMonth),
    revenueLastMonth: round2(revenueLastMonth),
    revenueChangePct,
    outstanding,
    pipelineValue,
    conversionRate,
    acceptedCount: accepted.length,
    sentEstimateCount: sentEstimates.length,
    activeCustomers: db.customers.filter((c) => c.status === "active").length,
    leads: db.customers.filter((c) => c.status === "lead").length,
    jobsByStatus,
    monthlySeries,
  };
}

/** Jobs starting within the next `days` days, sorted by start time. */
export function upcomingJobs(db: DatabaseShape, days = 7): Job[] {
  return db.jobs
    .filter((j) => {
      const d = daysUntil(j.start);
      return d >= 0 && d <= days && j.status !== "cancelled";
    })
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
}

/** Leads/customers not contacted within `days` days. */
export function staleContacts(db: DatabaseShape, days = 7) {
  return db.customers
    .filter((c) => c.status !== "inactive")
    .filter((c) => {
      if (!c.lastContactedAt) return true;
      return daysUntil(c.lastContactedAt) <= -days;
    })
    .sort((a, b) => {
      const at = a.lastContactedAt ? new Date(a.lastContactedAt).getTime() : 0;
      const bt = b.lastContactedAt ? new Date(b.lastContactedAt).getTime() : 0;
      return at - bt;
    });
}

/**
 * Compact, privacy-conscious snapshot of the business used as grounding
 * context for the AI Business Assistant. Kept small so it fits comfortably in
 * a prompt and never ships unbounded data.
 */
export function buildAssistantContext(db: DatabaseShape) {
  const metrics = computeMetrics(db);
  const customerName = (id: string) =>
    db.customers.find((c) => c.id === id)?.name ?? "Unknown";

  return {
    business: db.settings.businessName,
    today: new Date().toISOString().slice(0, 10),
    metrics: {
      revenueThisMonth: metrics.revenueThisMonth,
      revenueLastMonth: metrics.revenueLastMonth,
      outstandingBalance: metrics.outstanding,
      openPipeline: metrics.pipelineValue,
      estimateConversionRatePct: metrics.conversionRate,
      activeCustomers: metrics.activeCustomers,
      leads: metrics.leads,
    },
    unpaidInvoices: db.invoices
      .filter((i) => invoiceBalance(i) > 0 && i.status !== "draft" && i.status !== "void")
      .map((i) => ({
        number: i.number,
        customer: customerName(i.customerId),
        balance: invoiceBalance(i),
        total: invoiceTotals(i).total,
        status: effectiveInvoiceStatus(i),
        dueDate: i.dueDate.slice(0, 10),
      })),
    openEstimates: db.estimates
      .filter((e) => e.status === "sent" || e.status === "draft")
      .map((e) => ({
        number: e.number,
        customer: customerName(e.customerId),
        title: e.title,
        total: estimateTotals(e).total,
        status: e.status,
      })),
    upcomingJobs: upcomingJobs(db, 14).map((j) => ({
      title: j.title,
      customer: customerName(j.customerId),
      start: j.start.slice(0, 16).replace("T", " "),
      status: j.status,
    })),
    staleLeads: staleContacts(db, 7).map((c) => ({
      name: c.name,
      status: c.status,
      lastContactedDaysAgo: c.lastContactedAt
        ? Math.abs(daysUntil(c.lastContactedAt))
        : null,
    })),
  };
}

export type AssistantContext = ReturnType<typeof buildAssistantContext>;
