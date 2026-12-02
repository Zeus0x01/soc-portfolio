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
  postReadingMinutes,
  postSchema,
  resolveSlug,
  toIsoOrNull,
} from "@/lib/cms/validation";

export async function savePostAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const parsed = postSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid post." };
  }

  const input = parsed.data;
  const slug = resolveSlug(input.slug, input.title);
  if (!slug) return { error: "Give the post a slug." };

  let publishedAt = toIsoOrNull(input.published_at);
  let scheduledFor = toIsoOrNull(input.scheduled_for);

  if (input.status === "published") {
    publishedAt = publishedAt ?? new Date().toISOString();
    scheduledFor = null;
  } else if (input.status === "scheduled") {
    if (!scheduledFor) {
      return { error: "Choose a date and time for the scheduled post." };
    }
    publishedAt = null;
  } else {
    publishedAt = null;
    scheduledFor = null;
  }

  const readingMinutes = postReadingMinutes(input.body);
  let postId = input.id?.trim() ?? "";

  try {
    if (postId) {
      const result = await query(
        `
          update posts
          set category_id = $1, slug = $2, title = $3, excerpt = $4,
              body = $5, dir = $6, status = $7, published_at = $8,
              scheduled_for = $9, cover_image = $10, seo_title = $11,
              seo_description = $12, reading_minutes = $13
          where id = $14
        `,
        [
          input.category_id,
          slug,
          input.title,
          input.excerpt,
          input.body,
          input.dir,
          input.status,
          publishedAt,
          scheduledFor,
          input.cover_image,
          input.seo_title,
          input.seo_description,
          readingMinutes,
          postId,
        ],
      );

      if (result.rowCount === 0) {
        return { error: "That post no longer exists." };
      }
    } else {
      const result = await query<{ id: string }>(
        `
          insert into posts (
            category_id, slug, title, excerpt, body, dir, status,
            published_at, scheduled_for, cover_image, seo_title,
            seo_description, reading_minutes
          )
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
          returning id
        `,
        [
          input.category_id,
          slug,
          input.title,
          input.excerpt,
          input.body,
          input.dir,
          input.status,
          publishedAt,
          scheduledFor,
          input.cover_image,
          input.seo_title,
          input.seo_description,
          readingMinutes,
        ],
      );

      postId = result.rows[0]?.id ?? "";
      if (!postId) return { error: "The post could not be created." };
    }

    await query("delete from post_tags where post_id = $1", [postId]);

    for (const name of parseCommaList(input.tags)) {
      const tagSlug = resolveSlug(name, name);
      if (!tagSlug) continue;

      const tag = await query<{ id: string }>(
        `
          insert into tags (slug, name)
          values ($1, $2)
          on conflict (slug) do update set name = excluded.name
          returning id
        `,
        [tagSlug, name],
      );

      const tagId = tag.rows[0]?.id;
      if (tagId) {
        await query(
          "insert into post_tags (post_id, tag_id) values ($1, $2) on conflict do nothing",
          [postId, tagId],
        );
      }
    }
  } catch (error) {
    return { error: dbError(error) };
  }

  revalidatePublic();
  redirect(`/admin/posts/${postId}?saved=1`);
}

export async function setPostStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(formData, "id");
  const status = formString(formData, "status");

  if (!id || !["draft", "published", "scheduled"].includes(status)) {
    redirect("/admin/posts?error=Invalid+post+action");
  }

  try {
    if (status === "published") {
      await query(
        "update posts set status = 'published', published_at = coalesce(published_at, now()), scheduled_for = null where id = $1",
        [id],
      );
    } else if (status === "scheduled") {
      await query(
        "update posts set status = 'scheduled', published_at = null, scheduled_for = coalesce(scheduled_for, now()) where id = $1",
        [id],
      );
    } else {
      await query(
        "update posts set status = 'draft', published_at = null, scheduled_for = null where id = $1",
        [id],
      );
    }
  } catch (error) {
    redirect(`/admin/posts?error=${encodeURIComponent(dbError(error))}`);
  }

  revalidatePublic();
  redirect("/admin/posts?updated=1");
}

export async function deletePostAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(formData, "id");
  if (!id) redirect("/admin/posts?error=Missing+post");

  try {
    await query("delete from posts where id = $1", [id]);
  } catch (error) {
    redirect(`/admin/posts?error=${encodeURIComponent(dbError(error))}`);
  }

  revalidatePublic();
  redirect("/admin/posts?deleted=1");
}
