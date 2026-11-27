import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/app/auth/auth-forms";
import { Skeleton } from "@/components/ui";
import { safeNext } from "@/lib/auth";
import { card } from "@/lib/ui";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <div className={`${card} flex flex-col gap-6 p-6 sm:p-8`}>
        <h1 className="text-2xl font-semibold">Log in</h1>
        <Suspense fallback={<Skeleton className="h-64" />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const sp = await searchParams;
  return <LoginForm next={safeNext(sp.next)} linkError={sp.error === "link"} />;
}
