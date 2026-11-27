"use client";

import { useActionState } from "react";
import {
  deleteCategory,
  deleteDish,
  deleteRestaurant,
  saveCategory,
  saveDish,
  saveRestaurant,
  setOrderStatus,
  updateUser,
} from "@/app/admin/actions";
import { FormMessage, SubmitButton } from "@/components/forms";
import type { Tables } from "@/lib/database.types";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/orders";
import { btnDanger, btnPrimary, btnSmall, input, label } from "@/lib/ui";

export function StatusForm({ orderId, current }: { orderId: number; current: OrderStatus }) {
  const [state, action] = useActionState(setOrderStatus.bind(null, orderId), null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className={label}>
        Status
        <select name="status" defaultValue={current} className={input}>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Note for the customer <span className="text-xs font-normal text-muted">(optional)</span>
        <input
          name="note"
          className={input}
          maxLength={500}
          placeholder="e.g. Driver is 10 minutes away"
        />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton>Update status</SubmitButton>
      </div>
    </form>
  );
}

// --- categories --------------------------------------------------------------

export function CategoryForm({ category }: { category?: { id: number; name: string } }) {
  const [state, action] = useActionState(saveCategory, null);
  return (
    <form action={action} className="flex flex-1 flex-col gap-2">
      <div className="flex gap-2">
        {category && <input type="hidden" name="id" value={category.id} />}
        <input
          name="name"
          defaultValue={category?.name}
          placeholder="New category name"
          aria-label="Category name"
          className={input}
          required
          maxLength={80}
        />
        <SubmitButton className={category ? btnSmall : btnPrimary}>
          {category ? "Rename" : "Add"}
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function DeleteButton({
  kind,
  id,
  name,
}: {
  kind: "category" | "restaurant" | "dish";
  id: number;
  name: string;
}) {
  const fn =
    kind === "category" ? deleteCategory : kind === "restaurant" ? deleteRestaurant : deleteDish;
  const [state, action] = useActionState(fn.bind(null, id), null);
  const warning =
    kind === "restaurant" ? `Delete ${name} and all of its dishes?` : `Delete ${name}?`;
  return (
    <form action={action} className="flex flex-col items-end gap-2">
      <SubmitButton
        className={kind === "category" ? btnSmall : btnDanger}
        pendingText="Deleting…"
        confirmText={warning}
      >
        Delete
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

// --- restaurants -------------------------------------------------------------

export function RestaurantForm({
  restaurant,
  categories,
}: {
  restaurant?: Tables<"restaurants">;
  categories: { id: number; name: string }[];
}) {
  const [state, action] = useActionState(saveRestaurant, null);
  const r = restaurant;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {r && <input type="hidden" name="id" value={r.id} />}
      <label className={label}>
        Name
        <input name="name" className={input} defaultValue={r?.name} required maxLength={120} />
      </label>
      <label className={label}>
        Category
        <select name="category_id" className={input} defaultValue={r?.category_id} required>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Email
        <input
          name="email"
          type="email"
          className={input}
          defaultValue={r?.email ?? ""}
          maxLength={200}
        />
      </label>
      <label className={label}>
        Phone
        <input name="phone" className={input} defaultValue={r?.phone ?? ""} maxLength={30} />
      </label>
      <label className={label}>
        Website
        <input name="url" className={input} defaultValue={r?.url ?? ""} maxLength={200} />
      </label>
      <label className={label}>
        Open days
        <input
          name="open_days"
          className={input}
          defaultValue={r?.open_days ?? ""}
          placeholder="Mon-Sat"
          maxLength={40}
        />
      </label>
      <label className={label}>
        Opens
        <input
          name="open_time"
          className={input}
          defaultValue={r?.open_time ?? ""}
          placeholder="9am"
          maxLength={20}
        />
      </label>
      <label className={label}>
        Closes
        <input
          name="close_time"
          className={input}
          defaultValue={r?.close_time ?? ""}
          placeholder="9pm"
          maxLength={20}
        />
      </label>
      <label className={`${label} sm:col-span-2`}>
        Address
        <textarea
          name="address"
          rows={2}
          className={input}
          defaultValue={r?.address ?? ""}
          maxLength={500}
        />
      </label>
      <label className={`${label} sm:col-span-2`}>
        Photo{" "}
        {r?.image_path && (
          <span className="text-xs font-normal text-muted">
            (leave empty to keep the current one)
          </span>
        )}
        <input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={input}
        />
        <span className="text-xs font-normal text-muted">JPEG, PNG or WebP, up to 2 MB.</span>
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="is_active" defaultChecked={r?.is_active ?? true} />
        Visible in the store
      </label>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <FormMessage state={state} />
        <div>
          <SubmitButton>{r ? "Save restaurant" : "Add restaurant"}</SubmitButton>
        </div>
      </div>
    </form>
  );
}

// --- dishes ------------------------------------------------------------------

export function DishForm({
  dish,
  restaurants,
  defaultRestaurant,
}: {
  dish?: Tables<"dishes">;
  restaurants: { id: number; name: string }[];
  defaultRestaurant?: number;
}) {
  const [state, action] = useActionState(saveDish, null);
  const d = dish;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {d && <input type="hidden" name="id" value={d.id} />}
      <label className={label}>
        Name
        <input name="title" className={input} defaultValue={d?.title} required maxLength={120} />
      </label>
      <label className={label}>
        Restaurant
        <select
          name="restaurant_id"
          className={input}
          defaultValue={d?.restaurant_id ?? defaultRestaurant}
          required
        >
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Price (USD)
        <input
          name="price"
          inputMode="decimal"
          pattern="\d{1,5}(\.\d{1,2})?"
          className={input}
          defaultValue={d ? (d.price_cents / 100).toFixed(2) : ""}
          placeholder="4.50"
          required
        />
      </label>
      <label className={`${label} sm:col-span-2`}>
        Description
        <textarea
          name="description"
          rows={2}
          className={input}
          defaultValue={d?.description ?? ""}
          maxLength={500}
        />
      </label>
      <label className={`${label} sm:col-span-2`}>
        Photo{" "}
        {d?.image_path && (
          <span className="text-xs font-normal text-muted">
            (leave empty to keep the current one)
          </span>
        )}
        <input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={input}
        />
        <span className="text-xs font-normal text-muted">JPEG, PNG or WebP, up to 2 MB.</span>
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="is_available" defaultChecked={d?.is_available ?? true} />
        Available to order
      </label>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <FormMessage state={state} />
        <div>
          <SubmitButton>{d ? "Save dish" : "Add dish"}</SubmitButton>
        </div>
      </div>
    </form>
  );
}

// --- users -------------------------------------------------------------------

export function UserActions({
  userId,
  role,
  active,
}: {
  userId: string;
  role: "customer" | "admin";
  active: boolean;
}) {
  const [roleState, roleAction] = useActionState(
    updateUser.bind(null, userId, { role: role === "admin" ? "customer" : "admin" }),
    null,
  );
  const [statusState, statusAction] = useActionState(
    updateUser.bind(null, userId, { status: !active }),
    null,
  );
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <form action={roleAction}>
          <SubmitButton
            className={btnSmall}
            confirmText={
              role === "admin" ? "Remove admin rights?" : "Give this user full admin rights?"
            }
          >
            {role === "admin" ? "Make customer" : "Make admin"}
          </SubmitButton>
        </form>
        <form action={statusAction}>
          <SubmitButton className={btnSmall}>{active ? "Block" : "Unblock"}</SubmitButton>
        </form>
      </div>
      <FormMessage state={roleState?.error ? roleState : statusState?.error ? statusState : null} />
    </div>
  );
}
