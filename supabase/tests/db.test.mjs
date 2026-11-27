// Database security tests: applies the real migrations + seed to an in-process
// Postgres (PGlite) with minimal stubs for Supabase's auth/storage schemas, then
// checks the RLS matrix and order RPCs as anon, customers and an admin.
//
// Run: npm run test:db
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const supabaseDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const db = new PGlite();

// Mirrors what a Supabase project provides before our migrations run.
const SUPABASE_STUBS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb not null default '{}'
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated, service_role;

  create schema storage;
  create table storage.buckets (
    id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id), name text, owner uuid
  );
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated, service_role;
  grant all on storage.objects to anon, authenticated, service_role;

  -- Supabase's default privileges on the public schema (RLS is the real gate).
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

const users = {};

async function createUser(email, meta = {}) {
  const { rows } = await db.query(
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    [email, JSON.stringify(meta)],
  );
  return rows[0].id;
}

/** Run a query as anon (uid = null) or as a signed-in user. */
async function as(uid, sql, params = []) {
  await db.exec(`set role ${uid ? "authenticated" : "anon"}`);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ""]);
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
  }
}

async function rejects(promise, pattern) {
  await assert.rejects(promise, (err) => {
    assert.match(err.message, pattern);
    return true;
  });
}

const item = (dish_id, quantity) => ({ dish_id, quantity });
const placeOrder = (uid, items, address = "1 Test Street") =>
  as(uid, "select public.place_order($1::jsonb, $2) as id", [JSON.stringify(items), address]);

