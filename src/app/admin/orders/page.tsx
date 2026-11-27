import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { PageTitle, StatusBadge } from "@/components/ui";
import { formatCents } from "@/lib/money";
import {
  formatDate,
  ORDER_STATUSES,
  PAYMENT_LABEL,
  METHOD_LABEL,
  STATUS_LABEL,
  type OrderStatus,
} from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";
import { card } from "@/lib/ui";

const chip = "rounded-full border px-3 py-1 text-sm whitespace-nowrap";

export default async function AdminOrders({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const { status } = await searchParams;
  const filter = ORDER_STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : null;

  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select(
      "id, status, payment_method, payment_status, subtotal_cents, created_at, profiles(full_name, email)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter) query = query.eq("status", filter);
  const { data: orders, error } = await query;
  if (error) throw new Error(error.message);

  return (
    <>
      <title>Orders · Admin</title>
      <PageTitle title="Orders" />
      <nav className="flex flex-wrap gap-2" aria-label="Filter by status">
        <Link
          href="/admin/orders"
          className={`${chip} ${!filter ? "border-accent bg-accent text-accent-fg" : "border-line"}`}
        >
          All
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}`}
            className={`${chip} ${filter === s ? "border-accent bg-accent text-accent-fg" : "border-line"}`}
          >
            {STATUS_LABEL[s]}
          </Link>
        ))}
      </nav>

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Placed</th>
              <th className="px-4 py-3 font-medium">Payment</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-muted">
                  No orders.
                </td>
              </tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-subtle">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="font-medium text-accent hover:underline"
                  >
                    #{o.id}
                  </Link>
                </td>
                <td className="px-4 py-3">{o.profiles?.full_name || o.profiles?.email}</td>
                <td className="px-4 py-3 text-muted">{formatDate(o.created_at)}</td>
                <td className="px-4 py-3">
                  {METHOD_LABEL[o.payment_method]} · {PAYMENT_LABEL[o.payment_status]}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatCents(o.subtotal_cents)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
