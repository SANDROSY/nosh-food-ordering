"use client";

import { useSyncExternalStore } from "react";

// Browser-side cart kept in localStorage. Prices here are for display only:
// the database re-prices every line when the order is placed.

export type CartItem = {
  dishId: number;
  title: string;
  priceCents: number;
  restaurantId: number;
  restaurantName: string;
  quantity: number;
};

export const MAX_LINES = 50;
export const MAX_QTY = 99;

const KEY = "cart:v1";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();
let snapshot: CartItem[] | null = null;

function sanitize(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return EMPTY;
  return value
    .filter(
      (i): i is CartItem =>
        i &&
        Number.isSafeInteger(i.dishId) &&
        Number.isSafeInteger(i.quantity) &&
        i.quantity > 0 &&
        typeof i.title === "string" &&
        Number.isSafeInteger(i.priceCents),
    )
    .slice(0, MAX_LINES)
    .map((i) => ({ ...i, quantity: Math.min(i.quantity, MAX_QTY) }));
}

function read(): CartItem[] {
  if (snapshot) return snapshot;
  try {
    snapshot = sanitize(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    snapshot = EMPTY;
  }
  return snapshot;
}

function write(next: CartItem[]) {
  snapshot = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // private mode / storage blocked: the cart still works for this tab
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      snapshot = null; // another tab changed the cart
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const cart = {
  add(item: Omit<CartItem, "quantity">, quantity = 1) {
    const items = read();
    const existing = items.find((i) => i.dishId === item.dishId);
    if (existing) {
      cart.setQuantity(item.dishId, existing.quantity + quantity);
    } else if (items.length < MAX_LINES) {
      write([...items, { ...item, quantity: Math.min(quantity, MAX_QTY) }]);
    }
  },
  setQuantity(dishId: number, quantity: number) {
    const q = Math.min(Math.max(0, Math.floor(quantity)), MAX_QTY);
    write(
      q === 0
        ? read().filter((i) => i.dishId !== dishId)
        : read().map((i) => (i.dishId === dishId ? { ...i, quantity: q } : i)),
    );
  },
  remove(dishId: number) {
    write(read().filter((i) => i.dishId !== dishId));
  },
  clear() {
    write(EMPTY);
  },
};

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const count = items.reduce((n, i) => n + i.quantity, 0);
  const totalCents = items.reduce((n, i) => n + i.priceCents * i.quantity, 0);
  return { items, count, totalCents };
}

const noop = () => () => {};
/** False during server render and hydration, true once running in the browser. */
export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
