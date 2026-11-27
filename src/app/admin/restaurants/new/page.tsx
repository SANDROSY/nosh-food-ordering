import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { RestaurantForm } from "@/app/admin/admin-forms";
import { PageTitle } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { btnPrimary, card } from "@/lib/ui";

export default async function NewRestaurant() {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("id, name").order("name");

  return (
    <>
      <title>New restaurant · Admin</title>
      <Link href="/admin/restaurants" className="text-sm text-muted hover:text-foreground">
        ← Restaurants
      </Link>
      <PageTitle title="New restaurant" />
      <section className={`${card} p-5`}>
        {categories && categories.length > 0 ? (
          <RestaurantForm categories={categories} />
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p>Add a category first, so the restaurant has a cuisine.</p>
            <Link href="/admin/categories" className={btnPrimary}>
              Add a category
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
