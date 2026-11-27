import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupForm } from "@/app/auth/auth-forms";
import { Skeleton } from "@/components/ui";
import { safeNext } from "@/lib/auth";
import { card } from "@/lib/ui";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <div className={`${card} flex flex-col gap-6 p-6 sm:p-8`}>
        <h1 className="text-2xl font-semibold">Create your account</h1>
        <Suspense fallback={<Skeleton className="h-96" />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const sp = await searchParams;
  return <SignupForm next={safeNext(sp.next)} />;
}
