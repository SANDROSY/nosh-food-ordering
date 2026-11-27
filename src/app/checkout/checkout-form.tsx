"use client";

import Link from "next/link";
import { useActionState } from "react";
import { placeOrder } from "@/app/checkout/actions";
import { useCart, useHydrated } from "@/components/cart";
import { FormMessage, SubmitButton } from "@/components/forms";
import { formatCents } from "@/lib/money";
import { btnPrimary, card, input, label } from "@/lib/ui";

export function CheckoutForm({
  defaultAddress,
  cardEnabled,
}: {
  defaultAddress: string;
  cardEnabled: boolean;
}) {
  const { items, totalCents } = useCart();
  const hydrated = useHydrated();
  const [state, action] = useActionState(placeOrder, null);

  if (!hydrated) return <p className="text-muted">Loading your cart…</p>;
  if (items.length === 0) {
    return (
      <div className={`${card} flex flex-col items-start gap-4 p-8`}>
        <p>Your cart is empty.</p>
        <Link href="/restaurants" className={btnPrimary}>
          Browse restaurants
        </Link>
      </div>
    );
  }

  const payload = JSON.stringify(items.map((i) => ({ dish_id: i.dishId, quantity: i.quantity })));
  const radio =
    "flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 has-[:checked]:border-accent has-[:checked]:bg-accent/5 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50";

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <input type="hidden" name="items" value={payload} />
      <div className={`${card} flex flex-col gap-5 p-5`}>
        <label className={label}>
          Delivery address
          <textarea
            className={input}
            name="address"
            rows={3}
            required
            maxLength={500}
            defaultValue={defaultAddress}
            autoComplete="street-address"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="save_address" defaultChecked={!defaultAddress} />
          Save this address to my account
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Payment</legend>
          <label className={radio}>
            <input type="radio" name="payment" value="cod" defaultChecked className="mt-1" />
            <span>
              <span className="block font-medium">Cash on delivery</span>
              <span className="text-sm text-muted">Pay the driver when your food arrives.</span>
            </span>
          </label>
          <label className={radio}>
            <input
              type="radio"
              name="payment"
              value="card"
              disabled={!cardEnabled}
              className="mt-1"
            />
            <span>
              <span className="block font-medium">Card (Stripe)</span>
              <span className="text-sm text-muted">
                {cardEnabled
                  ? "Secure payment on Stripe. Test card: 4242 4242 4242 4242."
                  : "Not available right now."}
              </span>
            </span>
          </label>
        </fieldset>
      </div>

      <aside className={`${card} flex h-fit flex-col gap-4 p-5`}>
        <h2 className="font-semibold">Order summary</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {items.map((i) => (
            <li key={i.dishId} className="flex justify-between gap-3">
              <span>
                {i.quantity} × {i.title}
              </span>
              <span className="tabular-nums">{formatCents(i.priceCents * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{formatCents(totalCents)}</span>
        </div>
        <FormMessage state={state} />
        <SubmitButton pendingText="Placing order…">Place order</SubmitButton>
        <Link href="/cart" className="text-center text-sm text-muted hover:text-foreground">
          Edit cart
        </Link>
      </aside>
    </form>
  );
}
