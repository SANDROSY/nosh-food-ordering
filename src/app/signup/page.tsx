import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupForm } from "@/app/auth/auth-forms";
import { PageBanner, Skeleton } from "@/components/ui";
import { safeNext } from "@/lib/auth";
import { card } from "@/lib/ui";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <>
      <PageBanner title="Join us" subtitle="Create an account to order from local restaurants." />
      <div className="relative z-10 mx-auto -mt-10 w-full max-w-md px-4 pb-12">
        <div className={`${card} flex animate-fade-up flex-col gap-6 p-6 shadow-2xl sm:p-8`}>
          <h2 className="text-2xl font-bold">Create your account</h2>
          <Suspense fallback={<Skeleton className="h-96" />}>
            <Form searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const sp = await searchParams;
  return <SignupForm next={safeNext(sp.next)} />;
}
