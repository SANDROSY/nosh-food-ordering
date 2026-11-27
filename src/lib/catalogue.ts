import "server-only";
import { RESTAURANT_SUMMARY, type DishSummary, type RestaurantSummary } from "@/components/ui";
import { getPublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

// Storefront reads. Filters on is_active explicitly because admins can see
// inactive rows through RLS, and the storefront should look the same for everyone.

export async function getCategories() {
  if (!getPublicEnv()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id, name, slug").order("name");
  if (error) throw new Error(error.message);
  return data;
}

export async function getRestaurants(categoryId?: number): Promise<RestaurantSummary[]> {
  if (!getPublicEnv()) return [];
  const supabase = await createClient();
  let query = supabase
    .from("restaurants")
    .select(RESTAURANT_SUMMARY)
    .eq("is_active", true)
    .order("name");
  if (categoryId) query = query.eq("category_id", categoryId);
  const { data, error } = await query.overrideTypes<RestaurantSummary[], { merge: false }>();
  if (error) throw new Error(error.message);
  return data;
}

/** A few available dishes from open restaurants, for the home page. */
export async function getPopularDishes(limit = 6): Promise<DishSummary[]> {
  if (!getPublicEnv()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dishes")
    .select(
      "id, title, description, price_cents, image_path, restaurant_id, restaurants!inner(name, is_active)",
    )
    .eq("is_available", true)
    .eq("restaurants.is_active", true)
    .order("price_cents", { ascending: false })
    .limit(limit)
    .overrideTypes<DishSummary[], { merge: false }>();
  if (error) throw new Error(error.message);
  return data;
}

export async function getRestaurantMenu(id: number) {
  if (!getPublicEnv() || !Number.isSafeInteger(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("restaurants")
    .select(
      "id, name, email, phone, url, open_time, close_time, open_days, address, image_path, categories(name), dishes(id, title, description, price_cents, image_path, is_available)",
    )
    .eq("id", id)
    .eq("is_active", true)
    .order("title", { referencedTable: "dishes" })
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
