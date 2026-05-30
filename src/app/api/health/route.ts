import { NextResponse } from "next/server";
import { features } from "@/lib/env";

export const runtime = "nodejs";

/** Lightweight health + capability probe. */
export function GET() {
  return NextResponse.json({
    status: "ok",
    time: new Date().toISOString(),
    integrations: {
      supabase: features.supabase,
      openai: features.openai,
      stripe: features.stripe,
    },
  });
}
