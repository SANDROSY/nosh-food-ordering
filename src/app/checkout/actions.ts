"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { friendlyError, type FormState } from "@/lib/errors";
import { startCardCheckout } from "@/lib/payments";
import { paymentsEnabled } from "@/lib/server-env";
import { createClient } from "@/lib/supabase/server";

const itemsSchema = z
  .array(
    z.object({
      dish_id: z.number().int().positive(),
      quantity: z.number().int().min(1).max(99),
    }),
  )
  .min(1, "Your cart is empty.")
  .max(50, "Your cart has too many lines.");

const checkoutSchema = z.object({
  address: z
    .string()
    .trim()
    .min(1, "Enter a delivery address.")
    .max(500, "The address is too long."),
  payment: z.enum(["cod", "card"]),
});

export async function placeOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");

  let rawItems: unknown;
  try {
    rawItems = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "Your cart could not be read. Please refresh the page." };
  }
  const items = itemsSchema.safeParse(rawItems);
  if (!items.success) return { error: items.error.issues[0].message };

  const form = checkoutSchema.safeParse({
    address: formData.get("address"),
    payment: formData.get("payment"),
  });
  if (!form.success) return { error: form.error.issues[0].message };
  const { address, payment } = form.data;
  if (payment === "card" && !paymentsEnabled()) {
    return { error: "Card payments are not available right now. Choose cash on delivery." };
  }

  const supabase = await createClient();
  const { data: orderId, error } = await supabase.rpc("place_order", {
    p_items: items.data,
    p_delivery_address: address,
    p_payment_method: payment,
  });
  if (error || orderId == null) return { error: friendlyError(error) };

  if (formData.get("save_address") === "on") {
    await supabase.from("profiles").update({ address }).eq("id", user.id);
  }

  if (payment === "card") {
    let url: string | null = null;
    try {
      url = await startCardCheckout(orderId, user.email);
    } catch (e) {
      console.error("Stripe checkout failed", e);
    }
    // The order exists either way; if Stripe failed the order page offers "Pay now".
    redirect(url ?? `/orders/${orderId}?placed=1&payment=failed`);
  }

  redirect(`/orders/${orderId}?placed=1`);
}
