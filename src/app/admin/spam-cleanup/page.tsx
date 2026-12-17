import { prisma } from "@/lib/db";
import {
  countSpamCandidates,
  countSpamNotifications,
  findSpamCandidates,
  SPAM_PATTERNS,
  MAX_NAME_LENGTH,
  SIGNUP_SPIKE_THRESHOLD,
} from "@/lib/spam";
import { deleteSpamUsersAction, deleteSpamNotificationsAction } from "@/actions/spam";
import { SelectAllCheckbox, ConfirmSubmitButton } from "@/components/SpamSelectControls";
import { SPAM_PAGE_SIZE } from "@/lib/spamConfig";

export const dynamic = "force-dynamic";
// Bulk deletes run as server actions on this page; give them room beyond the 10–15s default.
export const maxDuration = 60;

const FORM_ID = "spam-users-form";

export default async function SpamCleanupPage({
  searchParams,
}: {
  searchParams: {
    deletedUsers?: string;
    skipped?: string;
    deletedNotifications?: string;
    moreNotifications?: string;
    error?: string;
  };
}) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const [candidates, totalFlagged, spamNotificationCount, signupsLastHour] = await Promise.all([
    findSpamCandidates(prisma, { limit: SPAM_PAGE_SIZE }),
    countSpamCandidates(prisma),
    countSpamNotifications(prisma),
    prisma.user.count({ where: { createdAt: { gte: oneHourAgo } } }),
  ]);

  const banner = (tone: "good" | "crit", text: string) => (
    <div
      className={`border-l-2 px-4 py-3 text-sm ${
        tone === "good" ? "border-[var(--pine)] bg-[var(--pine-soft)]" : "border-[var(--crit)] bg-[var(--copper-soft)]"
      }`}
    >
      {text}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display font-bold text-3xl">Spam cleanup</h1>
        <p className="text-sm text-[var(--ink-soft)] mt-1">
          Flags student accounts whose name contains {SPAM_PATTERNS.map((p) => `"${p}"`).join(", ")}, is longer than{" "}
          {MAX_NAME_LENGTH} characters or contains emoji, or whose phone isn&apos;t a valid +260 mobile number. Accounts
          with any payment, enrolment, lesson progress, certificate, subscription or course are never listed.
        </p>
      </div>

      {searchParams.deletedUsers &&
        banner(
          "good",
          `Deleted ${searchParams.deletedUsers} account(s) and their related records.${
            Number(searchParams.skipped) > 0
              ? ` ${searchParams.skipped} skipped — they no longer match the rules (e.g. they paid or enrolled since the list loaded).`
              : ""
          }`
        )}
      {searchParams.deletedNotifications &&
        banner(
          "good",
          `Deleted ${searchParams.deletedNotifications} notification(s).${
            searchParams.moreNotifications ? " More remain — click the delete button again to continue." : ""
          }`
        )}
      {searchParams.error && banner("crit", searchParams.error)}
      {signupsLastHour > SIGNUP_SPIKE_THRESHOLD &&
        banner("crit", `${signupsLastHour} signups in the last hour — above the alert threshold of ${SIGNUP_SPIKE_THRESHOLD}.`)}

      {/* Step 1 + 2: review and delete accounts */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display font-bold text-xl">
            Suspected spam accounts: <span className="text-[var(--crit)]">{totalFlagged.toLocaleString()}</span>
          </h2>
          {candidates.length > 0 && (
            <ConfirmSubmitButton
              form={FORM_ID}
              message="Permanently delete the selected accounts and all their records? This cannot be undone."
            >
              Delete selected
            </ConfirmSubmitButton>
          )}
        </div>

        {totalFlagged > candidates.length && (
          <p className="text-sm text-[var(--ink-soft)]">
            Showing the newest {candidates.length.toLocaleString()} of {totalFlagged.toLocaleString()}. Delete these and the
            next batch loads automatically.
          </p>
        )}

        {candidates.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">No suspicious accounts found.</p>
        ) : (
          <form id={FORM_ID} action={deleteSpamUsersAction}>
            <div className="border border-[var(--line-strong)] rounded overflow-hidden overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--paper-sunk)]">
                  <tr>
                    <th className="px-3 py-2 w-8">
                      <SelectAllCheckbox formId={FORM_ID} />
                    </th>
                    <th className="text-left px-3 py-2">Name</th>
                    <th className="text-left px-3 py-2">Email</th>
                    <th className="text-left px-3 py-2">Phone</th>
                    <th className="text-left px-3 py-2">Signed up</th>
                    <th className="text-left px-3 py-2">Why flagged</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((u) => (
                    <tr key={u.id} className="border-t border-[var(--line)] align-top">
                      <td className="px-3 py-2">
                        <input type="checkbox" name="userId" value={u.id} aria-label={`Select ${u.id}`} />
                      </td>
                      <td className="px-3 py-2 max-w-xs break-words">{u.fullName}</td>
                      <td className="px-3 py-2 font-mono text-xs break-all">{u.email}</td>
                      <td className="px-3 py-2 font-mono text-xs break-all">{u.phone}</td>
                      <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">
                        {u.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                      </td>
                      <td className="px-3 py-2 text-xs text-[var(--warn)]">{u.reasons.join("; ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex justify-end">
              <ConfirmSubmitButton message="Permanently delete the selected accounts and all their records? This cannot be undone.">
                Delete selected
              </ConfirmSubmitButton>
            </div>
          </form>
        )}
      </section>

      {/* Step 3: notifications */}
      <section className="space-y-3 border-t border-[var(--line-strong)] pt-6">
        <h2 className="font-display font-bold text-xl">
          Spam notifications: <span className="text-[var(--crit)]">{spamNotificationCount}</span>
        </h2>
        <p className="text-sm text-[var(--ink-soft)]">
          Notifications (for any user, including admin signup alerts) whose message contains one of the patterns above.
        </p>
        {spamNotificationCount > 0 && (
          <form action={deleteSpamNotificationsAction}>
            <ConfirmSubmitButton message={`Delete all ${spamNotificationCount} matching notifications?`}>
              Delete {spamNotificationCount} notification{spamNotificationCount === 1 ? "" : "s"}
            </ConfirmSubmitButton>
          </form>
        )}
      </section>
    </div>
  );
}
