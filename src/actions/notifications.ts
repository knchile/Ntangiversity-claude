"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";

export async function markAllReadAction() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  await prisma.notificationLog.updateMany({
    where: { userId: userId!, readAt: null },
    data: { readAt: new Date() },
  });
  redirect("/notifications");
}
