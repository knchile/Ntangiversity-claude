"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function createEventAction(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const startsAt = String(formData.get("startsAt") ?? "");
  const linkUrl = String(formData.get("linkUrl") ?? "").trim() || null;
  const courseId = String(formData.get("courseId") ?? "").trim() || null;

  if (!title || !startsAt) redirect("/admin/events?error=1");

  await prisma.event.create({
    data: { title, description, startsAt: new Date(startsAt), linkUrl, courseId },
  });
  redirect("/admin/events?created=1");
}

export async function deleteEventAction(formData: FormData) {
  await requireAdmin();
  const eventId = String(formData.get("eventId") ?? "");
  await prisma.event.delete({ where: { id: eventId } });
  redirect("/admin/events?deleted=1");
}
