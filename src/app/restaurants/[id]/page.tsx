import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCart } from "@/components/cart-ui";
import { Reveal } from "@/components/reveal";
import { PageBanner, Skeleton, Thumb } from "@/components/ui";
import { getRestaurantMenu } from "@/lib/catalogue";
import { publicImageUrl } from "@/lib/images";
import { formatCents } from "@/lib/money";
import { container } from "@/lib/ui";

export default function RestaurantPage({ params }: PageProps<"/restaurants/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <div className="h-72 animate-pulse bg-ink" />
          <div className={`${container} py-12`}>
            <Skeleton className="h-96" />
          </div>
        </>
      }
    >
      <Menu params={params} />
    </Suspense>
  );
}

async function Menu({ params }: Pick<PageProps<"/restaurants/[id]">, "params">) {
  const { id } = await params;
  const r = await getRestaurantMenu(Number(id));
  if (!r) notFound();
  const cover = publicImageUrl("restaurant-images", r.image_path) ?? "/images/banner-pasta.jpg";
  const hours = [r.open_days, r.open_time && r.close_time ? `${r.open_time}–${r.close_time}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <title>{r.name}</title>
      <PageBanner
        title={r.name}
        image={cover}
        subtitle={[r.categories?.name, r.address, hours].filter(Boolean).join(" · ")}
      >
        <Link
          href="/restaurants"
          className="mt-2 animate-fade-up text-sm font-semibold text-white/80 [animation-delay:250ms] hover:text-white"
        >
          ← All restaurants
        </Link>
      </PageBanner>

      <section className={`${container} flex flex-col gap-8 py-14`}>
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="font-script text-2xl text-accent">Fresh from the kitchen</p>
          <h2 className="text-3xl font-bold tracking-tight">Menu</h2>
        </div>
        {r.dishes.length === 0 ? (
          <p className="text-center text-muted">This restaurant has no dishes yet.</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {r.dishes.map((d, i) => (
              <Reveal key={d.id} delay={(i % 2) * 120}>
                <div className="group flex h-full gap-5 rounded-2xl border border-line bg-background p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/10">
                  <div className="overflow-hidden rounded-xl">
                    <Thumb
                      bucket="dish-images"
                      path={d.image_path}
                      size={112}
                      className="rounded-xl transition-transform duration-700 group-hover:scale-110"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h3 className="text-lg font-bold">{d.title}</h3>
                    {d.description && (
                      <p className="line-clamp-3 text-sm text-muted">{d.description}</p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                      <span className="text-lg font-bold tabular-nums text-accent">
                        {formatCents(d.price_cents)}
                      </span>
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
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
