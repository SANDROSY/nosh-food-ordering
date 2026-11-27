import "server-only";
import { headers } from "next/headers";

/** Absolute site origin for email and Stripe redirect URLs. Set SITE_URL in production. */
export async function getOrigin(): Promise<string> {
  const fixed = process.env.SITE_URL;
  if (fixed) return fixed.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const local = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const proto = h.get("x-forwarded-proto") ?? (local ? "http" : "https");
  return `${proto}://${host}`;
}
