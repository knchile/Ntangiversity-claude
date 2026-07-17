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
