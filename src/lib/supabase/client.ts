"use client";

import { createBrowserClient } from "@supabase/ssr";
import { env, publicFeatures } from "@/lib/env";

/**
 * Browser Supabase client. Returns `null` when Supabase is not configured so
 * the UI can fall back to demo mode instead of crashing.
 */
export function createClient() {
  if (!publicFeatures.supabase || !env.supabaseUrl || !env.supabaseAnonKey) {
    return null;
  }
  return createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
}
