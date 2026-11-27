import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton, DishForm } from "@/app/admin/admin-forms";
import { PageTitle, Thumb } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { card } from "@/lib/ui";

export default async function EditDish({ params }: PageProps<"/admin/dishes/[id]">) {
  await requireAdmin(); // also checked in the layout; stops queries running first
  const { id } = await params;
  const dishId = Number(id);
  if (!Number.isSafeInteger(dishId)) notFound();

  const supabase = await createClient();
  const [{ data: dish }, { data: restaurants }] = await Promise.all([
    supabase.from("dishes").select("*").eq("id", dishId).maybeSingle(),
    supabase.from("restaurants").select("id, name").order("name"),
  ]);
  if (!dish) notFound();

  return (
    <>
      <title>{`${dish.title} · Admin`}</title>
      <Link
        href={`/admin/dishes?restaurant=${dish.restaurant_id}`}
        className="text-sm text-muted hover:text-foreground"
      >
        ← Dishes
      </Link>
      <PageTitle title={dish.title}>
        <DeleteButton kind="dish" id={dish.id} name={dish.title} />
      </PageTitle>
      <section className={`${card} flex flex-col gap-5 p-5`}>
        <Thumb bucket="dish-images" path={dish.image_path} size={96} className="rounded-lg" />
        <DishForm dish={dish} restaurants={restaurants ?? []} />
      </section>
    </>
  );
}
