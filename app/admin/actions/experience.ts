"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guard";
import { query } from "@/lib/db";
import {
  dbError,
  formString,
  type ActionState,
} from "@/lib/cms/action-utils";
import { revalidatePublic } from "@/lib/cms/revalidate";
import {
  experienceSchema,
  formObject,
  parseLines,
} from "@/lib/cms/validation";

export async function saveExperienceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const parsed = experienceSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid experience." };
  }

  const input = parsed.data;
  const points = parseLines(input.points);

  try {
    if (input.id?.trim()) {
      const result = await query(
        `
          update experience
          set period = $1, role = $2, org = $3, points = $4, sort_order = $5
          where id = $6
        `,
        [input.period, input.role, input.org, points, input.sort_order, input.id],
      );
      if (result.rowCount === 0) return { error: "Experience not found." };
    } else {
      await query(
        `
          insert into experience (period, role, org, points, sort_order)
          values ($1, $2, $3, $4, $5)
        `,
        [input.period, input.role, input.org, points, input.sort_order],
      );
    }
  } catch (error) {
    return { error: dbError(error) };
  }

  revalidatePublic();
  redirect("/admin/experience?saved=1");
}

export async function deleteExperienceAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(formData, "id");
  if (!id) redirect("/admin/experience?error=Missing+item");

  try {
    await query("delete from experience where id = $1", [id]);
  } catch (error) {
    redirect(`/admin/experience?error=${encodeURIComponent(dbError(error))}`);
  }

  revalidatePublic();
  redirect("/admin/experience?deleted=1");
}
