import { site } from "@/config/site";

const formatter = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
});

/** Money is stored as integer cents everywhere; format only for display. */
export function formatCents(cents: number): string {
  return formatter.format(cents / 100);
}
