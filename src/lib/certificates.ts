import { prisma } from "@/lib/db";
import { getOrderedLessons } from "@/lib/learn";
import { notify } from "@/lib/notify";
import { sendCourseCompletionEmail } from "@/lib/email";

function randomCertNumber() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `NTV-${new Date().getFullYear()}-${out}`;
}

const PASS_THRESHOLD = 70;

/**
 * Call after any progress-affecting action (lesson marked complete, quiz
 * submitted, assignment submitted). Issues a certificate once every lesson
 * in the course is completed and the final lesson's assessment — if it has
 * one — was passed. Idempotent: does nothing if a certificate already exists
 * or the bar isn't cleared yet.
 */
export async function checkAndIssueCertificate(enrollmentId: string) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: { course: true, student: true },
  });
  if (!enrollment) return { issued: false as const };

  const existing = await prisma.certificate.findUnique({ where: { enrollmentId } });
  if (existing) return { issued: false as const, reason: "already_certified" };

  const lessons = await getOrderedLessons(enrollment.courseId);
  if (lessons.length === 0) return { issued: false as const };

  const completedCount = await prisma.lessonProgress.count({
    where: { enrollmentId, status: "completed" },
  });
  if (completedCount < lessons.length) {
    return { issued: false as const, reason: "incomplete", completedCount, total: lessons.length };
  }

  const finalLesson = lessons[lessons.length - 1];
  let score: number | null = null;
  let passed = true;

  if (finalLesson.lessonType === "quiz") {
    const response = await prisma.quizResponse.findFirst({
      where: { lessonId: finalLesson.id, enrollmentId },
      orderBy: { submittedAt: "desc" },
    });
    score = response?.score ?? 0;
    passed = score >= PASS_THRESHOLD;
  } else if (finalLesson.lessonType === "assignment") {
    const submission = await prisma.assignmentSubmission.findFirst({
      where: { lessonId: finalLesson.id, enrollmentId },
      orderBy: { submittedAt: "desc" },
    });
    passed = !!submission;
    score = passed ? 100 : 0;
  }

  if (!passed) {
    return { issued: false as const, reason: "not_passed", score };
  }

  const certificate = await prisma.certificate.create({
    data: {
      studentId: enrollment.studentId,
      courseId: enrollment.courseId,
      enrollmentId,
      certificateNumber: randomCertNumber(),
      gradeOrScore: score ?? undefined,
    },
  });

  await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: { status: "completed", completedAt: new Date() },
  });

  await notify({
    userId: enrollment.studentId,
    templateName: "certificate_issued",
    body: `Congratulations! Your certificate for ${enrollment.course.title} is ready.`,
    linkUrl: `/verify/${certificate.certificateNumber}`,
  });

  try {
    await sendCourseCompletionEmail({
      to: enrollment.student.email,
      toName: enrollment.student.fullName,
      courseTitle: enrollment.course.title,
      certificateNumber: certificate.certificateNumber,
    });
  } catch (err) {
    console.error("sendCourseCompletionEmail failed", err);
  }

  return { issued: true as const, certificate };
}
