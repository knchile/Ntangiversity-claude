import type { Prisma, PrismaClient } from "@prisma/client";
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

// Extended_Pictographic covers emoji (😀, 🚀, ✅…) without catching normal
// accented letters or punctuation that real Zambian names may contain.
const EMOJI_RE = /\p{Extended_Pictographic}/u;

/**
 * A valid Zambian mobile number, after normalising 0XX / +260 / 260 input
 * (signup stores whatever the user typed). Zambian mobiles are 260 + 9
 * digits starting with 7 or 9 (MTN 96/76, Airtel 97/77, Zamtel 95/75…).
 * Anything with letters, too few/many digits or a foreign country code fails.
 */
export function isValidZambianPhone(phone: string): boolean {
  if (/[^\d+\s\-()]/.test(phone)) return false;
  return /^260[79]\d{8}$/.test(normalizeZambianMsisdn(phone));
}

/** Returns the human-readable reasons a name/phone looks like spam (empty = clean). */
export function spamReasons(user: { fullName: string; phone: string }): string[] {
  const reasons: string[] = [];
  const lowerName = user.fullName.toLowerCase();
  for (const pattern of SPAM_PATTERNS) {
    if (lowerName.includes(pattern.toLowerCase())) reasons.push(`name contains "${pattern}"`);
  }
  if (user.fullName.length > MAX_NAME_LENGTH) reasons.push(`name is ${user.fullName.length} chars`);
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

/**
 * Every account that looks like spam AND has no real activity. Accounts are
 * excluded (never offered for deletion) if they have any payment (any
 * status), any enrolment or lesson progress, a certificate, a subscription, any courses
 * taught, or are admins/instructors.
 */
export async function findSpamCandidates(db: PrismaClient | Prisma.TransactionClient, onlyIds?: string[]) {
  const users = await db.user.findMany({
    where: {
      role: "student",
      ...(onlyIds ? { id: { in: onlyIds } } : {}),
      payments: { none: {} },
      // LessonProgress rows can only exist under an Enrollment, so "no
      // enrolments" also guarantees "no lesson progress".
      enrollments: { none: {} },
      certificates: { none: {} },
      subscription: { is: null },
      coursesTaught: { none: {} },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const candidates: SpamCandidate[] = [];
  for (const u of users) {
    const reasons = spamReasons(u);
    if (reasons.length) {
      candidates.push({ id: u.id, fullName: u.fullName, email: u.email, phone: u.phone, createdAt: u.createdAt, reasons });
    }
  }
  return candidates;
}

/** Prisma filter for notifications whose body contains any spam pattern. */
export const spamNotificationWhere: Prisma.NotificationLogWhereInput = {
  OR: SPAM_PATTERNS.map((p) => ({ body: { contains: p, mode: "insensitive" as const } })),
};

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
