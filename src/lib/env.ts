/**
 * Centralized environment access + capability detection.
 *
 * Every integration degrades gracefully: when its env vars are missing the app
 * runs in "demo mode" for that subsystem. This lets the project build and run
 * with zero configuration while remaining production-ready when keys are added.
 */

function read(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

export const env = {
  appUrl: read("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000",

  supabaseUrl: read("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: read("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: read("SUPABASE_SERVICE_ROLE_KEY"),

  openaiApiKey: read("OPENAI_API_KEY"),
  openaiModel: read("OPENAI_MODEL") ?? "gpt-4o-mini",

  stripeSecretKey: read("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: read("STRIPE_WEBHOOK_SECRET"),
  stripePublishableKey: read("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"),
  stripePrices: {
    starter: read("STRIPE_PRICE_STARTER"),
    pro: read("STRIPE_PRICE_PRO"),
    scale: read("STRIPE_PRICE_SCALE"),
  },
} as const;

/** Capability flags derived from the environment. */
export const features = {
  /** Supabase auth + database available (browser-safe vars present). */
  supabase: Boolean(env.supabaseUrl && env.supabaseAnonKey),
  /** Server can talk to OpenAI. */
  openai: Boolean(env.openaiApiKey),
  /** Stripe subscriptions enabled. */
  stripe: Boolean(env.stripeSecretKey && env.stripePublishableKey),
} as const;

/**
 * Browser-safe subset of capability flags. Anything referenced here must be a
 * NEXT_PUBLIC_* variable so the value is identical on server and client.
 */
export const publicFeatures = {
  supabase: Boolean(
    read("NEXT_PUBLIC_SUPABASE_URL") && read("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  ),
  stripe: Boolean(read("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY")),
} as const;
