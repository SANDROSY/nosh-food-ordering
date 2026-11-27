import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/app/auth/auth-forms";
import { PageBanner, Skeleton } from "@/components/ui";
import { safeNext } from "@/lib/auth";
import { card } from "@/lib/ui";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <PageBanner title="Welcome back" subtitle="Log in to order and track your food." />
      <div className="relative z-10 mx-auto -mt-10 w-full max-w-md px-4 pb-12">
        <div className={`${card} flex animate-fade-up flex-col gap-6 p-6 shadow-2xl sm:p-8`}>
          <h2 className="text-2xl font-bold">Log in</h2>
          <Suspense fallback={<Skeleton className="h-64" />}>
            <Form searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const sp = await searchParams;
  return <LoginForm next={safeNext(sp.next)} linkError={sp.error === "link"} />;
}
