import type { Metadata } from "next";
import { CartView } from "@/components/cart-ui";
import { PageTitle } from "@/components/ui";
import { container } from "@/lib/ui";

export const metadata: Metadata = { title: "Your cart" };

export default function CartPage() {
  return (
    <div className={`${container} flex flex-col gap-6 py-10`}>
      <PageTitle title="Your cart" />
      <CartView />
    </div>
  );
}
