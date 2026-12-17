import { Prisma, type PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/db";
import { notifyAdmins } from "@/lib/notify";
import { normalizeZambianMsisdn } from "@/lib/phone";

/**
 * Spam-signup detection, shared by the admin Spam cleanup page (preview),
 * the delete actions (which re-check everything server-side so a tampered
 * form can't delete a real customer), and the signup-spike alert.
 */

/** Case-insensitive substrings that only ever show up in bot/scam signups. */
export const SPAM_PATTERNS = ["http", "www", "* * *", ".ru", ".php", "$3000", "MINING7", "BLACK3000"] as const;

export const MAX_NAME_LENGTH = 60;

// Emoji blocks (pictographs, symbols, dingbats, arrows/stars). Kept as plain
// code-point ranges so the exact same set can be matched inside Postgres
// (EMOJI_PG) — the cleanup page filters in the database, so both sides must
// agree on what counts as spam.
const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;
const EMOJI_PG = "[\\U0001F000-\\U0001FAFF\\u2600-\\u27BF\\u2B00-\\u2BFF]";

/**
 * A valid Zambian mobile number, after normalising 0XX / +260 / 260 input
 * (signup stores whatever the user typed). Zambian mobiles are 260 + 9
 * digits starting with 7 or 9 (MTN 96/76, Airtel 97/77, Zamtel 95/75…).
 * Anything with letters, too few/many digits or a foreign country code fails.
 */
export function isValidZambianPhone(phone: string): boolean {
  if (/[^0-9+()\s-]/.test(phone)) return false;
  return /^260[79]\d{8}$/.test(normalizeZambianMsisdn(phone));
}

/** Returns the human-readable reasons a name/phone looks like spam (empty = clean). */
export function spamReasons(user: { fullName: string; phone: string }): string[] {
  const reasons: string[] = [];
  const lowerName = user.fullName.toLowerCase();
  for (const pattern of SPAM_PATTERNS) {
    if (lowerName.includes(pattern.toLowerCase())) reasons.push(`name contains "${pattern}"`);
  }
  const nameLength = [...user.fullName].length; // code points, same as Postgres char_length
  if (nameLength > MAX_NAME_LENGTH) reasons.push(`name is ${nameLength} chars`);
  if (EMOJI_RE.test(user.fullName)) reasons.push("name contains emoji");
  if (!isValidZambianPhone(user.phone)) reasons.push("invalid +260 phone");
  return reasons;
}

export type SpamCandidate = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: Date;
  reasons: string[];
};

type Db = PrismaClient | Prisma.TransactionClient;

const LIKE_PATTERNS = SPAM_PATTERNS.map((p) => `%${p}%`);

/**
 * The spam rules as SQL, mirroring spamReasons() exactly, plus the safety
 * exclusions: only students, and never anyone with a payment (any status),
 * an enrolment (lesson progress only exists under one), a certificate, a
 * subscription or a course they teach. Done in the database so the cleanup
 * page never loads the whole user table into memory — the first version
 * did, and ran out of memory in production.
 */
function spamCandidateWhere(onlyIds?: string[]) {
  return Prisma.sql`
    u."role" = 'student'
    ${onlyIds ? Prisma.sql`AND u."id" = ANY(${onlyIds})` : Prisma.empty}
    AND (
      u."fullName" ILIKE ANY(${LIKE_PATTERNS})
      OR char_length(u."fullName") > ${MAX_NAME_LENGTH}
      OR u."fullName" ~ ${EMOJI_PG}
      OR u."phone" !~ ${"^[0-9+()[:space:]-]+$"}
      OR regexp_replace(u."phone", ${"[^0-9]"}, '', 'g') !~ ${"^(260|0)[79][0-9]{8}$"}
    )
    AND NOT EXISTS (SELECT 1 FROM "Payment" p WHERE p."userId" = u."id")
    AND NOT EXISTS (SELECT 1 FROM "Enrollment" e WHERE e."studentId" = u."id")
    AND NOT EXISTS (SELECT 1 FROM "Certificate" c WHERE c."studentId" = u."id")
    AND NOT EXISTS (SELECT 1 FROM "Subscription" s WHERE s."userId" = u."id")
    AND NOT EXISTS (SELECT 1 FROM "Course" co WHERE co."instructorId" = u."id")
  `;
}

