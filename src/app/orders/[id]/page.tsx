import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderActions } from "@/app/orders/order-buttons";
import { ClearCart } from "@/components/cart-ui";
import { ORDER_DETAIL, OrderDetails, type OrderDetail } from "@/components/order-details";
import { Skeleton, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { paymentsEnabled } from "@/lib/server-env";
import { createClient } from "@/lib/supabase/server";
import { container } from "@/lib/ui";

export default function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  return (
    <div className={`${container} flex flex-col gap-6 py-10`}>
      <Link href="/orders" className="text-sm text-muted hover:text-foreground">
        ← My orders
      </Link>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Order params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const banner = "rounded-lg px-4 py-3 text-sm";

async function Order({ params, searchParams }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const orderId = Number(id);
  await requireUser(`/orders/${id}`);
  if (!Number.isSafeInteger(orderId)) notFound();

  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(ORDER_DETAIL)
    .eq("id", orderId)
    .maybeSingle()
    .overrideTypes<OrderDetail, { merge: false }>();
  if (!data) notFound(); // RLS hides other people's orders
  const order = data;

  const canCancel = order.status === "pending";
  const canPay =
    order.payment_method === "card" &&
    order.payment_status === "unpaid" &&
    order.status === "pending" &&
    paymentsEnabled();

  return (
    <>
      <title>{`Order #${order.id}`}</title>
      {sp.placed === "1" && <ClearCart />}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold sm:text-3xl">Order #{order.id}</h1>
        <StatusBadge status={order.status} />
      </div>

      {sp.placed === "1" && order.payment_method === "cod" && (
        <p className={`${banner} bg-ok/10 text-ok`}>
          Thanks! Your order has been placed. Pay the driver when it arrives.
        </p>
      )}
      {sp.paid === "1" && order.payment_status === "unpaid" && (
        <p className={`${banner} bg-subtle`}>
          Payment received by Stripe. It will show here in a moment. Refresh to update.
        </p>
      )}
      {sp.paid === "1" && order.payment_status === "paid" && (
        <p className={`${banner} bg-ok/10 text-ok`}>Payment successful. Thanks for your order!</p>
      )}
      {(sp.payment === "cancelled" || sp.payment === "failed") && canPay && (
        <p className={`${banner} bg-amber-500/15 text-amber-800 dark:text-amber-200`}>
          Your order is saved but not paid yet. Pay now or cancel it below.
        </p>
      )}

      {(canCancel || canPay) && (
        <OrderActions orderId={order.id} canCancel={canCancel} canPay={canPay} />
      )}
      <OrderDetails order={order} />
    </>
  );
}
