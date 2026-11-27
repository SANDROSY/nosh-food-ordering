import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { RestaurantFilter } from "@/components/restaurant-filter";
import { Reveal } from "@/components/reveal";
import { MeetTheDeveloper } from "@/components/developer-credit";
import { DishCard, RestaurantCard, SectionTitle, Skeleton } from "@/components/ui";
import { getCategories, getPopularDishes, getRestaurants } from "@/lib/catalogue";
import { getPublicEnv } from "@/lib/env";
import { btnOnDark, btnPrimary, container } from "@/lib/ui";

const icon = "size-full fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round]";

const STEPS = [
  {
    title: "Choose a restaurant",
    short: "Choose restaurant",
    body: "Menus from a variety of local restaurants, all in one place.",
    icon: (
      <svg viewBox="0 0 24 24" className={icon} strokeWidth="1.6" aria-hidden>
        <path d="M3.5 9.5 5 4h14l1.5 5.5M3.5 9.5h17M3.5 9.5a2.8 2.8 0 0 0 5.67 0 2.8 2.8 0 0 0 5.66 0 2.8 2.8 0 0 0 5.67 0M5 12.5V20h14v-7.5M10 20v-4.5h4V20" />
      </svg>
    ),
  },
  {
    title: "Choose a dish",
    short: "Order food",
    body: "Add your favourites to the cart. Prices are confirmed when you order.",
    icon: (
      <svg viewBox="0 0 24 24" className={icon} strokeWidth="1.6" aria-hidden>
        <path d="M3 18.5h18M5 18.5a7 7 0 0 1 14 0M12 9V7.5M10.5 7.5h3" />
      </svg>
    ),
  },
  {
    title: "Delivered to your door",
    short: "Delivery or take-out",
    body: "Follow your order live and pay the driver when it arrives.",
    icon: (
      <svg viewBox="0 0 24 24" className={icon} strokeWidth="1.6" aria-hidden>
        <path d="M2.5 6.5h11v10h-11zM13.5 10h4l3 3.5v3h-7" />
        <circle cx="6.5" cy="17.5" r="1.8" />
        <circle cx="17" cy="17.5" r="1.8" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <>
      <Hero />

      <section className="bg-subtle py-20">
        <div className={`${container} flex flex-col gap-10`}>
          <Reveal>
            <SectionTitle
              eyebrow="Chef's picks"
              title="Popular dishes of the month"
              lead="The easiest way to order your favourite food from our top dishes."
            />
          </Reveal>
          <Suspense fallback={<GridSkeleton />}>
            <PopularDishes />
          </Suspense>
        </div>
      </section>

      <EasyToOrder />

      <section className="py-20">
        <div className={`${container} flex flex-col gap-10`}>
          <Reveal>
            <SectionTitle
              eyebrow="Hungry?"
              title="Featured restaurants"
              lead="Pick a cuisine and find your next favourite place."
            />
          </Reveal>
          <Suspense fallback={<GridSkeleton />}>
            <Featured />
          </Suspense>
        </div>
      </section>

      <MeetTheDeveloper />

      <CtaBand />
    </>
  );
}

function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-ink text-white">
      <Image
        src="/images/hero.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 animate-ken-burns object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/30 via-ink/40 to-ink/90" />
      <div
        className={`${container} flex min-h-[620px] lg:min-h-[700px] flex-col items-center justify-center gap-7 py-20 text-center`}
      >
        <p className="animate-fade-up rounded-full border border-white/20 bg-white/10 px-4 py-1 text-sm font-semibold backdrop-blur">
          Free delivery · Pay cash on delivery
        </p>
        <h1 className="animate-fade-up font-script text-5xl leading-tight [animation-delay:120ms] sm:text-7xl">
          Order Delivery &amp; Take-Out
        </h1>
        <p className="max-w-xl animate-fade-up text-lg text-white/80 [animation-delay:240ms]">
          Order from your favourite local restaurants and follow your food from the kitchen to your
          door.
        </p>
        <div className="flex animate-fade-up flex-wrap justify-center gap-3 [animation-delay:360ms]">
          <Link href="/restaurants" className={btnPrimary}>
            Browse restaurants
          </Link>
          <Link href="/orders" className={btnOnDark}>
            Track an order
          </Link>
        </div>

        <ol className="mt-8 grid w-full max-w-3xl grid-cols-3 gap-3 sm:gap-6">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="flex animate-fade-up flex-col items-center gap-3"
              style={{ animationDelay: `${520 + i * 140}ms` }}
            >
              <span className="grid size-14 place-items-center rounded-full border border-white/30 bg-white/10 p-3 backdrop-blur transition-transform duration-500 hover:scale-110 sm:size-20 sm:p-4">
                {s.icon}
              </span>
              <span className="text-sm font-semibold sm:text-base">
                <span className="text-accent-soft">{i + 1}.</span> {s.short}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function EasyToOrder() {
  return (
    <section className="relative isolate overflow-hidden bg-ink py-24 text-white">
      <Image
        src="/images/chalkboard-food.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover opacity-45"
      />
      <div className="absolute inset-0 -z-10 bg-ink/55" />
      <div className={container}>
        <Reveal>
          <div className="flex flex-col items-center gap-1 text-center">
            <p className="font-script text-3xl text-accent-soft">It&apos;s this simple</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Easy to order</h2>
          </div>
        </Reveal>

        <div className="relative mt-16 grid gap-14 md:grid-cols-3 md:gap-8">
          <div
            aria-hidden
            className="absolute left-[18%] right-[18%] top-12 hidden border-t-2 border-dashed border-white/35 md:block"
          />
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 180}>
              <div className="relative flex flex-col items-center gap-4 text-center">
                <div className="relative grid size-24 place-items-center rounded-full border-2 border-white/85 bg-ink/85 p-5 shadow-2xl transition-transform duration-500 hover:-rotate-6 hover:scale-110">
                  {s.icon}
                  <span className="absolute -right-1 -top-1 grid size-8 place-items-center rounded-full bg-accent text-sm font-bold text-accent-fg shadow-lg">
                    {i + 1}
                  </span>
                </div>
                <h3 className="text-xl font-bold">{s.title}</h3>
                <p className="max-w-xs text-white/75">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={200}>
          <p className="mt-14 text-center">
            <span className="inline-flex rounded-full border border-white/25 bg-white/10 px-6 py-2 font-semibold backdrop-blur">
              Cash on delivery
            </span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function CtaBand() {
  return (
    <section className={container}>
      <Reveal>
        <div className="relative isolate overflow-hidden rounded-3xl bg-ink text-white shadow-2xl">
          <Image
            src="/images/banner-pasta.jpg"
            alt=""
            fill
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="-z-10 object-cover object-right transition-transform duration-[2s] hover:scale-105"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/75 to-transparent" />
          <div className="flex max-w-lg flex-col items-start gap-4 p-8 sm:p-14">
            <p className="font-script text-3xl text-accent-soft">Hungry?</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Your favourite food, delivered hot
            </h2>
            <p className="text-white/75">
              Pick a restaurant, choose your dishes and pay when it arrives.
            </p>
            <Link href="/restaurants" className={btnPrimary}>
              Order now
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function NotConnected() {
  return (
    <p className="rounded-xl border border-line p-6 text-center text-muted">
      The store is not connected to a database yet.
    </p>
  );
}

async function PopularDishes() {
  if (!getPublicEnv()) return <NotConnected />;
  const dishes = await getPopularDishes(6);
  if (dishes.length === 0) return <p className="text-center text-muted">No dishes yet.</p>;
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {dishes.map((d, i) => (
        <Reveal key={d.id} delay={(i % 3) * 120}>
          <DishCard d={d} />
        </Reveal>
      ))}
    </div>
  );
}

async function Featured() {
  if (!getPublicEnv()) return <NotConnected />;
  const [restaurants, categories] = await Promise.all([getRestaurants(), getCategories()]);
  if (restaurants.length === 0)
    return <p className="text-center text-muted">No restaurants yet.</p>;
  return (
    <RestaurantFilter
      categories={categories}
      items={restaurants.map((r) => ({
        id: r.id,
        categoryId: r.category_id,
        card: <RestaurantCard r={r} />,
      }))}
    />
  );
}

function GridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-80" />
      ))}
    </div>
  );
}
