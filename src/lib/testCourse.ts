/**
 * A throwaway ZMW 2 course that exists purely to test the real payment
 * flow end-to-end without spending a meaningful amount of money. Not
 * featured, not part of the real catalog content — idempotent like
 * launchContent.ts, safe to trigger more than once from /admin/settings.
 */
import { PrismaClient } from "@prisma/client";

export const TEST_COURSE_SLUG = "payment-test-k2";

export type TestCourseResult = { created: boolean };

export async function publishTestCourse(prisma: PrismaClient): Promise<TestCourseResult> {
  const existing = await prisma.course.findUnique({ where: { slug: TEST_COURSE_SLUG } });
  if (existing) {
    if (existing.status !== "published" || !existing.isInternal) {
      await prisma.course.update({ where: { id: existing.id }, data: { status: "published", isInternal: true } });
    }
    return { created: false };
  }

  const instructor = await prisma.user.findFirst({ where: { role: "instructor" } });
  if (!instructor) {
    throw new Error("No instructor account exists yet — publish the launch courses first.");
  }

  const course = await prisma.course.create({
    data: {
      instructorId: instructor.id,
      title: "Payment Test (ZMW 2)",
      slug: TEST_COURSE_SLUG,
      category: "digital_skills",
      level: "beginner",
      description: "An internal ZMW 2 course used only to test that real mobile money checkout works end-to-end. Not real course content.",
      shortPitch: "Internal use — confirms mobile money checkout is working.",
      learningOutcomes: JSON.stringify(["Confirm the real payment flow completes successfully"]),
      requirements: "None — this is a test course, not real content.",
      thumbnailUrl: "/thumbnails/ai-fundamentals-workplace.svg",
      priceZmw: 2,
      isFree: false,
      status: "published",
      dataSaverAvailable: true,
      totalDurationMinutes: 1,
      isFeatured: false,
      isInternal: true,
    },
  });

  const testModule = await prisma.module.create({
    data: { courseId: course.id, title: "Test", orderIndex: 0 },
  });

  await prisma.lesson.create({
    data: {
      moduleId: testModule.id,
      title: "Payment test successful",
      lessonType: "text",
      contentBody: "If you can see this, your ZMW 2 test payment went through and enrollment worked correctly.",
      orderIndex: 0,
    },
  });

  return { created: true };
}
