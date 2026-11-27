import "server-only";
import Stripe from "stripe";
import { site } from "@/config/site";
import { getOrigin } from "@/lib/origin";
import { paymentsEnabled } from "@/lib/server-env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

let stripe: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  stripe ??= new Stripe(key);
  return stripe;
}

/**
 * Creates a Stripe Checkout session for the signed-in user's own unpaid card
 * order and returns its URL. Line items come from order_items, which the
 * database priced, so the browser never decides what is charged.
 */
export async function startCardCheckout(orderId: number, email: string | null): Promise<string> {
  if (!paymentsEnabled()) throw new Error("Card payments are not configured");

  const supabase = await createClient(); // RLS: only the owner (or an admin) can read it
  const { data: order, error } = await supabase
    .from("orders")
    .select(
      "id, status, payment_method, payment_status, order_items(title_snapshot, unit_price_cents, quantity)",
    )
    .eq("id", orderId)
    .single();
  if (error || !order) throw new Error("Order not found");
  if (
    order.payment_method !== "card" ||
    order.payment_status !== "unpaid" ||
    order.status !== "pending"
  ) {
    throw new Error("This order cannot be paid by card");
  }

  const origin = await getOrigin();
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    client_reference_id: String(order.id),
    customer_email: email ?? undefined,
    metadata: { order_id: String(order.id) },
    payment_intent_data: { metadata: { order_id: String(order.id) } },
    line_items: order.order_items.map((item) => ({
      quantity: item.quantity,
      price_data: {
        currency: site.currency.toLowerCase(),
        unit_amount: item.unit_price_cents,
        product_data: { name: item.title_snapshot },
      },
    })),
    success_url: `${origin}/orders/${order.id}?placed=1&paid=1`,
    cancel_url: `${origin}/orders/${order.id}?placed=1&payment=cancelled`,
  });
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return session.url;
}

/** Refunds the payment behind a Checkout session. Safe to call twice. */
export async function refundCheckoutSession(sessionId: string): Promise<void> {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  const intent =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;
  if (!intent) return;
  await getStripe().refunds.create(
    { payment_intent: intent },
    { idempotencyKey: `refund-${sessionId}` },
  );
}

/** If the order was paid by card, refund it and record the refund. */
export async function refundOrderIfPaid(orderId: number, note: string): Promise<void> {
  if (!paymentsEnabled()) return;
  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("payment_status, stripe_session_id")
    .eq("id", orderId)
    .single();
  if (!order || order.payment_status !== "paid" || !order.stripe_session_id) return;

  await refundCheckoutSession(order.stripe_session_id);
  const { error } = await admin.rpc("mark_order_refunded", { p_order_id: orderId, p_note: note });
  if (error) throw new Error(error.message);
}
