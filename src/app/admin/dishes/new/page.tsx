import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { DishForm } from "@/app/admin/admin-forms";
import { PageTitle } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { btnPrimary, card } from "@/lib/ui";

export default async function NewDish({ searchParams }: PageProps<"/admin/dishes/new">) {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const { restaurant } = await searchParams;
  const supabase = await createClient();
  const { data: restaurants } = await supabase.from("restaurants").select("id, name").order("name");

  return (
    <>
      <title>New dish · Admin</title>
      <Link href="/admin/dishes" className="text-sm text-muted hover:text-foreground">
        ← Dishes
      </Link>
      <PageTitle title="New dish" />
      <section className={`${card} p-5`}>
        {restaurants && restaurants.length > 0 ? (
          <DishForm restaurants={restaurants} defaultRestaurant={Number(restaurant) || undefined} />
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p>Add a restaurant first.</p>
            <Link href="/admin/restaurants/new" className={btnPrimary}>
              Add a restaurant
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
