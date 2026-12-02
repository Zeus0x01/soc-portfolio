import { S3Client } from "@aws-sdk/client-s3";

const region = process.env.AWS_REGION;
const endpoint = process.env.AWS_ENDPOINT_URL_S3;
const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

if (!region || !endpoint || !accessKeyId || !secretAccessKey) {
  throw new Error(
    "Neon Object Storage env vars are missing. Run `neon env pull`.",
  );
}

export const BUCKET = "uploads";

/**
 * Neon Object Storage speaks the S3 API with path-style addressing only.
 * Credentials, region and endpoint come from the branch's injected AWS_* vars.
 */
export const s3 = new S3Client({
  region,
  endpoint,
  credentials: { accessKeyId, secretAccessKey },
  forcePathStyle: true,
});
