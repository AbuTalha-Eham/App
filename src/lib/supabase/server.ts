import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { env, features } from "@/lib/env";

/**
 * Server Supabase client bound to the request cookies. Use in Server
 * Components, Route Handlers, and Server Actions. Returns `null` when Supabase
 * is not configured (demo mode).
 */
export async function createClient() {
  if (!features.supabase || !env.supabaseUrl || !env.supabaseAnonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // `setAll` was called from a Server Component where mutating cookies
          // is not allowed. The middleware refreshes the session instead, so
          // this can be safely ignored.
        }
      },
    },
  });
}

/**
 * Privileged client using the service role key. SERVER ONLY. Bypasses RLS — use
 * only for trusted background work (e.g. Stripe webhooks). Returns `null` when
 * the service role key is not configured.
 */
export function createAdminClient() {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    return null;
  }
  return createServerClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    cookies: {
      getAll() {
        return [];
      },
      setAll() {
        /* no-op: admin client is stateless */
      },
    },
  });
}
