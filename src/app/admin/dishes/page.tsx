import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { PageTitle, Thumb } from "@/components/ui";
import { formatCents } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { btnPrimary, card } from "@/lib/ui";

const chip = "rounded-full border px-3 py-1 text-sm whitespace-nowrap";

export default async function AdminDishes({ searchParams }: PageProps<"/admin/dishes">) {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const { restaurant } = await searchParams;
  const restaurantId = Number(restaurant) || null;

  const supabase = await createClient();
  let query = supabase
    .from("dishes")
    .select("id, title, price_cents, image_path, is_available, restaurants(name)")
    .order("title")
    .limit(500);
  if (restaurantId) query = query.eq("restaurant_id", restaurantId);
  const [{ data: dishes, error }, { data: restaurants }] = await Promise.all([
    query,
    supabase.from("restaurants").select("id, name").order("name"),
  ]);
  if (error) throw new Error(error.message);

  return (
    <>
      <title>Dishes · Admin</title>
      <PageTitle title="Dishes">
        <Link
          href={restaurantId ? `/admin/dishes/new?restaurant=${restaurantId}` : "/admin/dishes/new"}
          className={btnPrimary}
        >
          Add dish
        </Link>
      </PageTitle>
      <nav className="flex flex-wrap gap-2" aria-label="Filter by restaurant">
        <Link
          href="/admin/dishes"
          className={`${chip} ${!restaurantId ? "border-accent bg-accent text-accent-fg" : "border-line"}`}
        >
          All
        </Link>
        {restaurants?.map((r) => (
          <Link
            key={r.id}
            href={`/admin/dishes?restaurant=${r.id}`}
            className={`${chip} ${restaurantId === r.id ? "border-accent bg-accent text-accent-fg" : "border-line"}`}
          >
            {r.name}
          </Link>
        ))}
      </nav>
      <ul className={`${card} divide-y divide-line`}>
        {dishes.length === 0 && <li className="p-4 text-muted">No dishes.</li>}
        {dishes.map((d) => (
          <li key={d.id} className="flex items-center gap-4 p-3">
            <Thumb bucket="dish-images" path={d.image_path} size={48} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {d.title}{" "}
                {!d.is_available && (
                  <span className="ml-1 rounded-full bg-subtle px-2 py-0.5 text-xs text-muted">
                    Sold out
                  </span>
                )}
              </p>
              <p className="text-sm text-muted">{d.restaurants?.name}</p>
            </div>
            <span className="tabular-nums">{formatCents(d.price_cents)}</span>
            <Link
              href={`/admin/dishes/${d.id}`}
              className="rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:bg-subtle"
            >
              Edit
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