before(async () => {
  await db.exec(SUPABASE_STUBS);
  const migrations = readdirSync(join(supabaseDir, "migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of migrations) {
    await db.exec(readFileSync(join(supabaseDir, "migrations", file), "utf8"));
  }
  await db.exec(readFileSync(join(supabaseDir, "seed.sql"), "utf8"));

  users.alice = await createUser("alice@example.com", { full_name: "Alice", role: "admin" });
  users.bob = await createUser("bob@example.com", { full_name: "Bob" });
  users.admin = await createUser("admin@example.com", { full_name: "Admin" });
  await db.exec(
    await readFileSync(join(supabaseDir, "scripts", "promote_admin.sql"), "utf8").replace(
      "REPLACE_WITH_ADMIN_EMAIL",
      "admin@example.com",
    ),
  );
});

// --- seed & signup -----------------------------------------------------------

test("every seeded image_path has a file in supabase/storage", async () => {
  const { rows } = await db.query(`
    select 'restaurant-images' as bucket, image_path from public.restaurants where image_path is not null
    union all
    select 'dish-images', image_path from public.dishes where image_path is not null`);
  assert.equal(rows.length, 20);
  for (const { bucket, image_path } of rows) {
    assert.ok(
      existsSync(join(supabaseDir, "storage", bucket, image_path)),
      `missing ${bucket}/${image_path}`,
    );
  }
});

test("seeded dish prices are all between $1.00 and $3.00", async () => {
  const { rows } = await db.query(
    "select min(price_cents) lo, max(price_cents) hi from public.dishes",
  );
  assert.deepEqual(rows[0], { lo: 100, hi: 300 });
});

test("seed loads the catalogue and re-running it is a no-op", async () => {
  await db.exec(readFileSync(join(supabaseDir, "seed.sql"), "utf8"));
  const { rows } = await db.query(
    "select (select count(*) from public.categories)::int c, (select count(*) from public.restaurants)::int r, (select count(*) from public.dishes)::int d",
  );
  assert.deepEqual(rows[0], { c: 4, r: 4, d: 16 });
  // identity counters were advanced past the explicit ids
  const next = await db.query(
    "insert into public.categories (name, slug) values ('Thai', 'thai') returning id",
  );
  assert.equal(Number(next.rows[0].id), 5);
  await db.query("delete from public.categories where slug = 'thai'");
});

test("signup creates a customer profile and ignores a 'role' in metadata", async () => {
  const { rows } = await db.query(
    "select email, full_name, role from public.profiles where id = $1",
    [users.alice],
  );
  assert.deepEqual(rows[0], { email: "alice@example.com", full_name: "Alice", role: "customer" });
});

test("promote_admin.sql makes the admin", async () => {
  const { rows } = await db.query("select role from public.profiles where id = $1", [users.admin]);
  assert.equal(rows[0].role, "admin");
});

// --- anon --------------------------------------------------------------------

test("anon can read the catalogue", async () => {
  assert.equal((await as(null, "select * from public.categories")).rows.length, 4);
  assert.equal((await as(null, "select * from public.restaurants")).rows.length, 4);
  assert.equal((await as(null, "select * from public.dishes")).rows.length, 16);
});

test("anon cannot read profiles/orders or write the catalogue or order", async () => {
  await rejects(as(null, "select * from public.profiles"), /permission denied/);
  await rejects(as(null, "select * from public.orders"), /permission denied/);
  await rejects(
    as(null, "insert into public.categories (name, slug) values ('x', 'x')"),
    /permission denied/,
  );
  await rejects(placeOrder(null, [item(1, 1)]), /permission denied/);
});

// --- customers ---------------------------------------------------------------

test("customer sees only their own profile and cannot change role/status", async () => {
  const { rows } = await as(users.alice, "select id from public.profiles");
  assert.deepEqual(
    rows.map((r) => r.id),
    [users.alice],
  );

  await as(users.alice, "update public.profiles set full_name = 'Alice A' where id = $1", [
    users.alice,
  ]);
  await rejects(
    as(users.alice, "update public.profiles set role = 'admin' where id = $1", [users.alice]),
    /not allowed/,
  );
  await rejects(
    as(users.alice, "update public.profiles set status = false where id = $1", [users.alice]),
    /not allowed/,
  );

  const other = await as(
    users.alice,
    "update public.profiles set full_name = 'hacked' where id = $1",
    [users.bob],
  );
  assert.equal(other.affectedRows, 0);
});

test("customer cannot write the catalogue or call admin RPCs", async () => {
  await rejects(
    as(users.alice, "insert into public.categories (name, slug) values ('x', 'x')"),
    /row-level security/,
  );
  const upd = await as(users.alice, "update public.dishes set price_cents = 1 where id = 1");
  assert.equal(upd.affectedRows, 0);
  await rejects(as(users.alice, "select public.set_order_status(1, 'delivered')"), /admin only/);
});

test("place_order prices server-side, merges duplicate lines and logs history", async () => {
  // dish 1 = 200 cents, dish 3 = 275 cents
  const { rows } = await placeOrder(users.alice, [item(1, 2), item(3, 1), item(1, 1)]);
  const orderId = rows[0].id;

  const order = (await as(users.alice, "select * from public.orders where id = $1", [orderId]))
    .rows[0];
  assert.equal(order.subtotal_cents, 200 * 3 + 275);
  assert.equal(order.user_id, users.alice);
  assert.equal(order.status, "pending");

  const lines = (
    await as(
      users.alice,
      "select dish_id, quantity, unit_price_cents from public.order_items where order_id = $1 order by dish_id",
      [orderId],
    )
  ).rows;
  assert.deepEqual(
    lines.map((l) => [Number(l.dish_id), l.quantity, l.unit_price_cents]),
    [
      [1, 3, 200],
      [3, 1, 275],
    ],
  );

  const hist = (
    await as(
      users.alice,
      "select status, note, created_by from public.order_status_history where order_id = $1",
      [orderId],
    )
  ).rows;
  assert.deepEqual(hist, [{ status: "pending", note: "Order placed", created_by: users.alice }]);
});

test("place_order rejects bad input", async () => {
  await rejects(placeOrder(users.alice, []), /non-empty array/);
  await rejects(placeOrder(users.alice, [item(1, 0)]), /quantity between 1 and 99/);
  await rejects(placeOrder(users.alice, [item(1, 100)]), /quantity between 1 and 99/);
  await rejects(placeOrder(users.alice, [item(1, 60), item(1, 60)]), /cannot exceed 99/);
  await rejects(placeOrder(users.alice, [item(1, 1.5)]), /quantity between 1 and 99/);
  await rejects(placeOrder(users.alice, [{ dish_id: "1", quantity: 1 }]), /integer dish_id/);
  await rejects(placeOrder(users.alice, [item(9999, 1)]), /unavailable/);
  await rejects(placeOrder(users.alice, [item(1, 1)], "   "), /delivery address/);
});

test("customers cannot insert orders directly or edit them", async () => {
  await rejects(
    as(
      users.alice,
      "insert into public.orders (user_id, subtotal_cents, delivery_address) values ($1, 1, 'x')",
      [users.alice],
    ),
    /row-level security/,
  );
  const { rows } = await placeOrder(users.alice, [item(2, 1)]);
  const upd = await as(
    users.alice,
    "update public.orders set status = 'delivered', subtotal_cents = 0 where id = $1",
    [rows[0].id],
  );
  assert.equal(upd.affectedRows, 0);
});

test("customers cannot see or cancel each other's orders", async () => {
  const { rows } = await placeOrder(users.alice, [item(5, 1)]);
  const id = rows[0].id;
  assert.equal(
    (await as(users.bob, "select * from public.orders where id = $1", [id])).rows.length,
    0,
  );
  assert.equal(
    (await as(users.bob, "select * from public.order_items where order_id = $1", [id])).rows.length,
    0,
  );
  assert.equal(
    (await as(users.bob, "select * from public.order_status_history where order_id = $1", [id]))
      .rows.length,
    0,
  );
  await rejects(
    as(users.bob, "select public.cancel_order($1)", [id]),
    /can no longer be cancelled/,
  );
});

test("customer can cancel their own pending order once", async () => {
  const { rows } = await placeOrder(users.alice, [item(9, 2)]);
  const id = rows[0].id;
  await as(users.alice, "select public.cancel_order($1)", [id]);
  const order = (await as(users.alice, "select status from public.orders where id = $1", [id]))
    .rows[0];
  assert.equal(order.status, "cancelled");
  await rejects(
    as(users.alice, "select public.cancel_order($1)", [id]),
    /can no longer be cancelled/,
  );
});

// --- admin -------------------------------------------------------------------

test("admin sees everything and status changes are logged with a note", async () => {
  const { rows } = await placeOrder(users.bob, [item(10, 1)]);
  const id = rows[0].id;

  assert.equal((await as(users.admin, "select * from public.profiles")).rows.length, 3);
  await as(users.admin, "select public.set_order_status($1, 'in_process', 'Kitchen is on it')", [
    id,
  ]);

  const hist = (
    await as(
      users.bob,
      "select status, note, created_by from public.order_status_history where order_id = $1 order by id",
      [id],
    )
  ).rows;
  assert.deepEqual(
    hist.map((h) => [h.status, h.note]),
    [
      ["pending", "Order placed"],
      ["in_process", "Kitchen is on it"],
    ],
  );
  assert.equal(hist[1].created_by, users.admin);

  // bob cannot cancel once it is in process
  await rejects(
    as(users.bob, "select public.cancel_order($1)", [id]),
    /can no longer be cancelled/,
  );
});

test("admin can manage the catalogue; inactive restaurants disappear for the public", async () => {
  await as(users.admin, "update public.restaurants set is_active = false where id = 3");
  assert.equal((await as(null, "select * from public.restaurants")).rows.length, 3);
  assert.equal(
    (await as(null, "select * from public.dishes where restaurant_id = 3")).rows.length,
    0,
  );
  assert.equal((await as(users.admin, "select * from public.restaurants")).rows.length, 4);
  await rejects(placeOrder(users.alice, [item(9, 1)]), /unavailable/);
  await as(users.admin, "update public.restaurants set is_active = true where id = 3");

  await as(users.admin, "update public.dishes set is_available = false where id = 4");
  await rejects(placeOrder(users.alice, [item(4, 1)]), /unavailable/);
  await as(users.admin, "update public.dishes set is_available = true where id = 4");
});

test("blocked users cannot order, and a blocked admin loses admin rights", async () => {
  await as(users.admin, "update public.profiles set status = false where id = $1", [users.bob]);
  await rejects(placeOrder(users.bob, [item(1, 1)]), /blocked/);
  await as(users.admin, "update public.profiles set status = true where id = $1", [users.bob]);

  const blockedAdmin = await createUser("admin2@example.com");
  await db.query("update public.profiles set role = 'admin', status = false where id = $1", [
    blockedAdmin,
  ]);
  assert.equal((await as(blockedAdmin, "select public.is_admin() as a")).rows[0].a, false);
});

// --- storage -----------------------------------------------------------------

test("only admins can upload images", async () => {
  await rejects(
    as(
      users.alice,
      "insert into storage.objects (bucket_id, name) values ('dish-images', 'x.jpg')",
    ),
    /row-level security/,
  );
  await as(
    users.admin,
    "insert into storage.objects (bucket_id, name) values ('dish-images', 'x.jpg')",
  );
  const { rows } = await db.query(
    "select public, file_size_limit from storage.buckets order by id",
  );
  assert.deepEqual(
    rows.map((r) => [r.public, Number(r.file_size_limit)]),
    [
      [true, 2097152],
      [true, 2097152],
    ],
  );
});

// --- admin stats & payments ----------------------------------------------------

test("only admins can read dashboard stats", async () => {
  await rejects(as(users.bob, "select public.admin_dashboard_stats()"), /admin only/);
  await rejects(as(null, "select public.admin_dashboard_stats()"), /permission denied/);
  const { rows } = await as(users.admin, "select public.admin_dashboard_stats() as s");
  assert.equal(rows[0].s.restaurants, 4);
  assert.equal(rows[0].s.dishes, 16);
  assert.ok(rows[0].s.orders > 0);
});

/** Run a query as the service role (what the Stripe webhook uses). */
async function asService(sql, params = []) {
  await db.exec("set role service_role");
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec("reset role");
  }
}

