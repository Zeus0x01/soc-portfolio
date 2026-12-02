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
  categorySchema,
  formObject,
  resolveSlug,
} from "@/lib/cms/validation";

export async function saveCategoryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const parsed = categorySchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." };
  }

  const input = parsed.data;
  const slug = resolveSlug(input.slug, input.title);
  if (!slug) return { error: "Give the category a slug." };

  try {
    if (input.id?.trim()) {
      const result = await query(
        `
          update categories
          set slug = $1, title = $2, description = $3, accent = $4,
              sort_order = $5
          where id = $6
        `,
        [slug, input.title, input.description, input.accent, input.sort_order, input.id],
      );
      if (result.rowCount === 0) return { error: "Category not found." };
    } else {
      await query(
        `
          insert into categories (slug, title, description, accent, sort_order)
          values ($1, $2, $3, $4, $5)
        `,
        [slug, input.title, input.description, input.accent, input.sort_order],
      );
    }
  } catch (error) {
    return { error: dbError(error) };
  }

  revalidatePublic();
  redirect("/admin/categories?saved=1");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(formData, "id");
  if (!id) redirect("/admin/categories?error=Missing+category");

  const count = await query<{ count: number }>(
    "select count(*)::int as count from posts where category_id = $1",
    [id],
  );

  if ((count.rows[0]?.count ?? 0) > 0) {
    redirect(
      "/admin/categories?error=Move+or+delete+the+posts+in+this+category+first",
    );
  }

  try {
    await query("delete from categories where id = $1", [id]);
  } catch (error) {
    redirect(`/admin/categories?error=${encodeURIComponent(dbError(error))}`);
  }

  revalidatePublic();
  redirect("/admin/categories?deleted=1");
}
