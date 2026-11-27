import type { Metadata } from "next";
import { CartView } from "@/components/cart-ui";
import { PageBanner } from "@/components/ui";
import { container } from "@/lib/ui";

export const metadata: Metadata = { title: "Your cart" };

export default function CartPage() {
  return (
    <>
      <PageBanner
        title="Your cart"
        subtitle="Check your dishes, then head to checkout."
        image="/images/banner-pasta.jpg"
      />
      <div className={`${container} py-12`}>
        <CartView />
      </div>
    </>
  );
}
