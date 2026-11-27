import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCart } from "@/components/cart-ui";
import { Skeleton, Thumb } from "@/components/ui";
import { getRestaurantMenu } from "@/lib/catalogue";
import { publicImageUrl } from "@/lib/images";
import { formatCents } from "@/lib/money";
import { card, container } from "@/lib/ui";

export default function RestaurantPage({ params }: PageProps<"/restaurants/[id]">) {
  return (
    <div className={`${container} flex flex-col gap-6 py-8`}>
      <Link href="/restaurants" className="text-sm text-muted hover:text-foreground">
        ← All restaurants
      </Link>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Menu params={params} />
      </Suspense>
    </div>
  );
}

async function Menu({ params }: Pick<PageProps<"/restaurants/[id]">, "params">) {
  const { id } = await params;
  const r = await getRestaurantMenu(Number(id));
  if (!r) notFound();
  const cover = publicImageUrl("restaurant-images", r.image_path);
  const hours = [r.open_days, r.open_time && r.close_time ? `${r.open_time}–${r.close_time}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <title>{r.name}</title>
      <header className={`${card} overflow-hidden`}>
        <div className="relative h-48 bg-subtle sm:h-64">
          {cover && (
            <Image src={cover} alt="" fill priority sizes="100vw" className="object-cover" />
          )}
        </div>
        <div className="flex flex-col gap-1 p-5">
          <h1 className="text-2xl font-semibold sm:text-3xl">{r.name}</h1>
          <p className="text-muted">
            {[r.categories?.name, r.address, hours].filter(Boolean).join(" · ")}
          </p>
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Menu</h2>
        {r.dishes.length === 0 ? (
          <p className="text-muted">This restaurant has no dishes yet.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {r.dishes.map((d) => (
              <li key={d.id} className={`${card} flex gap-4 p-4`}>
                <Thumb bucket="dish-images" path={d.image_path} size={88} className="rounded-lg" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h3 className="font-medium">{d.title}</h3>
                  {d.description && <p className="text-sm text-muted">{d.description}</p>}
                  <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                    <span className="font-semibold tabular-nums">{formatCents(d.price_cents)}</span>
                    <AddToCart
                      disabled={!d.is_available}
                      item={{
                        dishId: d.id,
                        title: d.title,
                        priceCents: d.price_cents,
                        restaurantId: r.id,
                        restaurantName: r.name,
                      }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
