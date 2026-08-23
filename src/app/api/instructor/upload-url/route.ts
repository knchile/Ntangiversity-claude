import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isR2Configured, createPresignedUploadUrl } from "@/lib/r2";

// Generous but bounded — a 90-minute course video at reasonable bitrate
// comfortably fits; this is a client-side courtesy check only (a presigned
// PUT URL can't cryptographically enforce a max size), not a security
// boundary. The real boundary is that only an authenticated instructor who
// owns the course (or an admin) can get a presigned URL at all.
const MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB

const ALLOWED_CONTENT_TYPES: Record<"video" | "audio", string[]> = {
  video: ["video/mp4", "video/webm", "video/quicktime"],
  audio: ["audio/mpeg", "audio/mp4", "audio/ogg", "audio/wav"],
};

export async function POST(request: Request) {
  if (!isR2Configured()) {
    return NextResponse.json(
      {
        error:
          "Video hosting isn't configured yet. An admin needs to add the R2_* environment variables — see README 'Setting up video hosting'.",
      },
      { status: 503 }
    );
  }

  const user = await getCurrentUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  let body: { courseId?: string; fileName?: string; contentType?: string; size?: number; kind?: "video" | "audio" };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { courseId, fileName, contentType, size, kind } = body;
  if (!courseId || !fileName || !contentType || !kind) {
    return NextResponse.json({ error: "Missing courseId, fileName, contentType, or kind." }, { status: 400 });
  }
  if (kind !== "video" && kind !== "audio") {
    return NextResponse.json({ error: "kind must be 'video' or 'audio'." }, { status: 400 });
  }

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || (course.instructorId !== user.id && user.role !== "admin")) {
    return NextResponse.json({ error: "Course not found or not yours." }, { status: 403 });
  }

  if (!ALLOWED_CONTENT_TYPES[kind].includes(contentType)) {
    return NextResponse.json(
      { error: `Unsupported file type for ${kind}: ${contentType}. Allowed: ${ALLOWED_CONTENT_TYPES[kind].join(", ")}` },
      { status: 400 }
    );
  }
  if (typeof size === "number" && size > MAX_BYTES) {
    return NextResponse.json({ error: "File is larger than the 2 GB limit." }, { status: 400 });
  }

  const { uploadUrl, publicUrl } = await createPresignedUploadUrl({ courseId, fileName, contentType });
  return NextResponse.json({ uploadUrl, publicUrl });
}