test("card payments: only the service role records them, amounts must match", async () => {
  const { rows } = await as(
    users.bob,
    "select public.place_order($1::jsonb, '1 Pay St', 'card') as id",
    [JSON.stringify([item(2, 2)])],
  );
  const id = rows[0].id;
  const total = (await db.query("select subtotal_cents from public.orders where id = $1", [id]))
    .rows[0].subtotal_cents;
  const pay = (session, amount) =>
    asService("select public.mark_order_paid($1, $2, $3) as r", [id, session, amount]);

  await rejects(
    as(users.bob, "select public.mark_order_paid($1, 'cs_x', $2)", [id, total]),
    /permission denied/,
  );
  await rejects(
    as(users.admin, "select public.mark_order_refunded($1)", [id]),
    /permission denied/,
  );

  assert.equal((await pay("cs_1", total + 1)).rows[0].r, "amount_mismatch");
  assert.equal((await pay("cs_1", total)).rows[0].r, "paid");
  assert.equal((await pay("cs_1", total)).rows[0].r, "already_processed");
  assert.equal((await pay("cs_2", total)).rows[0].r, "duplicate");

  await asService("select public.mark_order_refunded($1, 'Refunded: order cancelled')", [id]);
  const order = (
    await as(users.bob, "select payment_status from public.orders where id = $1", [id])
  ).rows[0];
  assert.equal(order.payment_status, "refunded");
  const notes = (
    await as(
      users.bob,
      "select note from public.order_status_history where order_id = $1 order by id",
      [id],
    )
  ).rows.map((r) => r.note);
  assert.deepEqual(notes, ["Order placed", "Card payment received", "Refunded: order cancelled"]);
});

test("a payment that lands after cancellation is flagged for refund", async () => {
  const { rows } = await as(
    users.bob,
    "select public.place_order($1::jsonb, '1 Pay St', 'card') as id",
    [JSON.stringify([item(3, 1)])],
  );
  const id = rows[0].id;
  await as(users.bob, "select public.cancel_order($1)", [id]);
  const total = (await db.query("select subtotal_cents from public.orders where id = $1", [id]))
    .rows[0].subtotal_cents;
  const r = await asService("select public.mark_order_paid($1, 'cs_late', $2) as r", [id, total]);
  assert.equal(r.rows[0].r, "refund_needed");
});
