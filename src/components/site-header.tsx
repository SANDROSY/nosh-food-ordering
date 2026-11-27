import Link from "next/link";
import { Suspense } from "react";
import { CartLink } from "@/components/cart-ui";
import { FooterCredit } from "@/components/developer-credit";
import { site } from "@/config/site";
import { getCurrentUser } from "@/lib/auth";
import { container } from "@/lib/ui";

const navLink =
  "rounded-lg px-2.5 py-1.5 text-[15px] font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2 text-white ${className}`}>
      <span
        aria-hidden
        className="grid size-9 place-items-center rounded-xl bg-accent font-script text-2xl leading-none text-accent-fg shadow-lg shadow-accent/30"
      >
        {site.name.charAt(0)}
      </span>
      <span className="text-xl font-bold tracking-tight">{site.name}</span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/95 backdrop-blur">
      <div className={`${container} flex h-16 items-center gap-2`}>
        <Logo className="mr-3" />
        <Link href="/" className={`${navLink} hidden sm:inline-flex`}>
          Home
        </Link>
        <Link href="/restaurants" className={navLink}>
          Restaurants
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <CartLink />
          <Suspense fallback={<span className="inline-block w-20" />}>
            <UserNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function UserNav() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <Link href="/login" className={navLink}>
          Log in
        </Link>
        <Link
          href="/signup"
          className="hidden rounded-lg bg-accent px-3.5 py-1.5 text-[15px] font-semibold text-accent-fg transition-colors hover:bg-accent-strong sm:inline-flex"
        >
          Sign up
        </Link>
      </>
    );
  }
  return (
    <>
      {user.isAdmin && (
        <Link href="/admin" className={navLink}>
          Admin
        </Link>
      )}
      <Link href="/orders" className={navLink}>
        Orders
      </Link>
      <Link href="/account" className="ml-1 rounded-full" aria-label="Account">
        <span className="grid size-8 place-items-center rounded-full bg-accent text-sm font-semibold uppercase text-accent-fg">
          {(user.fullName || user.email || "?").charAt(0)}
        </span>
      </Link>
    </>
  );
}

const footLink = "text-white/70 transition-colors hover:text-white";

export function SiteFooter() {
  return (
    <footer className="relative mt-20 overflow-hidden bg-ink text-white">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(92,74,199,0.35),transparent_45%),radial-gradient(circle_at_90%_100%,rgba(92,74,199,0.25),transparent_40%)]"
      />
      <div className={`${container} relative grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4`}>
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="text-white/70">{site.tagline}</p>
          <p className="font-script text-2xl text-accent-soft">Bon appétit!</p>
        </div>
        <nav className="flex flex-col gap-2" aria-label="Explore">
          <h3 className="mb-1 text-sm font-bold uppercase tracking-wider text-white/50">Explore</h3>
          <Link href="/restaurants" className={footLink}>
            Restaurants
          </Link>
          <Link href="/cart" className={footLink}>
            Your cart
          </Link>
          <Link href="/orders" className={footLink}>
            Track an order
          </Link>
        </nav>
        <nav className="flex flex-col gap-2" aria-label="Account">
          <h3 className="mb-1 text-sm font-bold uppercase tracking-wider text-white/50">Account</h3>
          <Link href="/login" className={footLink}>
            Log in
          </Link>
          <Link href="/signup" className={footLink}>
            Create an account
          </Link>
          <Link href="/account" className={footLink}>
            Your profile
          </Link>
        </nav>
        <div className="flex flex-col gap-2">
          <h3 className="mb-1 text-sm font-bold uppercase tracking-wider text-white/50">Payment</h3>
          <p className="flex items-center gap-2 font-semibold">
            <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-white/10">
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <rect x="2.5" y="6" width="19" height="12" rx="2" />
                <circle cx="12" cy="12" r="2.5" />
              </svg>
            </span>
            Cash on delivery
          </p>
          <p className="text-sm text-white/60">Pay the driver when your food arrives.</p>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div
          className={`${container} flex flex-wrap items-center justify-between gap-2 py-5 text-sm text-white/50`}
        >
          <span>{site.name} · Food from local restaurants, delivered.</span>
          <FooterCredit />
        </div>
      </div>
    </footer>
  );
}
