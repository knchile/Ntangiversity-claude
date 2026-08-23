import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Cloudflare R2 (S3-compatible object storage) for lesson video/audio files.
 * R2 has no egress fees, which matters a lot for a video-heavy app — see
 * README "Setting up video hosting" for how to create the bucket and API
 * token this reads from.
 *
 * Uploads go straight from the instructor's browser to R2 via a short-lived
 * presigned PUT URL (see src/app/api/instructor/upload-url/route.ts) — the
 * file never passes through a Vercel function, which matters because
 * Vercel's request body limit (a few MB) would reject anything but a tiny
 * clip if we proxied it.
 */

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME &&
      process.env.R2_PUBLIC_URL_BASE
  );
}

function client() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("R2 is not configured — see README 'Setting up video hosting'.");
  }
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

function sanitizeFileName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/-+/g, "-")
    .slice(-120); // keep it short; the timestamp+random prefix already guarantees uniqueness
}

/**
 * Returns a presigned PUT URL the browser can upload directly to, and the
 * public URL the file will be reachable at afterwards (what gets saved as
 * Lesson.contentUrl / Lesson.lowBandwidthAudioUrl).
 */
export async function createPresignedUploadUrl(opts: {
  courseId: string;
  fileName: string;
  contentType: string;
}): Promise<{ uploadUrl: string; publicUrl: string }> {
  const bucket = process.env.R2_BUCKET_NAME!;
  const publicBase = process.env.R2_PUBLIC_URL_BASE!.replace(/\/$/, "");

  const key = `lessons/${opts.courseId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${sanitizeFileName(
    opts.fileName
  )}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: opts.contentType,
  });

  const uploadUrl = await getSignedUrl(client(), command, { expiresIn: 600 }); // 10 minutes to complete the upload
  const publicUrl = `${publicBase}/${key}`;

  return { uploadUrl, publicUrl };
}
