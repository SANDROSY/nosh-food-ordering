"use client";

import { useActionState } from "react";
import { cancelOrder, payNow } from "@/app/orders/actions";
import { FormMessage, SubmitButton } from "@/components/forms";
import { btnDanger, btnPrimary } from "@/lib/ui";

export function OrderActions({
  orderId,
  canCancel,
  canPay,
}: {
  orderId: number;
  canCancel: boolean;
  canPay: boolean;
}) {
  const [cancelState, cancelAction] = useActionState(cancelOrder.bind(null, orderId), null);
  const [payState, payAction] = useActionState(payNow.bind(null, orderId), null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {canPay && (
          <form action={payAction}>
            <SubmitButton className={btnPrimary} pendingText="Opening Stripe…">
              Pay now
            </SubmitButton>
          </form>
        )}
        {canCancel && (
          <form action={cancelAction}>
            <SubmitButton
              className={btnDanger}
              pendingText="Cancelling…"
              confirmText="Cancel this order?"
            >
              Cancel order
            </SubmitButton>
          </form>
        )}
      </div>
      <FormMessage state={cancelState ?? payState} />
    </div>
  );
}
