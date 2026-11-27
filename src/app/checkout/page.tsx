import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/app/checkout/checkout-form";
import { PageTitle, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { paymentsEnabled } from "@/lib/server-env";
import { container } from "@/lib/ui";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <div className={`${container} flex flex-col gap-6 py-10`}>
      <PageTitle title="Checkout" />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Checkout />
      </Suspense>
    </div>
  );
}

async function Checkout() {
  const user = await requireUser("/checkout");
  return <CheckoutForm defaultAddress={user.address ?? ""} cardEnabled={paymentsEnabled()} />;
}
