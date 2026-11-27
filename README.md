# Nosh: online food ordering (Next.js + Supabase)

An online food ordering app: customers browse restaurants, order and track deliveries; admins manage restaurants, menus, users and orders. A full rebuild of an older PHP/MySQL ordering system with a secure, modern stack.

**Status:** storefront, sign-up/login, cart, checkout (cash on delivery + Stripe card payments with webhook and refunds), order tracking and the full admin panel are built. Deployment needs your own Supabase, Stripe and Vercel accounts (steps below).

## Stack

Next.js 16 (App Router, Cache Components, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, RLS, Storage) · Stripe Checkout · Zod

## Features

**Customers:** browse restaurants by cuisine, view menus, cart (saved in the browser), sign up / log in, checkout with cash on delivery or card, order history, live order timeline, cancel a pending order (card payments are refunded automatically), edit profile and saved address.

**Admins** (`/admin`): dashboard (revenue, order counts by status, totals), orders list with status filter, order detail with status updates and a note shown to the customer, restaurants / dishes / categories create-edit-delete with photo upload, users list with block/unblock and admin role.

## Run locally

1. Create a project at supabase.com. Keep the database password somewhere safe.
2. `cp .env.example .env.local`, then fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Project Settings → API Keys).
3. Push the schema and demo data:
   ```sh
   npx supabase login
   npm run db:link     # pick the project; asks for the database password
   npm run db:push     # runs supabase/migrations/* then supabase/seed.sql
   npm run db:images   # uploads supabase/storage/* (restaurant + dish photos)
   ```
4. `npm run dev` and open http://localhost:3000.
5. First admin: sign up in the app, then run `supabase/scripts/promote_admin.sql` in the Supabase SQL editor with that email. Log out and back in, and the **Admin** link appears.

### Card payments (optional, Stripe test mode)

Card payments switch on only when `SUPABASE_SECRET_KEY`, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are all set.

1. In Supabase → Project Settings → API Keys, copy the **secret** key into `SUPABASE_SECRET_KEY`.
2. In Stripe (test mode) → Developers → API keys, copy the **secret** key (`sk_test_...`) into `STRIPE_SECRET_KEY`.
3. Forward webhooks to your machine with the Stripe CLI and copy the `whsec_...` it prints into `STRIPE_WEBHOOK_SECRET`:
   ```sh
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
4. Restart `npm run dev`. Pay with test card `4242 4242 4242 4242`, any future date, any CVC.

## Deploy (Vercel + Supabase + Stripe)

1. Push this repo to GitHub and import it in Vercel (framework: Next.js, root directory: the repo root).
2. Add the environment variables from `.env.example` in Vercel → Settings → Environment Variables. Set `SITE_URL` to your Vercel URL, e.g. `https://your-app.vercel.app`.
3. Supabase → Authentication → URL Configuration: set **Site URL** to the same address and add `https://your-app.vercel.app/auth/confirm` to **Redirect URLs**.
4. Stripe → Developers → Webhooks → Add endpoint: `https://your-app.vercel.app/api/stripe/webhook`, events `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Put its signing secret in `STRIPE_WEBHOOK_SECRET` and redeploy.

## Scripts

| Script                                     | What it does                                                                                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev` / `build` / `start`          | Next.js                                                                                                                                        |
| `npm run typecheck` / `lint` / `format`    | tsc, ESLint, Prettier                                                                                                                          |
| `npm run test:db`                          | Applies migrations + seed to an in-memory Postgres (PGlite) and tests every RLS rule, order and payment function. No Docker or account needed. |
| `npm run db:link` / `db:push` / `db:types` | Supabase CLI: link project, push migrations + seed, generate types                                                                             |
| `npm run db:images`                        | Uploads `supabase/storage/*` into the matching Storage buckets                                                                                 |

## How it fits together

- `src/app/` storefront (`/`, `/restaurants`, `/restaurants/[id]`, `/cart`, `/checkout`, `/orders`, `/account`), auth (`/login`, `/signup`, `/auth/confirm`), admin (`/admin/*`) and the Stripe webhook (`/api/stripe/webhook`).
- Mutations are Server Actions validated with Zod. Every admin action re-checks the role, and RLS enforces it again in the database.
- The cart lives in `localStorage`. At checkout only dish ids and quantities are sent; `place_order()` prices everything from the database.
- Card flow: `place_order` → Stripe Checkout session built from the stored order lines → webhook verifies the signature → `mark_order_paid()` checks the amount against the order. Duplicate payments, amount mismatches and payments for orders cancelled in the meantime are refunded automatically.
- Photos are checked for type, size and real file signature before upload to Supabase Storage.

## Database design

`supabase/migrations/`:

- `…_schema.sql`: enums, `profiles`, `categories`, `restaurants`, `dishes`, `orders`, `order_items`, `order_status_history`. Money is stored in integer cents.
- `…_auth_rls.sql`: `is_admin()`, the signup trigger (always creates a `customer`), a guard so users can't change their own role or status, RLS on every table, automatic status history, and the RPCs `place_order`, `cancel_order`, `set_order_status`.
- `…_storage.sql`: public `restaurant-images` and `dish-images` buckets (2 MB, jpeg/png/webp). Only admins can upload.
- `…_payments_admin.sql`: `admin_dashboard_stats()` (admin only), plus `mark_order_paid()` / `mark_order_refunded()` (service role only, used by the webhook).

## Secrets

Only `NEXT_PUBLIC_*` values reach the browser, and they are safe there because RLS gates everything. The Supabase secret key and Stripe keys are server-only and go in `.env.local` or the host's env settings, never in git.
