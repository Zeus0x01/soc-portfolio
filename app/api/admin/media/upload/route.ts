import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import crypto from "node:crypto";
import { isSameOrigin, requireAdminApi } from "@/lib/auth/guard";
import { query } from "@/lib/db";
import { BUCKET, s3 } from "@/lib/storage";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Cross-origin upload blocked." }, { status: 403 });
  }

  const session = await requireAdminApi();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Expected a multipart upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Attach a file." }, { status: 400 });
  }

  if (file.size === 0) {
    return Response.json({ error: "The file is empty." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return Response.json(
      { error: "Files are limited to 10 MB." },
      { status: 413 },
    );
  }

  const extension = EXTENSIONS[file.type];
  if (!extension) {
    return Response.json(
      { error: "Use a PNG, JPEG, WebP, GIF or PDF file." },
      { status: 415 },
    );
  }

  const id = crypto.randomUUID();
  const path = `media/${id}${extension}`;
  const url = `/api/media/${id}`;

  try {
    const bytes = Buffer.from(await file.arrayBuffer());

    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: path,
        Body: bytes,
        ContentType: file.type,
        ContentLength: bytes.length,
      }),
    );

    try {
      await query(
        `
          insert into media (id, path, url, mime, bytes, alt)
          values ($1, $2, $3, $4, $5, '')
        `,
        [id, path, url, file.type, bytes.length],
      );
    } catch (error) {
      // Do not leave an orphan object if the metadata insert fails.
      await s3
        .send(new DeleteObjectCommand({ Bucket: BUCKET, Key: path }))
        .catch(() => undefined);
      throw error;
    }

    return Response.json({
      id,
      url,
      path,
      mime: file.type,
      bytes: bytes.length,
      alt: "",
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "The upload failed." }, { status: 500 });
  }
}
