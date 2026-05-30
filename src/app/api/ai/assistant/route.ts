import { NextResponse } from "next/server";
import { z } from "zod";
import { answerAssistant } from "@/lib/ai/assistant";
import type { AssistantContext } from "@/lib/analytics";

export const runtime = "nodejs";
export const maxDuration = 30;

// Permissive schema with safe defaults so a partial/old client payload can't
// crash the heuristic answerer.
const contextSchema = z
  .object({
    business: z.string().default("your business"),
    today: z.string().default(new Date().toISOString().slice(0, 10)),
    metrics: z
      .object({
        revenueThisMonth: z.number().default(0),
        revenueLastMonth: z.number().default(0),
        outstandingBalance: z.number().default(0),
        openPipeline: z.number().default(0),
        estimateConversionRatePct: z.number().default(0),
        activeCustomers: z.number().default(0),
        leads: z.number().default(0),
      })
      .partial()
      .transform((m) => ({
        revenueThisMonth: m.revenueThisMonth ?? 0,
        revenueLastMonth: m.revenueLastMonth ?? 0,
        outstandingBalance: m.outstandingBalance ?? 0,
        openPipeline: m.openPipeline ?? 0,
        estimateConversionRatePct: m.estimateConversionRatePct ?? 0,
        activeCustomers: m.activeCustomers ?? 0,
        leads: m.leads ?? 0,
      })),
    unpaidInvoices: z.array(z.any()).default([]),
    openEstimates: z.array(z.any()).default([]),
    upcomingJobs: z.array(z.any()).default([]),
    staleLeads: z.array(z.any()).default([]),
  })
  .passthrough();

const bodySchema = z.object({
  question: z.string().min(1, "Ask a question.").max(1000),
  context: contextSchema,
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 422 },
    );
  }

  try {
    const reply = await answerAssistant(
      parsed.data.question,
      parsed.data.context as AssistantContext,
    );
    return NextResponse.json(reply);
  } catch (err) {
    console.error("Assistant error:", err);
    return NextResponse.json(
      { error: "The assistant couldn't respond. Please try again." },
      { status: 500 },
    );
  }
}
