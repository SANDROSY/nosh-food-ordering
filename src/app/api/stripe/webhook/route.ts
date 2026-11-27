import type Stripe from "stripe";
import { getStripe, refundCheckoutSession } from "@/lib/payments";
import { paymentsEnabled } from "@/lib/server-env";
import { createAdminClient } from "@/lib/supabase/admin";

// Stripe calls this after a Checkout payment. The signature check proves the
// request came from Stripe; the amount is re-checked against the order in SQL.
export async function POST(request: Request) {
  if (!paymentsEnabled()) return new Response("Payments are not configured", { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      await request.text(),
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object;
    const orderId = Number(session.metadata?.order_id);
    if (session.payment_status !== "paid" || !Number.isSafeInteger(orderId)) {
      return Response.json({ received: true });
    }

    const admin = createAdminClient();
    const { data: outcome, error } = await admin.rpc("mark_order_paid", {
      p_order_id: orderId,
      p_session_id: session.id,
      p_amount_cents: session.amount_total ?? -1,
    });
    if (error) {
      if (error.code === "P0002") return Response.json({ received: true }); // unknown order
      console.error("mark_order_paid failed", error);
      return new Response("Database error", { status: 500 }); // Stripe retries
    }

    if (outcome === "duplicate" || outcome === "amount_mismatch" || outcome === "refund_needed") {
      await refundCheckoutSession(session.id);
      if (outcome === "refund_needed") {
        await admin.rpc("mark_order_refunded", {
          p_order_id: orderId,
          p_note: "Refunded: the order was cancelled before payment completed",
        });
      }
    }
  }

  return Response.json({ received: true });
}
