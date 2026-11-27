"use client";

import { useState, type ReactNode } from "react";

export type FilterItem = { id: number; categoryId: number; card: ReactNode };

/**
 * Cuisine tabs that filter restaurant cards in place. Cards are rendered on
 * the server and passed in; switching tabs replays a staggered pop-in animation.
 */
export function RestaurantFilter({
  categories,
  items,
  initial = null,
}: {
  categories: { id: number; name: string }[];
  items: FilterItem[];
  initial?: number | null;
}) {
  const [active, setActive] = useState<number | null>(initial);
  const shown = active ? items.filter((i) => i.categoryId === active) : items;
  const tabs = [{ id: null as number | null, name: "All" }, ...categories];

  return (
    <div className="flex flex-col gap-8">
      <div
        role="tablist"
        aria-label="Filter by cuisine"
        className="flex flex-wrap justify-center gap-2"
      >
        {tabs.map((c) => {
          const on = active === c.id;
          return (
            <button
              key={c.id ?? "all"}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setActive(c.id)}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-all duration-300 ${
                on
                  ? "border-accent bg-accent text-accent-fg shadow-lg shadow-accent/30"
                  : "border-line hover:-translate-y-0.5 hover:border-accent hover:text-accent"
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <p className="text-center text-muted">No restaurants in this cuisine yet.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((item, i) => (
            <div
              key={`${active ?? "all"}-${item.id}`}
              className="animate-pop-in"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              {item.card}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
