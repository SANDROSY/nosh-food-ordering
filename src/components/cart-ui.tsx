"use client";

import Link from "next/link";
import { useEffect } from "react";
import { cart, MAX_QTY, useCart, useHydrated, type CartItem } from "@/components/cart";
import { formatCents } from "@/lib/money";
import { btnPrimary, btnSecondary, card } from "@/lib/ui";

export function CartLink() {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      className="relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[15px] font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
      aria-label={`Cart, ${count} items`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden
      >
        <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6" />
        <circle cx="9" cy="20" r="1.3" />
        <circle cx="17" cy="20" r="1.3" />
      </svg>
      <span className="hidden sm:inline">Cart</span>
      {count > 0 && (
        <span
          key={count}
          className="min-w-5 animate-pop-in rounded-full bg-accent px-1.5 text-center text-xs leading-5 text-accent-fg"
        >
          {count}
        </span>
      )}
    </Link>
  );
}

function Stepper({ dishId, quantity }: { dishId: number; quantity: number }) {
  const step =
    "size-8 rounded-md border border-line text-base leading-none hover:bg-subtle disabled:opacity-40";
  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        className={step}
        onClick={() => cart.setQuantity(dishId, quantity - 1)}
        aria-label="Remove one"
      >
        −
      </button>
      <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={step}
        disabled={quantity >= MAX_QTY}
        onClick={() => cart.setQuantity(dishId, quantity + 1)}
        aria-label="Add one"
      >
        +
      </button>
    </div>
  );
}

export function AddToCart({
  item,
  disabled,
}: {
  item: Omit<CartItem, "quantity">;
  disabled?: boolean;
}) {
  const { items } = useCart();
  const hydrated = useHydrated();
  const inCart = items.find((i) => i.dishId === item.dishId);

  if (disabled) {
    return <span className="text-sm text-muted">Sold out</span>;
  }
  if (hydrated && inCart) {
    return <Stepper dishId={item.dishId} quantity={inCart.quantity} />;
  }
  return (
    <button
      type="button"
      className={btnPrimary}
      onClick={() => cart.add(item)}
      disabled={!hydrated}
    >
      Add
    </button>
  );
}

export function CartView() {
  const { items, totalCents } = useCart();
  const hydrated = useHydrated();

  if (!hydrated) return <p className="text-muted">Loading your cart…</p>;
  if (items.length === 0) {
    return (
      <div className={`${card} flex flex-col items-start gap-4 p-8`}>
        <p className="text-lg">Your cart is empty.</p>
        <Link href="/restaurants" className={btnPrimary}>
          Browse restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <ul className={`${card} divide-y divide-line`}>
        {items.map((i) => (
          <li key={i.dishId} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-medium">{i.title}</p>
              <p className="text-sm text-muted">
                {i.restaurantName} · {formatCents(i.priceCents)} each
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Stepper dishId={i.dishId} quantity={i.quantity} />
              <span className="w-20 text-right font-medium tabular-nums">
                {formatCents(i.priceCents * i.quantity)}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <aside className={`${card} flex h-fit flex-col gap-4 p-5`}>
        <div className="flex justify-between text-lg font-semibold">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatCents(totalCents)}</span>
        </div>
        <p className="text-sm text-muted">
          Delivery is free. Final prices are confirmed at checkout.
        </p>
        <Link href="/checkout" className={btnPrimary}>
          Go to checkout
        </Link>
        <button type="button" className={btnSecondary} onClick={() => cart.clear()}>
          Empty cart
        </button>
      </aside>
    </div>
  );
}

/** Empties the cart once an order has been placed. */
export function ClearCart() {
  useEffect(() => cart.clear(), []);
  return null;
}
