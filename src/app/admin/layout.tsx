import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { container } from "@/lib/ui";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" } };

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/restaurants", label: "Restaurants" },
  { href: "/admin/dishes", label: "Dishes" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/users", label: "Users" },
] as const;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className={`${container} flex flex-col gap-6 py-8 md:flex-row`}>
      <nav
        aria-label="Admin"
        className="flex gap-1 overflow-x-auto md:w-48 md:shrink-0 md:flex-col"
      >
        <p className="hidden px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-muted md:block">
          Admin
        </p>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium hover:bg-subtle"
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <Suspense fallback={<Skeleton className="h-96" />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </div>
    </div>
  );
}

/** Renders the admin page only for active admins; everyone else gets a 404. */
async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
