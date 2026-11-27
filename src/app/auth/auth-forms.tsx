"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup } from "@/app/auth/actions";
import { FormMessage, SubmitButton } from "@/components/forms";
import { input, label } from "@/lib/ui";

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [state, action] = useActionState(
    login,
    linkError ? { error: "That link is invalid or has expired. Please log in." } : null,
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <label className={label}>
        Email
        <input className={input} name="email" type="email" autoComplete="email" required />
      </label>
      <label className={label}>
        Password
        <input
          className={input}
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
      <p className="text-sm text-muted">
        New here?{" "}
        <Link
          href={`/signup?next=${encodeURIComponent(next)}`}
          className="font-medium text-accent hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignupForm({ next }: { next: string }) {
  const [state, action] = useActionState(signup, null);
  if (state?.ok) {
    return <FormMessage state={state} />;
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <label className={label}>
        Full name
        <input className={input} name="full_name" autoComplete="name" required maxLength={120} />
      </label>
      <label className={label}>
        Email
        <input className={input} name="email" type="email" autoComplete="email" required />
      </label>
      <label className={label}>
        Password
        <input
          className={input}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
        <span className="text-xs font-normal text-muted">At least 8 characters.</span>
      </label>
      <label className={label}>
        Phone <span className="text-xs font-normal text-muted">(optional)</span>
        <input className={input} name="phone" type="tel" autoComplete="tel" maxLength={30} />
      </label>
      <label className={label}>
        Delivery address <span className="text-xs font-normal text-muted">(optional)</span>
        <textarea
          className={input}
          name="address"
          rows={2}
          autoComplete="street-address"
          maxLength={500}
        />
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={`/login?next=${encodeURIComponent(next)}`}
          className="font-medium text-accent hover:underline"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
