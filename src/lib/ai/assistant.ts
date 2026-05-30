import { getOpenAI, OPENAI_MODEL } from "@/lib/openai";
import type { AssistantContext } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils";

export interface AssistantReply {
  answer: string;
  source: "openai" | "heuristic";
}

const SYSTEM_PROMPT = `You are OpsPilot, an AI operations assistant embedded in software for a small home-service business (painting, tree care, landscaping, roofing, cleaning, contracting).
You are given a JSON snapshot of the business's current data. Answer the user's question using ONLY that data.
- Be concise and practical. Use short paragraphs or compact markdown lists.
- Format money as US dollars.
- If the data needed to answer is not present, say so briefly and suggest what to add.
- When asked to "create" or "draft" something, provide a clear, ready-to-use draft (you cannot perform write actions, so explain the suggested next step).
- Never invent customers, numbers, or invoices that are not in the snapshot.`;

/** Answer an assistant question, using OpenAI when available. */
export async function answerAssistant(
  question: string,
  context: AssistantContext,
): Promise<AssistantReply> {
  const openai = getOpenAI();
  if (openai) {
    try {
      const completion = await openai.chat.completions.create({
        model: OPENAI_MODEL,
        temperature: 0.3,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Business data snapshot (JSON):\n${JSON.stringify(
              context,
            )}\n\nQuestion: ${question}`,
          },
        ],
      });
      const answer = completion.choices[0]?.message?.content?.trim();
      if (answer) return { answer, source: "openai" };
    } catch (err) {
      console.error("OpenAI assistant failed, using heuristic:", err);
    }
  }
  return { answer: heuristicAnswer(question, context), source: "heuristic" };
}

/**
 * Deterministic intent-matching assistant for when OpenAI is not configured.
 * Handles the documented example prompts and a few common variants.
 */
export function heuristicAnswer(question: string, ctx: AssistantContext): string {
  const q = question.toLowerCase();

  const has = (...terms: string[]) => terms.some((t) => q.includes(t));

  // Unpaid / outstanding invoices
  if (has("unpaid", "outstanding", "owe", "balance", "overdue") && has("invoice", "invoices", "balance", "owe", "overdue")) {
    if (ctx.unpaidInvoices.length === 0) {
      return "🎉 You have no unpaid invoices right now. Everything billed has been collected.";
    }
    const lines = ctx.unpaidInvoices
      .map(
        (i) =>
          `- **${i.number}** — ${i.customer} · ${formatCurrency(i.balance)} outstanding (due ${i.dueDate}, ${i.status})`,
      )
      .join("\n");
    return `You have **${ctx.unpaidInvoices.length}** invoice(s) with an outstanding balance of **${formatCurrency(
      ctx.metrics.outstandingBalance,
    )}**:\n\n${lines}`;
  }

  // Leads not contacted recently
  if (has("not contacted", "haven't contacted", "uncontacted", "stale", "follow up with") || (has("lead", "leads") && has("7 days", "week", "contacted"))) {
    if (ctx.staleLeads.length === 0) {
      return "Nice — every active lead and customer has been contacted within the last 7 days.";
    }
    const lines = ctx.staleLeads
      .map(
        (c) =>
          `- **${c.name}** (${c.status}) — ${
            c.lastContactedDaysAgo == null
              ? "never contacted"
              : `${c.lastContactedDaysAgo} days ago`
          }`,
      )
      .join("\n");
    return `These contacts are overdue for a touch-point (7+ days):\n\n${lines}\n\nWant me to draft re-engagement emails? Head to **Follow-Ups**.`;
  }

  // Revenue summary
  if (has("revenue", "made", "earn", "income", "sales") || has("summarize") && has("month")) {
    return [
      `**Revenue summary for ${ctx.business}:**`,
      `- This month: **${formatCurrency(ctx.metrics.revenueThisMonth)}**`,
      `- Last month: ${formatCurrency(ctx.metrics.revenueLastMonth)}`,
      `- Outstanding (unbilled/unpaid): ${formatCurrency(ctx.metrics.outstandingBalance)}`,
      `- Open estimate pipeline: ${formatCurrency(ctx.metrics.openPipeline)}`,
      `- Estimate conversion rate: ${ctx.metrics.estimateConversionRatePct}%`,
    ].join("\n");
  }

  // Create an estimate
  if (has("create", "draft", "make", "generate", "new") && has("estimate", "quote", "bid")) {
    return [
      "I can help you draft an estimate. Open the **Estimates → New Estimate** page, pick the customer and service type, and describe the job — the AI estimate generator will produce a scope of work and priced line items you can edit.",
      "",
      "For example: _\"Remove one large dead oak leaning toward the house, grind the stump, and haul away debris.\"_",
    ].join("\n");
  }

  // Upcoming jobs / schedule
  if (has("upcoming", "schedule", "scheduled", "this week", "calendar", "jobs")) {
    if (ctx.upcomingJobs.length === 0) {
      return "Nothing is scheduled in the next two weeks. Add jobs from the **Schedule** page.";
    }
    const lines = ctx.upcomingJobs
      .map((j) => `- **${j.start}** — ${j.title} (${j.customer}) · ${j.status.replace("_", " ")}`)
      .join("\n");
    return `Here's what's coming up:\n\n${lines}`;
  }

  // Open estimates / pipeline
  if (has("pipeline", "open estimate", "pending estimate") || (has("estimate", "estimates") && has("open", "pending", "out"))) {
    if (ctx.openEstimates.length === 0) {
      return "You have no open estimates right now.";
    }
    const lines = ctx.openEstimates
      .map((e) => `- **${e.number}** — ${e.customer}: ${e.title} · ${formatCurrency(e.total)} (${e.status})`)
      .join("\n");
    return `Open estimates totaling **${formatCurrency(ctx.metrics.openPipeline)}**:\n\n${lines}`;
  }

  // Fallback
  return [
    "I can help you run your business. Try asking things like:",
    "- _Show me unpaid invoices_",
    "- _Which leads haven't been contacted in 7 days?_",
    "- _Summarize this month's revenue_",
    "- _What's on the schedule this week?_",
    "- _Create an estimate for a tree removal job_",
    "",
    `_Tip: connect an OpenAI key to unlock free-form questions. Right now I'm answering ${ctx.business}'s data with built-in skills._`,
  ].join("\n");
}
