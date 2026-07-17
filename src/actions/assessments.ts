"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { checkAndIssueCertificate } from "@/lib/certificates";

const PASS_THRESHOLD = 70;

export async function submitQuizAction(formData: FormData) {
  const lessonId = String(formData.get("lessonId") ?? "");
  const enrollmentId = String(formData.get("enrollmentId") ?? "");
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const questions = await prisma.quizQuestion.findMany({ where: { lessonId }, orderBy: { orderIndex: "asc" } });
  const answers: Record<string, string> = {};
  let correct = 0;
  for (const q of questions) {
    const given = String(formData.get(`q_${q.id}`) ?? "");
    answers[q.id] = given;
    if (given === q.correctAnswer) correct++;
  }
  const score = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  const passed = score >= PASS_THRESHOLD;

  await prisma.quizResponse.create({
    data: {
      lessonId,
      studentId: userId!,
      enrollmentId,
      selectedAnswers: JSON.stringify(answers),
      score,
      passed,
    },
  });

  if (passed) {
    await prisma.lessonProgress.upsert({
      where: { enrollmentId_lessonId: { enrollmentId, lessonId } },
      create: { enrollmentId, lessonId, status: "completed", completedAt: new Date() },
      update: { status: "completed", completedAt: new Date() },
    });
    await checkAndIssueCertificate(enrollmentId);
  }

  redirect(`/learn/${enrollmentId}/${lessonId}?quizScore=${score}&quizPassed=${passed ? 1 : 0}`);
}

export async function submitAssignmentAction(formData: FormData) {
  const lessonId = String(formData.get("lessonId") ?? "");
  const enrollmentId = String(formData.get("enrollmentId") ?? "");
  const textResponse = String(formData.get("textResponse") ?? "").trim();
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  await prisma.assignmentSubmission.create({
    data: { lessonId, studentId: userId!, enrollmentId, textResponse },
  });

  await prisma.lessonProgress.upsert({
    where: { enrollmentId_lessonId: { enrollmentId, lessonId } },
    create: { enrollmentId, lessonId, status: "completed", completedAt: new Date() },
    update: { status: "completed", completedAt: new Date() },
  });
  await checkAndIssueCertificate(enrollmentId);

  redirect(`/learn/${enrollmentId}/${lessonId}?submitted=1`);
}
