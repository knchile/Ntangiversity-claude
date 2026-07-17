"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { checkAndIssueCertificate } from "@/lib/certificates";

async function assertOwnsEnrollment(enrollmentId: string) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const enrollment = await prisma.enrollment.findUnique({ where: { id: enrollmentId } });
  if (!enrollment || enrollment.studentId !== userId) redirect("/dashboard");
  return enrollment!;
}

export async function markLessonCompleteAction(formData: FormData) {
  const enrollmentId = String(formData.get("enrollmentId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  const positionSeconds = Number(formData.get("positionSeconds") ?? 0);

  const enrollment = await assertOwnsEnrollment(enrollmentId);

  await prisma.lessonProgress.upsert({
    where: { enrollmentId_lessonId: { enrollmentId, lessonId } },
    create: {
      enrollmentId,
      lessonId,
      status: "completed",
      lastPositionSeconds: positionSeconds,
      completedAt: new Date(),
    },
    update: { status: "completed", lastPositionSeconds: positionSeconds, completedAt: new Date() },
  });

  await checkAndIssueCertificate(enrollmentId);
  revalidatePath(`/learn/${enrollmentId}/${lessonId}`);
  redirect(`/learn/${enrollmentId}/${lessonId}?completed=1`);
}

export async function downloadForOfflineAction(formData: FormData) {
  // Marks intent server-side (for the downloads-manager count on the dashboard);
  // the actual on-device save happens client-side via the browser's download.
  const enrollmentId = String(formData.get("enrollmentId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  await assertOwnsEnrollment(enrollmentId);
  redirect(`/learn/${enrollmentId}/${lessonId}?downloaded=1`);
}

export async function postQuestionAction(formData: FormData) {
  const lessonId = String(formData.get("lessonId") ?? "");
  const enrollmentId = String(formData.get("enrollmentId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const userId = await getSessionUserId();
  if (!userId || !body) redirect(`/learn/${enrollmentId}/${lessonId}`);

  await prisma.lessonQuestion.create({ data: { lessonId, studentId: userId!, body } });
  revalidatePath(`/learn/${enrollmentId}/${lessonId}`);
  redirect(`/learn/${enrollmentId}/${lessonId}`);
}

export async function postAnswerAction(formData: FormData) {
  const questionId = String(formData.get("questionId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  const enrollmentId = String(formData.get("enrollmentId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const userId = await getSessionUserId();
  if (!userId || !body) redirect(`/learn/${enrollmentId}/${lessonId}`);

  await prisma.lessonAnswer.create({ data: { questionId, authorId: userId!, body } });
  revalidatePath(`/learn/${enrollmentId}/${lessonId}`);
  redirect(`/learn/${enrollmentId}/${lessonId}`);
}
