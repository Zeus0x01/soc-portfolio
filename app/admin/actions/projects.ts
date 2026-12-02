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
  formObject,
  parseCommaList,
  projectSchema,
  resolveSlug,
} from "@/lib/cms/validation";

export async function saveProjectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const parsed = projectSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid project." };
  }

  const input = parsed.data;
  const slug = resolveSlug(input.slug, input.title);
  if (!slug) return { error: "Give the project a slug." };

  const tags = parseCommaList(input.tags);

  try {
    if (input.id?.trim()) {
      const result = await query(
        `
          update projects
          set slug = $1, title = $2, summary = $3, body = $4, tags = $5,
              repo_url = $6, demo_url = $7, image = $8, featured = $9,
              sort_order = $10
          where id = $11
        `,
        [
          slug,
          input.title,
          input.summary,
          input.body,
          tags,
          input.repo_url,
          input.demo_url,
          input.image,
          input.featured,
          input.sort_order,
          input.id,
        ],
      );
      if (result.rowCount === 0) return { error: "Project not found." };
    } else {
      await query(
        `
          insert into projects (
            slug, title, summary, body, tags, repo_url, demo_url, image,
            featured, sort_order
          )
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        `,
        [
          slug,
          input.title,
          input.summary,
          input.body,
          tags,
          input.repo_url,
          input.demo_url,
          input.image,
          input.featured,
          input.sort_order,
        ],
      );
    }
  } catch (error) {
    return { error: dbError(error) };
  }

  revalidatePublic();
  redirect("/admin/projects?saved=1");
}

export async function deleteProjectAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(formData, "id");
  if (!id) redirect("/admin/projects?error=Missing+project");

  try {
    await query("delete from projects where id = $1", [id]);
  } catch (error) {
    redirect(`/admin/projects?error=${encodeURIComponent(dbError(error))}`);
  }

  revalidatePublic();
  redirect("/admin/projects?deleted=1");
}
