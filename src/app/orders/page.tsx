import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageBanner, Skeleton, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";
import { btnPrimary, card, container } from "@/lib/ui";

export const metadata: Metadata = { title: "My orders" };

export default function OrdersPage() {
  return (
    <>
      <PageBanner title="My orders" subtitle="Follow your food from the kitchen to your door." />
      <div className={`${container} py-12`}>
        <Suspense fallback={<Skeleton className="h-64" />}>
          <Orders />
        </Suspense>
      </div>
    </>
  );
}

async function Orders() {
  const user = await requireUser("/orders");
  const supabase = await createClient();
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, status, payment_status, subtotal_cents, created_at, order_items(quantity)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  if (orders.length === 0) {
    return (
      <div className={`${card} flex flex-col items-start gap-4 p-8`}>
        <p>You haven&apos;t ordered anything yet.</p>
        <Link href="/restaurants" className={btnPrimary}>
          Find something to eat
        </Link>
      </div>
    );
  }

  return (
    <ul className={`${card} divide-y divide-line`}>
      {orders.map((o) => (
        <li key={o.id}>
          <Link
            href={`/orders/${o.id}`}
            className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-subtle"
          >
            <div>
              <p className="font-medium">Order #{o.id}</p>
              <p className="text-sm text-muted">
                {formatDate(o.created_at)} · {o.order_items.reduce((n, i) => n + i.quantity, 0)}{" "}
                items
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-medium tabular-nums">{formatCents(o.subtotal_cents)}</span>
              <StatusBadge status={o.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
