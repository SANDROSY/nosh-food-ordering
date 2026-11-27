import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusForm } from "@/app/admin/admin-forms";
import { ORDER_DETAIL, OrderDetails, type OrderDetail } from "@/components/order-details";
import { StatusBadge } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { card } from "@/lib/ui";

type AdminOrder = OrderDetail & {
  profiles: { full_name: string | null; email: string | null; phone: string | null } | null;
};

export default async function AdminOrder({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isSafeInteger(orderId)) notFound();

  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select(`${ORDER_DETAIL}, profiles(full_name, email, phone)`)
    .eq("id", orderId)
    .maybeSingle()
    .overrideTypes<AdminOrder, { merge: false }>();
  if (!order) notFound();

  return (
    <>
      <title>{`Order #${order.id} · Admin`}</title>
      <Link href="/admin/orders" className="text-sm text-muted hover:text-foreground">
        ← All orders
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Order #{order.id}</h1>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={`${card} p-5 text-sm`}>
          <h2 className="mb-2 font-semibold">Customer</h2>
          <p>{order.profiles?.full_name || "No name"}</p>
          <p className="text-muted">{order.profiles?.email}</p>
          {order.profiles?.phone && <p className="text-muted">{order.profiles.phone}</p>}
        </section>
        <section className={`${card} p-5`}>
          <h2 className="mb-3 font-semibold">Update status</h2>
          <StatusForm orderId={order.id} current={order.status} />
        </section>
      </div>

      <OrderDetails order={order} />
    </>
  );
}
