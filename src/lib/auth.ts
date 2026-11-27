import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Enums } from "@/lib/database.types";
import { getPublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | null;
  fullName: string | null;
  phone: string | null;
  address: string | null;
  role: Enums<"user_role">;
  active: boolean;
  isAdmin: boolean;
};

/** The signed-in user's profile, or null. Memoised per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  await cookies(); // always a request-time read, even before Supabase is configured
  if (!getPublicEnv()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims(); // verifies the JWT
  const uid = data?.claims?.sub;
  if (!uid) return null;

  const { data: p } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, address, role, status")
    .eq("id", uid)
    .maybeSingle();
  if (!p) return null;

  return {
    id: p.id,
    email: p.email,
    fullName: p.full_name,
    phone: p.phone,
    address: p.address,
    role: p.role,
    active: p.status,
    isAdmin: p.role === "admin" && p.status,
  };
});

export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Admin pages 404 for everyone else, so the admin area isn't advertised. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!user.isAdmin) notFound();
  return user;
}

/** Only allow same-site relative redirects (blocks //evil.com and https://...). */
export function safeNext(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value.includes("\\") ? fallback : value;
}
