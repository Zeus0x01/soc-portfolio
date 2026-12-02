import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { BUCKET, s3 } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Round-trips a throwaway object through Neon Object Storage:
 * put -> get -> delete. Proves the bucket and branch credentials work.
 */
export async function GET() {
  const key = `health/${crypto.randomUUID()}.txt`;
  const body = `storage ok ${new Date().toISOString()}`;
  const startedAt = Date.now();

  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: body,
        ContentType: "text/plain",
      }),
    );

    const object = await s3.send(
      new GetObjectCommand({ Bucket: BUCKET, Key: key }),
    );
    const text = (await object.Body?.transformToString()) ?? "";

    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));

    return NextResponse.json({
      ok: true,
      service: "object-storage",
      bucket: BUCKET,
      roundTripMs: Date.now() - startedAt,
      bytes: text.length,
    });
  } catch (error) {
    console.error("health: object storage unavailable", error);

    return NextResponse.json(
      { ok: false, service: "object-storage", error: "storage unavailable" },
      { status: 503 },
    );
  }
}
