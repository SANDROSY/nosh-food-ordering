"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { friendlyError, type FormState } from "@/lib/errors";
import { ORDER_STATUSES } from "@/lib/orders";
import { refundOrderIfPaid } from "@/lib/payments";
import { fileFrom, removeImage, uploadImage, UploadError } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

// Every action re-checks the admin role. RLS enforces it again in the database.
async function adminClient() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!user.isAdmin) throw new Error("Not allowed");
  return { user, supabase: await createClient() };
}

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));
const id = z.coerce.number().int().positive();
const field = (fd: FormData, name: string) => {
  const v = fd.get(name);
  return typeof v === "string" ? v : "";
};

// --- orders ------------------------------------------------------------------

const statusSchema = z.object({
  status: z.enum(ORDER_STATUSES as [string, ...string[]]),
  note: z.string().trim().max(500),
});

export async function setOrderStatus(
  orderId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase } = await adminClient();
  const parsed = statusSchema.safeParse({
    status: field(formData, "status"),
    note: field(formData, "note"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const status = parsed.data.status as (typeof ORDER_STATUSES)[number];

  const { error } = await supabase.rpc("set_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_note: parsed.data.note || null,
  });
  if (error) return { error: friendlyError(error) };

  let refundError = false;
  if (status === "rejected" || status === "cancelled") {
    try {
      await refundOrderIfPaid(orderId, `Refunded: order ${status}`);
    } catch (e) {
      console.error("refund failed", e);
      refundError = true;
    }
  }
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return refundError
    ? { error: "Status saved, but the Stripe refund failed. Refund it from the Stripe dashboard." }
    : { ok: "Status updated." };
}

// --- categories --------------------------------------------------------------

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await adminClient();
  const name = field(formData, "name").trim();
  if (!name || name.length > 80) return { error: "Enter a name (up to 80 characters)." };
  const slug = slugify(name);
  if (!slug) return { error: "Use letters or numbers in the name." };

  const categoryId = field(formData, "id");
  const { error } = categoryId
    ? await supabase.from("categories").update({ name, slug }).eq("id", Number(categoryId))
    : await supabase.from("categories").insert({ name, slug });
  if (error) return { error: friendlyError(error) };
  revalidatePath("/admin/categories");
  return { ok: categoryId ? "Saved." : `Added ${name}.` };
}

export async function deleteCategory(categoryId: number, _prev: FormState): Promise<FormState> {
  const { supabase } = await adminClient();
  const { error } = await supabase.from("categories").delete().eq("id", categoryId);
  if (error) {
    return {
      error:
        error.code === "23503"
          ? "Move or delete the restaurants in this category first."
          : friendlyError(error),
    };
  }
  revalidatePath("/admin/categories");
  return { ok: "Deleted." };
}

// --- restaurants -------------------------------------------------------------

const restaurantSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(120),
  category_id: id,
  email: text(200),
  phone: text(30),
  url: text(200),
  open_time: text(20),
  close_time: text(20),
  open_days: text(40),
  address: text(500),
});

export async function saveRestaurant(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await adminClient();
  const parsed = restaurantSchema.safeParse(
    Object.fromEntries(Object.keys(restaurantSchema.shape).map((k) => [k, field(formData, k)])),
  );
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const values = { ...parsed.data, is_active: formData.get("is_active") === "on" };
  const restaurantId = Number(field(formData, "id")) || null;

  let imagePath: string | undefined;
  const file = fileFrom(formData, "image");
  try {
    if (file) imagePath = await uploadImage(supabase, "restaurant-images", file);
  } catch (e) {
    return { error: e instanceof UploadError ? e.message : "Upload failed." };
  }

  if (restaurantId) {
    const { data: old } = await supabase
      .from("restaurants")
      .select("image_path")
      .eq("id", restaurantId)
      .single();
    const { error } = await supabase
      .from("restaurants")
      .update({ ...values, ...(imagePath ? { image_path: imagePath } : {}) })
      .eq("id", restaurantId);
    if (error) {
      await removeImage(supabase, "restaurant-images", imagePath ?? null); // don't leave an orphan upload
      return { error: friendlyError(error) };
    }
    if (imagePath && old?.image_path)
      await removeImage(supabase, "restaurant-images", old.image_path);
  } else {
    const { error } = await supabase
      .from("restaurants")
      .insert({ ...values, image_path: imagePath ?? null });
    if (error) {
      await removeImage(supabase, "restaurant-images", imagePath ?? null);
      return { error: friendlyError(error) };
    }
  }
  revalidatePath("/admin/restaurants");
  redirect("/admin/restaurants");
}

