import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Enums } from "@/lib/database.types";
import { publicImageUrl, type ImageBucket } from "@/lib/images";
import { formatCents } from "@/lib/money";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/orders";
import { container } from "@/lib/ui";

export function StatusBadge({ status }: { status: Enums<"order_status"> }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}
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

/** Full-width dark photo banner with a hand-written title, used at the top of storefront pages. */
export function PageBanner({
  title,
  subtitle,
  image = "/images/hero.jpg",
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  image?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-ink text-white">
      <Image
        src={image}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 animate-ken-burns object-cover opacity-80"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/50 via-ink/40 to-ink/85" />
      <div className={`${container} flex flex-col items-center gap-3 py-16 text-center sm:py-24`}>
        <h1 className="animate-fade-up font-script text-5xl leading-tight sm:text-6xl">{title}</h1>
        {subtitle && (
          <div className="max-w-2xl animate-fade-up text-lg text-white/80 [animation-delay:150ms]">
            {subtitle}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  lead,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      {eyebrow && <p className="font-script text-2xl text-accent">{eyebrow}</p>}
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {lead && <p className="mt-1 max-w-xl text-muted">{lead}</p>}
    </div>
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
  category_id: number;
  categories: { name: string } | null;
  dishes: { price_cents: number }[];
};

export const RESTAURANT_SUMMARY =
  "id, name, address, open_time, close_time, open_days, image_path, category_id, categories(name), dishes(price_cents)";

const cardBase =
  "group flex flex-col overflow-hidden rounded-2xl border border-line bg-background shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/10";

export function RestaurantCard({ r }: { r: RestaurantSummary }) {
  const src = publicImageUrl("restaurant-images", r.image_path);
  const prices = r.dishes.map((d) => d.price_cents);
  const hours = [r.open_days, r.open_time && r.close_time ? `${r.open_time}–${r.close_time}` : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <Link href={`/restaurants/${r.id}`} className={cardBase}>
      <div className="relative aspect-[16/10] overflow-hidden bg-subtle">
        {src && (
          <Image
            src={src}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-110"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        {r.categories && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-fg shadow">
            {r.categories.name}
          </span>
        )}
        {prices.length > 0 && (
          <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-ink shadow">
            from {formatCents(Math.min(...prices))}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-5">
        <h3 className="text-lg font-bold">{r.name}</h3>
        {r.address && <p className="text-sm text-muted">{r.address}</p>}
        {hours && (
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <svg
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            {hours}
          </p>
        )}
        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-accent">
          View menu
          <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        </span>
      </div>
    </Link>
  );
}

export type DishSummary = {
  id: number;
  title: string;
  description: string | null;
  price_cents: number;
  image_path: string | null;
  restaurant_id: number;
  restaurants: { name: string } | null;
};

export function DishCard({ d }: { d: DishSummary }) {
  const src = publicImageUrl("dish-images", d.image_path);
  return (
    <Link href={`/restaurants/${d.restaurant_id}`} className={cardBase}>
      <div className="relative aspect-[4/3] overflow-hidden bg-subtle">
        {src && (
          <Image
            src={src}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-110"
          />
        )}
        <span className="absolute right-3 top-3 rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-fg shadow-lg">
          {formatCents(d.price_cents)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <h3 className="text-lg font-bold">{d.title}</h3>
        {d.description && <p className="line-clamp-2 text-sm text-muted">{d.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <span className="text-sm text-muted">{d.restaurants?.name}</span>
          <span className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-fg transition-colors group-hover:bg-accent-strong">
            Order now
          </span>
        </div>
      </div>
    </Link>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {children}
    </div>
  );
}

export function Skeleton({ className = "h-24" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-subtle ${className}`} />;
}
