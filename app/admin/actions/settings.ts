"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guard";
import { query } from "@/lib/db";
import { dbError, type ActionState } from "@/lib/cms/action-utils";
import { revalidatePublic } from "@/lib/cms/revalidate";
import { formObject, settingsSchema } from "@/lib/cms/validation";

export async function saveSettingsAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const parsed = settingsSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }

  try {
    await query("update site_settings set data = $1::jsonb where id = 1", [
      JSON.stringify(parsed.data),
    ]);
  } catch (error) {
    return { error: dbError(error) };
  }

  revalidatePublic();
  redirect("/admin/settings?saved=1");
}
