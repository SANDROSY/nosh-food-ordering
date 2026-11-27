import type { Metadata } from "next";
import { Suspense } from "react";
import { RestaurantFilter } from "@/components/restaurant-filter";
import { PageBanner, RestaurantCard, Skeleton } from "@/components/ui";
import { getCategories, getRestaurants } from "@/lib/catalogue";
import { container } from "@/lib/ui";

export const metadata: Metadata = { title: "Restaurants" };

export default function RestaurantsPage({ searchParams }: PageProps<"/restaurants">) {
  return (
    <>
      <PageBanner
        title="Restaurants"
        subtitle="Local kitchens, one menu away. Pick a cuisine and start your order."
      />
      <div className={`${container} py-14`}>
        <Suspense fallback={<Skeleton className="h-80" />}>
          <List searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function List({ searchParams }: Pick<PageProps<"/restaurants">, "searchParams">) {
  const { category } = await searchParams;
  const [categories, restaurants] = await Promise.all([getCategories(), getRestaurants()]);
  const initial = categories.find((c) => c.slug === category)?.id ?? null;

  if (restaurants.length === 0) {
    return <p className="text-center text-muted">No restaurants here yet.</p>;
  }
  return (
    <RestaurantFilter
      categories={categories}
      initial={initial}
      items={restaurants.map((r) => ({
        id: r.id,
        categoryId: r.category_id,
        card: <RestaurantCard r={r} />,
      }))}
    />
  );
}