/** How many accounts are currently flagged (cheap: a single COUNT in the database). */
export async function countSpamCandidates(db: Db): Promise<number> {
  const rows = await db.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS n FROM "User" u WHERE ${spamCandidateWhere()}`;
  return rows[0]?.n ?? 0;
}

/** Up to `limit` flagged accounts, newest first — or, with onlyIds, which of those ids are still flagged. */
export async function findSpamCandidates(db: Db, opts: { limit: number; onlyIds?: string[] }) {
  const rows = await db.$queryRaw<Omit<SpamCandidate, "reasons">[]>`
    SELECT u."id", u."fullName", u."email", u."phone", u."createdAt"
    FROM "User" u
    WHERE ${spamCandidateWhere(opts.onlyIds)}
    ORDER BY u."createdAt" DESC
    LIMIT ${opts.limit}`;
  return rows.map((u) => ({ ...u, reasons: spamReasons(u) }));
}

/** Notifications whose message contains any spam pattern. */
export async function countSpamNotifications(db: Db): Promise<number> {
  const rows = await db.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS n FROM "NotificationLog" WHERE "body" ILIKE ANY(${LIKE_PATTERNS})`;
  return rows[0]?.n ?? 0;
}

/**
 * Deletes spam notifications in batches until none are left or the time
 * budget runs out (so a huge backlog can't time out the request). Returns
 * how many were deleted and whether any remain.
 */
export async function deleteSpamNotifications(db: Db, budgetMs = 40_000) {
  const started = Date.now();
  let deleted = 0;
  for (;;) {
    const n = await db.$executeRaw`
      DELETE FROM "NotificationLog" WHERE "id" IN (
        SELECT "id" FROM "NotificationLog" WHERE "body" ILIKE ANY(${LIKE_PATTERNS}) LIMIT 5000
      )`;
    deleted += n;
    if (n === 0) return { deleted, more: false };
    if (Date.now() - started > budgetMs) return { deleted, more: true };
  }
}

/**
 * Deletes users and everything attached to them, in FK-safe order. Used by
 * the single-user delete page and the bulk Spam cleanup. Sessions are
 * stateless JWT cookies, so removing the User row is what logs them out
 * (getCurrentUser returns null for a deleted id). There is no cart table —
 * a pending checkout is a Payment row, removed here too.
 */
export async function purgeUsers(tx: Prisma.TransactionClient, userIds: string[]) {
  if (!userIds.length) return 0;
  const users = await tx.user.findMany({ where: { id: { in: userIds } }, select: { id: true, phone: true } });
  const ids = users.map((u) => u.id);
  if (!ids.length) return 0;
  const phones = users.map((u) => u.phone);

  const enrollmentIds = (await tx.enrollment.findMany({ where: { studentId: { in: ids } }, select: { id: true } })).map(
    (e) => e.id
  );
  const questionIds = (await tx.lessonQuestion.findMany({ where: { studentId: { in: ids } }, select: { id: true } })).map(
    (q) => q.id
  );
  const conversationIds = (await tx.chatConversation.findMany({ where: { userId: { in: ids } }, select: { id: true } })).map(
    (c) => c.id
  );
  const slotIds = (await tx.availabilitySlot.findMany({ where: { instructorId: { in: ids } }, select: { id: true } })).map(
    (s) => s.id
  );

  await tx.lessonAnswer.deleteMany({ where: { OR: [{ authorId: { in: ids } }, { questionId: { in: questionIds } }] } });
  await tx.lessonQuestion.deleteMany({ where: { studentId: { in: ids } } });
  await tx.assignmentSubmission.deleteMany({ where: { studentId: { in: ids } } });
  await tx.quizResponse.deleteMany({ where: { studentId: { in: ids } } });
  await tx.courseReview.deleteMany({ where: { studentId: { in: ids } } });
  await tx.certificate.deleteMany({ where: { studentId: { in: ids } } });
  await tx.courseMessage.deleteMany({
    where: { OR: [{ senderId: { in: ids } }, { enrollmentId: { in: enrollmentIds } }] },
  });
  await tx.lessonProgress.deleteMany({ where: { enrollmentId: { in: enrollmentIds } } });
  await tx.payment.deleteMany({ where: { OR: [{ userId: { in: ids } }, { enrollmentId: { in: enrollmentIds } }] } });
  await tx.enrollment.deleteMany({ where: { id: { in: enrollmentIds } } });
  await tx.consultationBooking.deleteMany({
    where: { OR: [{ studentId: { in: ids } }, { instructorId: { in: ids } }, { slotId: { in: slotIds } }] },
  });
  await tx.availabilitySlot.deleteMany({ where: { id: { in: slotIds } } });
  await tx.chatMessage.deleteMany({ where: { conversationId: { in: conversationIds } } });
  await tx.chatConversation.deleteMany({ where: { id: { in: conversationIds } } });
  await tx.subscription.deleteMany({ where: { userId: { in: ids } } });
  await tx.instructorApplication.deleteMany({ where: { userId: { in: ids } } });
  await tx.notificationLog.deleteMany({ where: { userId: { in: ids } } });
  await tx.referralReward.deleteMany({ where: { referrerId: { in: ids } } });
  await tx.otpCode.deleteMany({ where: { phone: { in: phones } } });
  const { count } = await tx.user.deleteMany({ where: { id: { in: ids } } });
  return count;
}

