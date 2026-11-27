import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { PageTitle, Thumb } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { btnPrimary, card } from "@/lib/ui";

export default async function AdminRestaurants() {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const supabase = await createClient();
  const { data: restaurants, error } = await supabase
    .from("restaurants")
    .select("id, name, image_path, is_active, address, categories(name), dishes(count)")
    .order("name");
  if (error) throw new Error(error.message);

  return (
    <>
      <title>Restaurants · Admin</title>
      <PageTitle title="Restaurants">
        <Link href="/admin/restaurants/new" className={btnPrimary}>
          Add restaurant
        </Link>
      </PageTitle>
      <ul className={`${card} divide-y divide-line`}>
        {restaurants.length === 0 && <li className="p-4 text-muted">No restaurants yet.</li>}
        {restaurants.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-4 p-4">
            <Thumb bucket="restaurant-images" path={r.image_path} size={56} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {r.name}{" "}
                {!r.is_active && (
                  <span className="ml-1 rounded-full bg-subtle px-2 py-0.5 text-xs text-muted">
                    Hidden
                  </span>
                )}
              </p>
              <p className="text-sm text-muted">
                {r.categories?.name} · {r.dishes[0]?.count ?? 0} dishes
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href={`/admin/dishes?restaurant=${r.id}`}
                className="rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:bg-subtle"
              >
                Dishes
              </Link>
              <Link
                href={`/admin/restaurants/${r.id}`}
                className="rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:bg-subtle"
              >
                Edit
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
