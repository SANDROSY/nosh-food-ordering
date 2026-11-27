"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { friendlyError, type FormState } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

const blankToNull = (v: string) => (v === "" ? null : v);

const schema = z.object({
  full_name: z.string().trim().min(1, "Enter your name").max(120),
  phone: z.string().trim().max(30).transform(blankToNull),
  address: z.string().trim().max(500).transform(blankToNull),
});

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  const parsed = schema.safeParse({
    full_name: formData.get("full_name") ?? "",
    phone: formData.get("phone") ?? "",
    address: formData.get("address") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  if (error) return { error: friendlyError(error) };
  revalidatePath("/account");
  return { ok: "Saved." };
}