export const SIGNUP_SPIKE_THRESHOLD = 10;
export const SIGNUP_SPIKE_TEMPLATE = "signup_spike_alert";

/**
 * Called after every signup. If more than SIGNUP_SPIKE_THRESHOLD accounts
 * were created in the last hour, alerts every admin once — further signups
 * in the same hour don't re-alert (checked against the notification log),
 * so a bot wave produces one alert per hour, not one per fake account.
 * Best-effort: a failure here must never block a real signup.
 */
export async function checkSignupSpike() {
  try {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recent = await prisma.user.count({ where: { createdAt: { gte: oneHourAgo } } });
    if (recent <= SIGNUP_SPIKE_THRESHOLD) return;

    const alreadyAlerted = await prisma.notificationLog.findFirst({
      where: { templateName: SIGNUP_SPIKE_TEMPLATE, createdAt: { gte: oneHourAgo } },
      select: { id: true },
    });
    if (alreadyAlerted) return;

    await notifyAdmins({
      templateName: SIGNUP_SPIKE_TEMPLATE,
      body: `Signup spike: ${recent} new accounts in the last hour (alert threshold is ${SIGNUP_SPIKE_THRESHOLD}). This may be a bot attack — review them in Spam cleanup.`,
      linkUrl: "/admin/spam-cleanup",
    });
  } catch (err) {
    console.error("checkSignupSpike failed", err);
  }
}

// ---------------------------------------------------------------------------
// Signup blocking (prevention, applied in signupAction before an account is
// created). Uses the same rules as the cleanup page, so anything the cleanup
// page would flag can no longer be created in the first place.
// ---------------------------------------------------------------------------

/**
 * Hidden "trap" field on the signup form. People never see it; form-filling
 * bots fill in every field they find. Any value here means a bot.
 */
export const HONEYPOT_FIELD = "website";

/** Max accounts one IP address can create per rolling hour. Loose on purpose: offices, campuses and mobile carriers put many real people behind one IP. */
export const MAX_SIGNUPS_PER_IP_PER_HOUR = 3;

/**
 * The visitor's IP as reported by the hosting proxy. Takes the first
 * X-Forwarded-For entry (the original client), falling back to X-Real-IP.
 * Returns null when neither is present (e.g. local dev) — the per-IP limit
 * is then skipped rather than lumping every visitor into one bucket.
 */
export function clientIpFrom(headers: { get(name: string): string | null }): string | null {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headers.get("x-real-ip")?.trim();
  return ip ? ip.slice(0, 64) : null;
}

/**
 * Why a signup with this name/phone should be refused, as a message shown
 * to the person — or null if it's fine. Messages are deliberately plain and
 * don't list the spam patterns, so they help a real student fix a typo
 * without teaching a bot author what to avoid.
 */
export function signupContentError(input: { fullName: string; phone: string }): string | null {
  const reasons = spamReasons(input);
  if (!reasons.length) return null;
  if (reasons.every((r) => r === "invalid +260 phone")) {
    return "Please enter a valid Zambian mobile number, e.g. 0977 123 456 or +260 977 123 456.";
  }
  return `Please enter your real full name (up to ${MAX_NAME_LENGTH} characters, no links or emoji).`;
}

/** True if this IP has already created MAX_SIGNUPS_PER_IP_PER_HOUR accounts in the last hour. */
export async function signupIpLimitReached(ip: string | null): Promise<boolean> {
  if (!ip) return false;
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await prisma.user.count({ where: { signupIp: ip, createdAt: { gte: oneHourAgo } } });
  return recent >= MAX_SIGNUPS_PER_IP_PER_HOUR;
}
