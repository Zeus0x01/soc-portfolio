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
import { certificationSchema, formObject } from "@/lib/cms/validation";

export async function saveCertificationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const parsed = certificationSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid entry." };
  }

  const input = parsed.data;

  try {
    if (input.id?.trim()) {
      const result = await query(
        `
          update certifications
          set name = $1, issuer = $2, year = $3, kind = $4, sort_order = $5
          where id = $6
        `,
        [
          input.name,
          input.issuer,
          input.year,
          input.kind,
          input.sort_order,
          input.id,
        ],
      );
      if (result.rowCount === 0) return { error: "Entry not found." };
    } else {
      await query(
        `
          insert into certifications (name, issuer, year, kind, sort_order)
          values ($1, $2, $3, $4, $5)
        `,
        [input.name, input.issuer, input.year, input.kind, input.sort_order],
      );
    }
  } catch (error) {
    return { error: dbError(error) };
  }

  revalidatePublic();
  redirect("/admin/certifications?saved=1");
}

export async function deleteCertificationAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const id = formString(formData, "id");
  if (!id) redirect("/admin/certifications?error=Missing+entry");

  try {
    await query("delete from certifications where id = $1", [id]);
  } catch (error) {
    redirect(`/admin/certifications?error=${encodeURIComponent(dbError(error))}`);
  }

  revalidatePublic();
  redirect("/admin/certifications?deleted=1");
}
