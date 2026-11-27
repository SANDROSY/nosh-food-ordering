import Link from "next/link";
import { Suspense } from "react";
import { RestaurantCard, Skeleton } from "@/components/ui";
import { site } from "@/config/site";
import { getCategories, getRestaurants } from "@/lib/catalogue";
import { getPublicEnv } from "@/lib/env";
import { btnPrimary, btnSecondary, container } from "@/lib/ui";

const steps = [
  { title: "Pick a restaurant", body: "Browse local kitchens by cuisine." },
  { title: "Choose your dishes", body: "Add what you like to your cart." },
  { title: "Pay and track", body: "Pay by card or cash on delivery, then follow your order live." },
];

export default function Home() {
  return (
    <>
      <section className="border-b border-line bg-gradient-to-b from-accent/10 to-transparent">
        <div className={`${container} flex flex-col items-start gap-6 py-16 sm:py-24`}>
          <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-accent">
            Free delivery on every order
          </span>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Hungry? {site.tagline}
          </h1>
          <p className="max-w-xl text-lg text-muted">
            Order from your favourite local restaurants and follow your food from the kitchen to
            your door.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/restaurants" className={btnPrimary}>
              Browse restaurants
            </Link>
            <Link href="/orders" className={btnSecondary}>
              Track an order
            </Link>
          </div>
        </div>
      </section>

      <section className={`${container} py-12`}>
        <h2 className="mb-6 text-xl font-semibold">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-xl border border-line p-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-fg">
                {i + 1}
              </span>
              <div>
                <h3 className="font-medium">{s.title}</h3>
                <p className="text-sm text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${container} flex flex-col gap-6 pb-8`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-xl font-semibold">Popular restaurants</h2>
          <Link href="/restaurants" className="text-sm font-medium text-accent hover:underline">
            See all
          </Link>
        </div>
        <Suspense fallback={<Grid skeleton />}>
          <Categories />
          <Featured />
        </Suspense>
      </section>
    </>
  );
}

async function Categories() {
  const categories = await getCategories();
  if (categories.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((c) => (
        <Link
          key={c.id}
          href={`/restaurants?category=${c.slug}`}
          className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-accent hover:text-accent"
        >
          {c.name}
        </Link>
      ))}
    </div>
  );
}

async function Featured() {
  if (!getPublicEnv()) {
    return (
      <p className="rounded-xl border border-line p-6 text-muted">
        The store is not connected to a database yet. Copy <code>.env.example</code> to{" "}
        <code>.env.local</code> and add your Supabase keys.
      </p>
    );
  }
  const restaurants = await getRestaurants();
  if (restaurants.length === 0) return <p className="text-muted">No restaurants yet.</p>;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {restaurants.slice(0, 6).map((r) => (
        <RestaurantCard key={r.id} r={r} />
      ))}
    </div>
  );
}

function Grid({ skeleton }: { skeleton?: boolean }) {
  if (!skeleton) return null;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-64" />
      ))}
    </div>
  );
}
