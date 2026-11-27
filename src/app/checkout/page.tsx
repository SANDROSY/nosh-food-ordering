import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/app/checkout/checkout-form";
import { PageBanner, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { paymentsEnabled } from "@/lib/server-env";
import { container } from "@/lib/ui";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <>
      <PageBanner
        title="Checkout"
        subtitle="Where should we bring your food?"
        image="/images/banner-pasta.jpg"
      />
      <div className={`${container} py-12`}>
        <Suspense fallback={<Skeleton className="h-80" />}>
          <Checkout />
        </Suspense>
      </div>
    </>
  );
}

async function Checkout() {
  const user = await requireUser("/checkout");
  return <CheckoutForm defaultAddress={user.address ?? ""} cardEnabled={paymentsEnabled()} />;
}
