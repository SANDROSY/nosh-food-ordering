import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { PageTitle, StatusBadge } from "@/components/ui";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";
import { card } from "@/lib/ui";

type Stats = Record<
  | "restaurants"
  | "dishes"
  | "categories"
  | "customers"
  | "orders"
  | "pending"
  | "in_process"
  | "delivered"
  | "rejected"
  | "cancelled"
  | "revenue_cents",
  number
>;

export default async function AdminDashboard() {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const supabase = await createClient();
  const [{ data, error }, { data: recent }] = await Promise.all([
    supabase.rpc("admin_dashboard_stats"),
    supabase
      .from("orders")
      .select("id, status, subtotal_cents, created_at, profiles(full_name, email)")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);
  if (error) throw new Error(error.message);
  const s = data as Stats;

  const tiles: { label: string; value: string; href?: string }[] = [
    { label: "Revenue (delivered)", value: formatCents(s.revenue_cents) },
    { label: "Orders", value: String(s.orders), href: "/admin/orders" },
    { label: "Waiting", value: String(s.pending), href: "/admin/orders?status=pending" },
    { label: "On the way", value: String(s.in_process), href: "/admin/orders?status=in_process" },
    { label: "Delivered", value: String(s.delivered), href: "/admin/orders?status=delivered" },
    { label: "Rejected / cancelled", value: String(s.rejected + s.cancelled) },
    { label: "Restaurants", value: String(s.restaurants), href: "/admin/restaurants" },
    { label: "Dishes", value: String(s.dishes), href: "/admin/dishes" },
    { label: "Categories", value: String(s.categories), href: "/admin/categories" },
    { label: "Customers", value: String(s.customers), href: "/admin/users" },
  ];

  return (
    <>
      <title>Dashboard · Admin</title>
      <PageTitle title="Dashboard" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {tiles.map((t) => {
          const body = (
            <>
              <p className="text-xs text-muted">{t.label}</p>
              <p className="text-2xl font-semibold tabular-nums">{t.value}</p>
            </>
          );
          return t.href ? (
            <Link key={t.label} href={t.href} className={`${card} p-4 hover:border-accent`}>
              {body}
            </Link>
          ) : (
            <div key={t.label} className={`${card} p-4`}>
              {body}
            </div>
          );
        })}
      </div>

      <section className={`${card} overflow-hidden`}>
        <h2 className="border-b border-line px-4 py-3 font-semibold">Latest orders</h2>
        {!recent || recent.length === 0 ? (
          <p className="p-4 text-sm text-muted">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm hover:bg-subtle"
                >
                  <span>
                    <span className="font-medium">#{o.id}</span> ·{" "}
                    {o.profiles?.full_name || o.profiles?.email} · {formatDate(o.created_at)}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="tabular-nums">{formatCents(o.subtotal_cents)}</span>
                    <StatusBadge status={o.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
