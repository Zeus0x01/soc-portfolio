import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getAdminMedia } from "@/lib/cms/admin";
import { BUCKET, s3 } from "@/lib/storage";

export const runtime = "nodejs";

/**
 * Private bucket, public images: the bytes are proxied through the app so the
 * URL is stable and no presigned link leaks into the rendered markdown.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return new Response("Not found", { status: 404 });
  }

  const media = await getAdminMedia(id);
  if (!media) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const object = await s3.send(
      new GetObjectCommand({ Bucket: BUCKET, Key: media.path }),
    );

    const body = object.Body as
      | { transformToWebStream: () => ReadableStream }
      | undefined;

    if (!body) {
      return new Response("Not found", { status: 404 });
    }

    return new Response(body.transformToWebStream(), {
      headers: {
        "content-type": media.mime,
        "content-length": String(media.bytes),
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
