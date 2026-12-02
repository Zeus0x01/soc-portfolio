"use server";

import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guard";
import { query } from "@/lib/db";
import { getAdminMedia } from "@/lib/cms/admin";
import { dbError, formString } from "@/lib/cms/action-utils";
import { revalidatePublic } from "@/lib/cms/revalidate";
import { BUCKET, s3 } from "@/lib/storage";

export async function updateMediaAltAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(formData, "id");
  const alt = formString(formData, "alt").trim();

  if (!id) redirect("/admin/media?error=Missing+media");

  try {
    await query("update media set alt = $1 where id = $2", [alt, id]);
  } catch (error) {
    redirect(`/admin/media?error=${encodeURIComponent(dbError(error))}`);
  }

  revalidatePublic();
  redirect("/admin/media?saved=1");
}

export async function deleteMediaAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(formData, "id");
  if (!id) redirect("/admin/media?error=Missing+media");

  const media = await getAdminMedia(id);
  if (!media) redirect("/admin/media?error=Media+not+found");

  try {
    await s3.send(
      new DeleteObjectCommand({ Bucket: BUCKET, Key: media.path }),
    );
  } catch (error) {
    const name = (error as { name?: string }).name;
    if (name !== "NoSuchKey" && name !== "NotFound") {
      redirect(`/admin/media?error=${encodeURIComponent(dbError(error))}`);
    }
  }

  try {
    await query("delete from media where id = $1", [id]);
  } catch (error) {
    redirect(`/admin/media?error=${encodeURIComponent(dbError(error))}`);
  }

  revalidatePublic();
  redirect("/admin/media?deleted=1");
}
