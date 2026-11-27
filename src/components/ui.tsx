import Image from "next/image";
import Link from "next/link";
import type { Enums } from "@/lib/database.types";
import { publicImageUrl, type ImageBucket } from "@/lib/images";
import { formatCents } from "@/lib/money";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/orders";
import { card } from "@/lib/ui";

export function StatusBadge({ status }: { status: Enums<"order_status"> }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Thumb({
  bucket,
  path,
  size = 48,
  className = "",
}: {
  bucket: ImageBucket;
  path: string | null;
  size?: number;
  className?: string;
}) {
  const src = publicImageUrl(bucket, path);
  if (!src) {
    return (
      <span
        aria-hidden
        style={{ width: size, height: size }}
        className={`block shrink-0 rounded-md bg-subtle ${className}`}
      />
    );
  }
  return (
    <Image
      src={src}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 rounded-md object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export type RestaurantSummary = {
  id: number;
  name: string;
  address: string | null;
  open_time: string | null;
  close_time: string | null;
  open_days: string | null;
  image_path: string | null;
  categories: { name: string } | null;
  dishes: { price_cents: number }[];
};

export const RESTAURANT_SUMMARY =
  "id, name, address, open_time, close_time, open_days, image_path, categories(name), dishes(price_cents)";

export function RestaurantCard({ r }: { r: RestaurantSummary }) {
  const src = publicImageUrl("restaurant-images", r.image_path);
  const prices = r.dishes.map((d) => d.price_cents);
  return (
    <Link
      href={`/restaurants/${r.id}`}
      className={`${card} group flex flex-col overflow-hidden transition-shadow hover:shadow-lg`}
    >
      <div className="relative aspect-[16/10] bg-subtle">
        {src && (
          <Image
            src={src}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">{r.name}</h3>
          {r.categories && (
            <span className="shrink-0 rounded-full bg-subtle px-2 py-0.5 text-xs text-muted">
              {r.categories.name}
            </span>
          )}
        </div>
        {r.address && <p className="text-sm text-muted">{r.address}</p>}
        <p className="mt-auto pt-2 text-sm text-muted">
          {[r.open_days, r.open_time && r.close_time ? `${r.open_time}–${r.close_time}` : null]
            .filter(Boolean)
            .join(" · ")}
          {prices.length > 0 && ` · from ${formatCents(Math.min(...prices))}`}
        </p>
      </div>
    </Link>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {children}
    </div>
  );
}

export function Skeleton({ className = "h-24" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-subtle ${className}`} />;
}
