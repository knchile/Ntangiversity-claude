"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { formatDateTime } from "@/lib/format";

async function requireInstructor() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) redirect("/login");
  return user!;
}

export async function addAvailabilitySlotAction(formData: FormData) {
  const user = await requireInstructor();
  const startsAt = String(formData.get("startsAt") ?? "");
  const endsAt = String(formData.get("endsAt") ?? "");
  if (!startsAt || !endsAt) redirect("/instructor/availability?error=1");

  const start = new Date(startsAt);
  const end = new Date(endsAt);
  if (end <= start) redirect("/instructor/availability?error=1");

  await prisma.availabilitySlot.create({ data: { instructorId: user.id, startsAt: start, endsAt: end } });
  redirect("/instructor/availability?added=1");
}

export async function deleteAvailabilitySlotAction(formData: FormData) {
  const user = await requireInstructor();
  const slotId = String(formData.get("slotId") ?? "");
  const slot = await prisma.availabilitySlot.findUnique({ where: { id: slotId } });
  if (!slot || slot.instructorId !== user.id || slot.status !== "open") redirect("/instructor/availability");
  await prisma.availabilitySlot.delete({ where: { id: slotId } });
  redirect("/instructor/availability?removed=1");
}

export async function bookConsultationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const slotId = String(formData.get("slotId") ?? "");
  const enrollmentId = String(formData.get("enrollmentId") ?? "");
  const topic = String(formData.get("topic") ?? "").trim().slice(0, 500);

  const enrollment = await prisma.enrollment.findUnique({ where: { id: enrollmentId }, include: { course: true } });
  if (!enrollment || enrollment.studentId !== user!.id) redirect("/dashboard");

  const slot = await prisma.availabilitySlot.findUnique({ where: { id: slotId } });
  if (!slot || slot.status !== "open" || slot.instructorId !== enrollment.course.instructorId) {
    redirect(`/learn/${enrollmentId}/consultation?error=1`);
  }

  await prisma.$transaction(async (tx) => {
    await tx.availabilitySlot.update({ where: { id: slotId }, data: { status: "booked" } });
    await tx.consultationBooking.create({
      data: {
        slotId,
        studentId: user!.id,
        instructorId: slot!.instructorId,
        courseId: enrollment.courseId,
        topic,
      },
    });
  });

  await notify({
    userId: slot!.instructorId,
    templateName: "consultation_booked",
    body: `${user!.fullName} booked a consultation with you for ${formatDateTime(slot!.startsAt)}.`,
    linkUrl: "/instructor/availability",
  });

  redirect(`/learn/${enrollmentId}/consultation?booked=1`);
}

export async function cancelConsultationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const bookingId = String(formData.get("bookingId") ?? "");
  const booking = await prisma.consultationBooking.findUnique({ where: { id: bookingId } });
  if (!booking) redirect("/dashboard");

  const isStudent = booking.studentId === user!.id;
  const isInstructor = booking.instructorId === user!.id;
  if (!isStudent && !isInstructor && user!.role !== "admin") redirect("/dashboard");

  await prisma.$transaction(async (tx) => {
    await tx.consultationBooking.update({ where: { id: bookingId }, data: { status: "cancelled" } });
    await tx.availabilitySlot.update({ where: { id: booking.slotId }, data: { status: "open" } });
  });

  const otherPartyId = isStudent ? booking.instructorId : booking.studentId;
  await notify({
    userId: otherPartyId,
    templateName: "consultation_cancelled",
    body: `A consultation booking was cancelled.`,
    linkUrl: isStudent ? "/instructor/availability" : "/dashboard",
  });

  redirect(isInstructor ? "/instructor/availability?cancelled=1" : "/dashboard?consultationCancelled=1");
}
