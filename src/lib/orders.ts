import type { Enums } from "@/lib/database.types";

export type OrderStatus = Enums<"order_status">;

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "in_process",
  "delivered",
  "rejected",
  "cancelled",
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Received",
  in_process: "On the way",
  delivered: "Delivered",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  in_process: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  delivered: "bg-ok/15 text-ok",
  rejected: "bg-bad/15 text-bad",
  cancelled: "bg-subtle text-muted",
};

export const PAYMENT_LABEL: Record<Enums<"payment_status">, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  refunded: "Refunded",
};

export const METHOD_LABEL: Record<Enums<"payment_method">, string> = {
  cod: "Cash on delivery",
  card: "Card",
};

const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}
