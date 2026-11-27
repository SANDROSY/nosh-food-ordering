import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton, RestaurantForm } from "@/app/admin/admin-forms";
import { PageTitle, Thumb } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { card } from "@/lib/ui";

export default async function EditRestaurant({ params }: PageProps<"/admin/restaurants/[id]">) {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const { id } = await params;
  const restaurantId = Number(id);
  if (!Number.isSafeInteger(restaurantId)) notFound();

  const supabase = await createClient();
  const [{ data: restaurant }, { data: categories }] = await Promise.all([
    supabase.from("restaurants").select("*").eq("id", restaurantId).maybeSingle(),
    supabase.from("categories").select("id, name").order("name"),
  ]);
  if (!restaurant) notFound();

  return (
    <>
      <title>{`${restaurant.name} · Admin`}</title>
      <Link href="/admin/restaurants" className="text-sm text-muted hover:text-foreground">
        ← Restaurants
      </Link>
      <PageTitle title={restaurant.name}>
        <DeleteButton kind="restaurant" id={restaurant.id} name={restaurant.name} />
      </PageTitle>
      <section className={`${card} flex flex-col gap-5 p-5`}>
        <Thumb
          bucket="restaurant-images"
          path={restaurant.image_path}
          size={96}
          className="rounded-lg"
        />
        <RestaurantForm restaurant={restaurant} categories={categories ?? []} />
      </section>
    </>
  );
}
