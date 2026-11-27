import Link from "next/link";
import { Suspense } from "react";
import { CartLink } from "@/components/cart-ui";
import { site } from "@/config/site";
import { getCurrentUser } from "@/lib/auth";
import { container } from "@/lib/ui";

const navLink = "rounded-lg px-2 py-1.5 text-sm font-medium hover:bg-subtle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-background/90 backdrop-blur">
      <div className={`${container} flex h-14 items-center gap-2`}>
        <Link href="/" className="mr-2 flex items-center gap-2 text-lg font-bold tracking-tight">
          <span
            aria-hidden
            className="grid size-7 place-items-center rounded-lg bg-accent text-sm text-accent-fg"
          >
            {site.name.charAt(0)}
          </span>
          {site.name}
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
          className="hidden rounded-lg bg-foreground px-3 py-1.5 text-sm font-medium text-background sm:inline-flex"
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
      <Link href="/account" className={navLink} aria-label="Account">
        <span className="grid size-7 place-items-center rounded-full bg-subtle text-xs font-semibold uppercase">
          {(user.fullName || user.email || "?").charAt(0)}
        </span>
      </Link>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className={`${container} flex flex-wrap justify-between gap-2 py-6 text-sm text-muted`}>
        <span>
          {site.name} · {site.tagline}
        </span>
        <span>Demo project. Card payments run in Stripe test mode.</span>
      </div>
    </footer>
  );
}
