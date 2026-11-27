import type { Tables } from "@/lib/database.types";
import { formatCents } from "@/lib/money";
import { formatDate, METHOD_LABEL, PAYMENT_LABEL, STATUS_LABEL } from "@/lib/orders";
import { card } from "@/lib/ui";

export const ORDER_DETAIL =
  "id, user_id, status, payment_method, payment_status, subtotal_cents, delivery_address, created_at, order_items(id, title_snapshot, unit_price_cents, quantity), order_status_history(id, status, note, created_at)";

export type OrderDetail = Tables<"orders"> & {
  order_items: Pick<
    Tables<"order_items">,
    "id" | "title_snapshot" | "unit_price_cents" | "quantity"
  >[];
  order_status_history: Pick<
    Tables<"order_status_history">,
    "id" | "status" | "note" | "created_at"
  >[];
};

/** Line items, totals, delivery and payment info, and the status timeline. */
export function OrderDetails({ order }: { order: OrderDetail }) {
  const history = [...order.order_status_history].sort((a, b) =>
    a.created_at === b.created_at ? a.id - b.id : a.created_at.localeCompare(b.created_at),
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-6">
        <section className={`${card} p-5`}>
          <h2 className="mb-3 font-semibold">Items</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {order.order_items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>
                  {i.quantity} × {i.title_snapshot}
                </span>
                <span className="tabular-nums">{formatCents(i.unit_price_cents * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-line pt-3 font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatCents(order.subtotal_cents)}</span>
          </div>
        </section>

        <section className={`${card} p-5`}>
          <h2 className="mb-4 font-semibold">Order timeline</h2>
          <ol className="relative flex flex-col gap-5 border-l border-line pl-5">
            {history.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-[25px] top-1.5 size-2.5 rounded-full bg-accent" />
                <p className="text-sm font-medium">{STATUS_LABEL[h.status]}</p>
                {h.note && <p className="text-sm">{h.note}</p>}
                <p className="text-xs text-muted">{formatDate(h.created_at)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <aside className={`${card} flex h-fit flex-col gap-3 p-5 text-sm`}>
        <div>
          <p className="text-muted">Placed</p>
          <p>{formatDate(order.created_at)}</p>
        </div>
        <div>
          <p className="text-muted">Deliver to</p>
          <p className="whitespace-pre-line">{order.delivery_address}</p>
        </div>
        <div>
          <p className="text-muted">Payment</p>
          <p>
            {METHOD_LABEL[order.payment_method]} · {PAYMENT_LABEL[order.payment_status]}
          </p>
        </div>
      </aside>
    </div>
  );
}
