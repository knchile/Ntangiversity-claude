"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { notify } from "@/lib/notify";

const MAX_MESSAGE_LENGTH = 2000;

export async function sendCourseMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const enrollmentId = String(formData.get("enrollmentId") ?? "");
  const body = String(formData.get("body") ?? "").trim().slice(0, MAX_MESSAGE_LENGTH);

  const enrollment = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: { course: true },
  });
  if (!enrollment) redirect("/dashboard");

  const isStudent = enrollment!.studentId === user!.id;
  const isInstructor = enrollment!.course.instructorId === user!.id;
  if (!isStudent && !isInstructor && user!.role !== "admin") redirect("/dashboard");

  if (!body) redirect(`/learn/${enrollmentId}/messages`);

  await prisma.courseMessage.create({ data: { enrollmentId, senderId: user!.id, body } });
  // Mark the other party's prior messages read now that we're actively responding.
  await prisma.courseMessage.updateMany({
    where: { enrollmentId, senderId: { not: user!.id }, readAt: null },
    data: { readAt: new Date() },
  });

  const recipientId = isStudent ? enrollment!.course.instructorId : enrollment!.studentId;
  await notify({
    userId: recipientId,
    templateName: "course_message",
    body: `New message about "${enrollment!.course.title}": ${body.slice(0, 80)}`,
    linkUrl: `/learn/${enrollmentId}/messages`,
  });

  redirect(`/learn/${enrollmentId}/messages`);
}
