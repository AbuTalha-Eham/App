import OpenAI from "openai";
import { env, features } from "@/lib/env";

/**
 * Lazily-constructed OpenAI client. Returns `null` when no API key is set so
 * AI routes can fall back to a deterministic heuristic generator.
 */
let cached: OpenAI | null | undefined;

export function getOpenAI(): OpenAI | null {
  if (cached !== undefined) return cached;
  cached = features.openai && env.openaiApiKey
    ? new OpenAI({ apiKey: env.openaiApiKey })
    : null;
  return cached;
}

export const OPENAI_MODEL = env.openaiModel;
