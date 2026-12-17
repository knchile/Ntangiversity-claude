"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { findSpamCandidates, purgeUsers, spamNotificationWhere } from "@/lib/spam";

/**
 * Step 2: deletes the accounts the admin ticked. Every id is re-checked
 * inside the transaction against the same rules the preview used (still
 * spam-looking, still a student, still no payment/enrolment/progress), so
 * a stale page or a hand-edited form can never delete a real customer.
 */
export async function deleteSpamUsersAction(formData: FormData) {
  await requireAdmin();
  const requested = Array.from(new Set(formData.getAll("userId").map(String).filter(Boolean)));
  if (!requested.length) {
    redirect(`/admin/spam-cleanup?error=${encodeURIComponent("Select at least one account to delete.")}`);
  }

  const { deleted, skipped } = await prisma.$transaction(
    async (tx) => {
      const stillEligible = (await findSpamCandidates(tx, requested)).map((c) => c.id);
      const deleted = await purgeUsers(tx, stillEligible);
      return { deleted, skipped: requested.length - deleted };
    },
    { timeout: 60_000 }
  );

  redirect(`/admin/spam-cleanup?deletedUsers=${deleted}&skipped=${skipped}`);
}

/** Step 3: deletes every notification whose message contains a spam pattern. */
export async function deleteSpamNotificationsAction() {
  await requireAdmin();
  const { count } = await prisma.notificationLog.deleteMany({ where: spamNotificationWhere });
  redirect(`/admin/spam-cleanup?deletedNotifications=${count}`);
}