export async function deleteRestaurant(restaurantId: number, _prev: FormState): Promise<FormState> {
  const { supabase } = await adminClient();
  const { data: r } = await supabase
    .from("restaurants")
    .select("image_path, dishes(image_path)")
    .eq("id", restaurantId)
    .single();
  const { error } = await supabase.from("restaurants").delete().eq("id", restaurantId);
  if (error) return { error: friendlyError(error) };
  // Dishes are deleted by the foreign key cascade; clean up their images too.
  await removeImage(supabase, "restaurant-images", r?.image_path ?? null);
  for (const d of r?.dishes ?? []) await removeImage(supabase, "dish-images", d.image_path);
  revalidatePath("/admin/restaurants");
  redirect("/admin/restaurants");
}

// --- dishes ------------------------------------------------------------------

const dishSchema = z.object({
  title: z.string().trim().min(1, "Enter a name").max(120),
  restaurant_id: id,
  description: text(500),
  price: z
    .string()
    .trim()
    .regex(/^\d{1,5}(\.\d{1,2})?$/, "Enter a price like 4.50"),
});

export async function saveDish(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await adminClient();
  const parsed = dishSchema.safeParse(
    Object.fromEntries(Object.keys(dishSchema.shape).map((k) => [k, field(formData, k)])),
  );
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { price, ...rest } = parsed.data;
  const [whole, frac = ""] = price.split(".");
  const values = {
    ...rest,
    price_cents: Number(whole) * 100 + Number(frac.padEnd(2, "0")), // no float maths
    is_available: formData.get("is_available") === "on",
  };
  const dishId = Number(field(formData, "id")) || null;

  let imagePath: string | undefined;
  const file = fileFrom(formData, "image");
  try {
    if (file) imagePath = await uploadImage(supabase, "dish-images", file);
  } catch (e) {
    return { error: e instanceof UploadError ? e.message : "Upload failed." };
  }

  if (dishId) {
    const { data: old } = await supabase
      .from("dishes")
      .select("image_path")
      .eq("id", dishId)
      .single();
    const { error } = await supabase
      .from("dishes")
      .update({ ...values, ...(imagePath ? { image_path: imagePath } : {}) })
      .eq("id", dishId);
    if (error) {
      await removeImage(supabase, "dish-images", imagePath ?? null); // don't leave an orphan upload
      return { error: friendlyError(error) };
    }
    if (imagePath && old?.image_path) await removeImage(supabase, "dish-images", old.image_path);
  } else {
    const { error } = await supabase
      .from("dishes")
      .insert({ ...values, image_path: imagePath ?? null });
    if (error) {
      await removeImage(supabase, "dish-images", imagePath ?? null);
      return { error: friendlyError(error) };
    }
  }
  revalidatePath("/admin/dishes");
  redirect(`/admin/dishes?restaurant=${values.restaurant_id}`);
}

export async function deleteDish(dishId: number, _prev: FormState): Promise<FormState> {
  const { supabase } = await adminClient();
  const { data: d } = await supabase
    .from("dishes")
    .select("image_path, restaurant_id")
    .eq("id", dishId)
    .single();
  const { error } = await supabase.from("dishes").delete().eq("id", dishId);
  if (error) return { error: friendlyError(error) };
  await removeImage(supabase, "dish-images", d?.image_path ?? null);
  revalidatePath("/admin/dishes");
  redirect(d ? `/admin/dishes?restaurant=${d.restaurant_id}` : "/admin/dishes");
}

// --- users -------------------------------------------------------------------

export async function updateUser(
  userId: string,
  change: { role?: "customer" | "admin"; status?: boolean },
  _prev: FormState,
): Promise<FormState> {
  const { user, supabase } = await adminClient();
  if (userId === user.id) return { error: "You can't change your own role or status." };
  const patch: { role?: "customer" | "admin"; status?: boolean } = {};
  if (change.role === "customer" || change.role === "admin") patch.role = change.role;
  if (typeof change.status === "boolean") patch.status = change.status;

  const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (error) return { error: friendlyError(error) };
  revalidatePath("/admin/users");
  return { ok: "Saved." };
}
