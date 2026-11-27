import "server-only";

// Server-only secrets. Never import this file from a Client Component.

export function getSecretKey(): string | null {
  return process.env.SUPABASE_SECRET_KEY || null;
}

/** Card payments need Stripe keys plus the Supabase secret key (the webhook writes as the service role). */
export function paymentsEnabled(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && getSecretKey(),
  );
}
