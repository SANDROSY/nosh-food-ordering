import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageTitle, RestaurantCard, Skeleton } from "@/components/ui";
import { getCategories, getRestaurants } from "@/lib/catalogue";
import { container } from "@/lib/ui";

export const metadata: Metadata = { title: "Restaurants" };

export default function RestaurantsPage({ searchParams }: PageProps<"/restaurants">) {
  return (
    <div className={`${container} flex flex-col gap-6 py-10`}>
      <PageTitle title="Restaurants" />
      <Suspense fallback={<Skeleton className="h-72" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const chip = "rounded-full border px-3 py-1.5 text-sm";
const chipOn = `${chip} border-accent bg-accent text-accent-fg`;
const chipOff = `${chip} border-line hover:border-accent hover:text-accent`;

async function List({ searchParams }: Pick<PageProps<"/restaurants">, "searchParams">) {
  const { category } = await searchParams;
  const categories = await getCategories();
  const active = categories.find((c) => c.slug === category);
  const restaurants = await getRestaurants(active?.id);

  return (
    <>
      <nav aria-label="Filter by cuisine" className="flex flex-wrap gap-2">
        <Link href="/restaurants" className={active ? chipOff : chipOn}>
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/restaurants?category=${c.slug}`}
            className={active?.id === c.id ? chipOn : chipOff}
          >
            {c.name}
          </Link>
        ))}
      </nav>
      {restaurants.length === 0 ? (
        <p className="text-muted">No restaurants here yet.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r) => (
            <RestaurantCard key={r.id} r={r} />
          ))}
        </div>
      )}
    </>
  );
}
