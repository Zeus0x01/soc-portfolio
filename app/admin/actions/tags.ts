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
import { formObject, resolveSlug, tagSchema } from "@/lib/cms/validation";

export async function saveTagAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const parsed = tagSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid tag." };
  }

  const input = parsed.data;
  const slug = resolveSlug(input.slug, input.name);
  if (!slug) return { error: "Give the tag a slug." };

  try {
    if (input.id?.trim()) {
      const result = await query(
        "update tags set slug = $1, name = $2 where id = $3",
        [slug, input.name, input.id],
      );
      if (result.rowCount === 0) return { error: "Tag not found." };
    } else {
      await query("insert into tags (slug, name) values ($1, $2)", [
        slug,
        input.name,
      ]);
    }
  } catch (error) {
    return { error: dbError(error) };
  }

  revalidatePublic();
  redirect("/admin/tags?saved=1");
}

export async function deleteTagAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(formData, "id");
  if (!id) redirect("/admin/tags?error=Missing+tag");

  const count = await query<{ count: number }>(
    "select count(*)::int as count from post_tags where tag_id = $1",
    [id],
  );

  if ((count.rows[0]?.count ?? 0) > 0) {
    redirect("/admin/tags?error=Remove+this+tag+from+posts+first");
  }

  try {
    await query("delete from tags where id = $1", [id]);
  } catch (error) {
    redirect(`/admin/tags?error=${encodeURIComponent(dbError(error))}`);
  }

  revalidatePublic();
  redirect("/admin/tags?deleted=1");
}
