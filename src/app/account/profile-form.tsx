"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/account/actions";
import { FormMessage, SubmitButton } from "@/components/forms";
import { input, label } from "@/lib/ui";

export function ProfileForm({
  fullName,
  phone,
  address,
}: {
  fullName: string;
  phone: string;
  address: string;
}) {
  const [state, action] = useActionState(updateProfile, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className={label}>
        Full name
        <input
          className={input}
          name="full_name"
          defaultValue={fullName}
          maxLength={120}
          required
        />
      </label>
      <label className={label}>
        Phone
        <input className={input} name="phone" type="tel" defaultValue={phone} maxLength={30} />
      </label>
      <label className={label}>
        Delivery address
        <textarea
          className={input}
          name="address"
          rows={3}
          defaultValue={address}
          maxLength={500}
        />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton>Save changes</SubmitButton>
      </div>
    </form>
  );
}
