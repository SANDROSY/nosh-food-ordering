import { requireAdmin } from "@/lib/auth";
import { CategoryForm, DeleteButton } from "@/app/admin/admin-forms";
import { PageTitle } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { card } from "@/lib/ui";

export default async function AdminCategories() {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const supabase = await createClient();
  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, slug, restaurants(count)")
    .order("name");
  if (error) throw new Error(error.message);

  return (
    <>
      <title>Categories · Admin</title>
      <PageTitle title="Categories" />
      <section className={`${card} p-4`}>
        <CategoryForm />
      </section>
      <ul className={`${card} divide-y divide-line`}>
        {categories.length === 0 && <li className="p-4 text-muted">No categories yet.</li>}
        {categories.map((c) => (
          <li key={c.id} className="flex flex-wrap items-start gap-3 p-4">
            <CategoryForm category={c} />
            <span className="pt-2 text-sm text-muted">
              {c.restaurants[0]?.count ?? 0} restaurants
            </span>
            <DeleteButton kind="category" id={c.id} name={c.name} />
          </li>
        ))}
      </ul>
    </>
  );
}
