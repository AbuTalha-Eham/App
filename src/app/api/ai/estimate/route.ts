import { NextResponse } from "next/server";
import { estimateRequestSchema, generateEstimateDraft } from "@/lib/ai/estimate";

export const runtime = "nodejs";
// AI generation can take a few seconds; allow up to 30s on platforms that honor it.
export const maxDuration = 30;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = estimateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 422 },
    );
  }

  try {
    const result = await generateEstimateDraft(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Estimate generation error:", err);
    return NextResponse.json(
      { error: "Failed to generate the estimate. Please try again." },
      { status: 500 },
    );
  }
}
