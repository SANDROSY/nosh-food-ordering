import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { requirePublicEnv } from "@/lib/env";
import { getSecretKey } from "@/lib/server-env";

/**
 * Service-role client. Bypasses RLS, so use it ONLY in trusted server code
 * (the Stripe webhook and refunds), never with user-controlled queries.
 */
export function createAdminClient() {
  const env = requirePublicEnv();
  const key = getSecretKey();
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
