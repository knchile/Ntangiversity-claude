"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { deleteSpamNotifications, findSpamCandidates, purgeUsers } from "@/lib/spam";
import { SPAM_PAGE_SIZE } from "@/lib/spamConfig";

/**
 * Step 2: deletes the accounts the admin ticked (at most one page at a
 * time). Every id is re-checked inside the transaction against the same
 * rules the preview used (still spam-looking, still a student, still no
 * payment/enrolment/progress), so a stale page or a hand-edited form can
 * never delete a real customer.
 */
export async function deleteSpamUsersAction(formData: FormData) {
  await requireAdmin();
  const requested = Array.from(new Set(formData.getAll("userId").map(String).filter(Boolean))).slice(0, SPAM_PAGE_SIZE);
  if (!requested.length) {
    redirect(`/admin/spam-cleanup?error=${encodeURIComponent("Select at least one account to delete.")}`);
  }

  const { deleted, skipped } = await prisma.$transaction(
    async (tx) => {
      const stillEligible = (await findSpamCandidates(tx, { limit: requested.length, onlyIds: requested })).map((c) => c.id);
      const deleted = await purgeUsers(tx, stillEligible);
      return { deleted, skipped: requested.length - deleted };
    },
    { timeout: 50_000, maxWait: 10_000 }
  );

  redirect(`/admin/spam-cleanup?deletedUsers=${deleted}&skipped=${skipped}`);
}

/** Step 3: deletes notifications whose message contains a spam pattern, in batches. */
export async function deleteSpamNotificationsAction() {
  await requireAdmin();
  const { deleted, more } = await deleteSpamNotifications(prisma);
  redirect(`/admin/spam-cleanup?deletedNotifications=${deleted}${more ? "&moreNotifications=1" : ""}`);
}
