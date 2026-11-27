import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileForm } from "@/app/account/profile-form";
import { signOut } from "@/app/auth/actions";
import { PageTitle, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { btnSecondary, card } from "@/lib/ui";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <PageTitle title="Your account" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const user = await requireUser("/account");
  return (
    <>
      <section className={`${card} flex flex-col gap-4 p-6`}>
        <p className="text-sm text-muted">
          Signed in as <span className="font-medium text-foreground">{user.email}</span>
        </p>
        <ProfileForm
          fullName={user.fullName ?? ""}
          phone={user.phone ?? ""}
          address={user.address ?? ""}
        />
      </section>
      <form action={signOut}>
        <button type="submit" className={btnSecondary}>
          Sign out
        </button>
      </form>
    </>
  );
}
