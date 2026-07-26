"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { getFirstLessonId } from "@/lib/learn";
import { notify } from "@/lib/notify";

export async function enrollFreeAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const userId = await getSessionUserId();
  if (!userId) redirect(`/login`);

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || course.status !== "published") redirect("/courses");

  let enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: userId!, courseId } },
  });
  if (!enrollment) {
    enrollment = await prisma.enrollment.create({
      data: { studentId: userId!, courseId, source: course!.isFree ? "free" : "admin_grant", status: "active" },
    });
    await notify({
      userId: userId!,
      templateName: "enrollment_confirmed",
      body: `You're enrolled in ${course!.title}! Start learning now.`,
      linkUrl: `/courses/${course!.slug}`,
    });
  }

  const firstLessonId = await getFirstLessonId(courseId);
  if (firstLessonId) redirect(`/learn/${enrollment.id}/${firstLessonId}`);
  redirect("/dashboard");
}

/**
 * Grants access to a Pro-included course for a currently-subscribed
 * student. Enrollment is lazily created the first time they open the
 * course rather than all-at-once when they subscribe, so a course added to
 * Pro later is immediately accessible without a backfill step. Once
 * created, the enrollment persists like any other (same as a one-time
 * purchase) — it isn't revoked if the subscription later lapses.
 */
export async function enrollViaSubscriptionAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const [course, subscription, included] = await Promise.all([
    prisma.course.findUnique({ where: { id: courseId } }),
    prisma.subscription.findUnique({ where: { userId: userId! } }),
    prisma.subscriptionCourse.findUnique({ where: { courseId } }),
  ]);
  if (!course || course.status !== "published") redirect("/courses");
  if (!included) redirect(`/courses/${course.slug}`);

  const hasActiveSubscription = subscription?.status === "active" && subscription.currentPeriodEnd > new Date();
  if (!hasActiveSubscription) redirect("/pro");

  let enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: userId!, courseId } },
  });
  if (!enrollment) {
    enrollment = await prisma.enrollment.create({
      data: { studentId: userId!, courseId, source: "subscription", status: "active" },
    });
    await notify({
      userId: userId!,
      templateName: "enrollment_confirmed",
      body: `You're enrolled in ${course.title} through Ntangiversity Pro! Start learning now.`,
      linkUrl: `/courses/${course.slug}`,
    });
  }

  const firstLessonId = await getFirstLessonId(courseId);
  if (firstLessonId) redirect(`/learn/${enrollment.id}/${firstLessonId}`);
  redirect("/dashboard");
}
