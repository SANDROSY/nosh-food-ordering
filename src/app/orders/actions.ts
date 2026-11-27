"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { friendlyError, type FormState } from "@/lib/errors";
import { refundOrderIfPaid, startCardCheckout } from "@/lib/payments";
import { createClient } from "@/lib/supabase/server";

export async function cancelOrder(orderId: number, _prev: FormState): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/orders/${orderId}`);

  const supabase = await createClient();
  // The SQL function checks ownership and that the order is still pending.
  const { error } = await supabase.rpc("cancel_order", { p_order_id: orderId });
  if (error) return { error: friendlyError(error) };

  try {
    await refundOrderIfPaid(orderId, "Refunded: cancelled by customer");
  } catch (e) {
    console.error("refund failed", e);
    revalidatePath(`/orders/${orderId}`);
    return {
      error: "Order cancelled, but the refund could not be started. We'll refund you manually.",
    };
  }
  revalidatePath(`/orders/${orderId}`);
  return { ok: "Order cancelled." };
}

export async function payNow(orderId: number, _prev: FormState): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/orders/${orderId}`);
  let url: string;
  try {
    url = await startCardCheckout(orderId, user.email);
  } catch (e) {
    console.error("Stripe checkout failed", e);
    return { error: "Card payment could not be started. Please try again." };
  }
  redirect(url);
}
