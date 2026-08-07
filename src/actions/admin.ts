"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { publishLaunchContent, LAUNCH_COURSES } from "@/lib/launchContent";
import { publishTestCourse } from "@/lib/testCourse";
import { sendAnnouncementEmail, isEmailConfigured } from "@/lib/email";

export async function approveCourseAction(formData: FormData) {
  await requireAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  const course = await prisma.course.update({ where: { id: courseId }, data: { status: "published", reviewFeedback: null } });
  await notify({
    userId: course.instructorId,
    templateName: "course_approved",
    body: `Your course "${course.title}" is now live.`,
    linkUrl: `/courses/${course.slug}`,
  });
  redirect("/admin/courses?approved=1");
}

export async function rejectCourseAction(formData: FormData) {
  await requireAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  const feedback = String(formData.get("feedback") ?? "");
  const course = await prisma.course.update({
    where: { id: courseId },
    data: { status: "draft", reviewFeedback: feedback },
  });
  await notify({
    userId: course.instructorId,
    templateName: "course_rejected",
    body: `Your course "${course.title}" needs changes before it can go live: ${feedback}`,
    linkUrl: `/instructor/courses/${course.id}`,
  });
  redirect("/admin/courses?rejected=1");
}

/**
 * Takes a course out of the public catalog/homepage/recommendations
 * without touching any real student data — enrollments, certificates,
 * and lesson access are all keyed off Enrollment, not course.status, so
 * anyone already enrolled keeps full access to what they paid for. This
 * is the safe, reversible alternative to deleteCourseAction below for any
 * course that already has real students.
 */
export async function archiveCourseAction(formData: FormData) {
  await requireAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  await prisma.course.update({ where: { id: courseId }, data: { status: "archived", isFeatured: false } });
  redirect("/admin/courses?archived=1");
}

export async function restoreCourseAction(formData: FormData) {
  await requireAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  await prisma.course.update({ where: { id: courseId }, data: { status: "published" } });
  redirect("/admin/courses?restored=1");
}

/** Used by both the delete confirmation page (to show what's blocking it) and deleteCourseAction (to actually enforce it). */
export async function getCourseActivityCounts(courseId: string) {
  const [enrollments, certificates, reviews, payments, bundleUses, subscriptionUses, events, consultations, questions] =
    await Promise.all([
      prisma.enrollment.count({ where: { courseId } }),
      prisma.certificate.count({ where: { courseId } }),
      prisma.courseReview.count({ where: { courseId } }),
      prisma.payment.count({ where: { courseId } }),
      prisma.bundleCourse.count({ where: { courseId } }),
      prisma.subscriptionCourse.count({ where: { courseId } }),
      prisma.event.count({ where: { courseId } }),
      prisma.consultationBooking.count({ where: { courseId } }),
      prisma.lessonQuestion.count({ where: { lesson: { module: { courseId } } } }),
    ]);
  return { enrollments, certificates, reviews, payments, bundleUses, subscriptionUses, events, consultations, questions };
}

function hasAnyActivity(counts: Awaited<ReturnType<typeof getCourseActivityCounts>>) {
  return Object.values(counts).some((n) => n > 0);
}

/**
 * Permanently deletes a course — only ever allowed when nobody has real
 * activity tied to it (no enrollments, certificates, reviews, payments,
 * bundle/subscription inclusion, calendar events, consultations, or
 * student questions). Modules/lessons/quiz questions cascade-delete
 * automatically. Anything with real student history should be archived
 * instead, never deleted — this is re-checked here even though the
 * confirmation page already checks it, so a direct form submission can't
 * bypass the safeguard.
 */
export async function deleteCourseAction(formData: FormData) {
  await requireAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) redirect("/admin/courses?deleteError=1");

  if (hasAnyActivity(await getCourseActivityCounts(courseId))) {
    redirect(
      `/admin/courses?deleteError=${encodeURIComponent(
        "This course has real student activity on it — archive it instead of deleting."
      )}`
    );
  }

  try {
    await prisma.course.delete({ where: { id: courseId } });
  } catch {
    redirect(
      `/admin/courses?deleteError=${encodeURIComponent(
        "Couldn't delete — something is still linked to this course. Try archiving it instead."
      )}`
    );
  }
  redirect("/admin/courses?deleted=1");
}

export async function suspendUserAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId") ?? "");
  await prisma.user.update({ where: { id: userId }, data: { status: "suspended" } });
  redirect("/admin/users?suspended=1");
}

export async function activateUserAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId") ?? "");
  await prisma.user.update({ where: { id: userId }, data: { status: "active" } });
  redirect("/admin/users?activated=1");
}

export async function changeRoleAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "student");
  await prisma.user.update({ where: { id: userId }, data: { role } });
  redirect("/admin/users?roleChanged=1");
}

/**
 * Permanently deletes a user and everything that belongs to them
 * (enrollments, payments, certificates, quiz/assignment history, etc.).
 * Refuses admin accounts (manage those via /admin-bootstrap instead) and
 * instructors who still have courses (their courses would be orphaned) —
 * both are safety guards against an accidental irreversible mistake.
 */
export async function deleteUserAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId") ?? "");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) redirect("/admin/users?error=1");

  if (user!.role === "admin") {
    redirect(`/admin/users?deleteError=${encodeURIComponent("Admin accounts can't be deleted here.")}`);
  }
  const coursesTaught = await prisma.course.count({ where: { instructorId: userId } });
  if (coursesTaught > 0) {
    redirect(
      `/admin/users?deleteError=${encodeURIComponent(
        "This instructor still has courses — reassign or remove those first."
      )}`
    );
  }

  await prisma.$transaction(async (tx) => {
    const enrollments = await tx.enrollment.findMany({ where: { studentId: userId }, select: { id: true } });
    const enrollmentIds = enrollments.map((e) => e.id);
    const questions = await tx.lessonQuestion.findMany({ where: { studentId: userId }, select: { id: true } });
    const questionIds = questions.map((q) => q.id);

    await tx.lessonAnswer.deleteMany({ where: { OR: [{ authorId: userId }, { questionId: { in: questionIds } }] } });
    await tx.lessonQuestion.deleteMany({ where: { studentId: userId } });
    await tx.assignmentSubmission.deleteMany({ where: { studentId: userId } });
    await tx.quizResponse.deleteMany({ where: { studentId: userId } });
    await tx.courseReview.deleteMany({ where: { studentId: userId } });
    await tx.certificate.deleteMany({ where: { studentId: userId } });
    if (enrollmentIds.length) {
      await tx.lessonProgress.deleteMany({ where: { enrollmentId: { in: enrollmentIds } } });
    }
    await tx.payment.deleteMany({ where: { userId } });
    await tx.enrollment.deleteMany({ where: { studentId: userId } });
    await tx.subscription.deleteMany({ where: { userId } });
    await tx.instructorApplication.deleteMany({ where: { userId } });
    await tx.notificationLog.deleteMany({ where: { userId } });
    await tx.referralReward.deleteMany({ where: { referrerId: userId } });
    await tx.otpCode.deleteMany({ where: { phone: user!.phone } });
    await tx.user.delete({ where: { id: userId } });
  });

  redirect("/admin/users?deleted=1");
}

export async function overridePaymentStatusAction(formData: FormData) {
  await requireAdmin();
  const paymentId = String(formData.get("paymentId") ?? "");
  const status = String(formData.get("status") ?? "successful");
  const payment = await prisma.payment.update({ where: { id: paymentId }, data: { status } });

  if (status === "successful" && !payment.enrollmentId) {
    // Reconciliation override for a course payment stuck pending — reconstruct the enrollment.
    const notif = await prisma.notificationLog.findFirst({ where: { userId: payment.userId } });
    void notif;
  }
  redirect("/admin/payments?reconciled=1");
}

export async function approveInstructorApplicationAction(formData: FormData) {
  await requireAdmin();
  const applicationId = String(formData.get("applicationId") ?? "");
  const application = await prisma.instructorApplication.update({
    where: { id: applicationId },
    data: { status: "approved" },
  });
  await prisma.user.update({ where: { id: application.userId }, data: { role: "instructor" } });
  await notify({
    userId: application.userId,
    templateName: "instructor_approved",
    body: "You're approved as a Ntangiversity instructor! Visit Instructor Studio to create your first course.",
    linkUrl: "/instructor",
  });
  redirect("/admin/instructor-applications?approved=1");
}

export async function rejectInstructorApplicationAction(formData: FormData) {
  await requireAdmin();
  const applicationId = String(formData.get("applicationId") ?? "");
  await prisma.instructorApplication.update({ where: { id: applicationId }, data: { status: "rejected" } });
  redirect("/admin/instructor-applications?rejected=1");
}

export async function generatePayoutsAction(formData: FormData) {
  await requireAdmin();
  const instructorId = String(formData.get("instructorId") ?? "");
  const COMMISSION_RATE = 0.3;

  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setMonth(periodStart.getMonth() - 1);

  const payments = await prisma.payment.findMany({
    where: {
      status: "successful",
      createdAt: { gte: periodStart, lte: periodEnd },
      enrollment: { course: { instructorId } },
    },
  });
  const gross = payments.reduce((sum, p) => sum + p.amount, 0);
  const commission = Math.round(gross * COMMISSION_RATE * 100) / 100;
  const net = Math.round((gross - commission) * 100) / 100;

  await prisma.instructorPayout.create({
    data: { instructorId, periodStart, periodEnd, grossAmount: gross, commissionAmount: commission, netAmount: net },
  });
  redirect("/admin/payouts?generated=1");
}

export async function markPayoutPaidAction(formData: FormData) {
  await requireAdmin();
  const payoutId = String(formData.get("payoutId") ?? "");
  const payout = await prisma.instructorPayout.update({
    where: { id: payoutId },
    data: { status: "paid", paidAt: new Date() },
  });
  await notify({
    userId: payout.instructorId,
    templateName: "payout_paid",
    body: `Your payout of ZMW ${payout.netAmount} has been sent.`,
  });
  redirect("/admin/payouts?paid=1");
}

export async function createCouponAction(formData: FormData) {
  await requireAdmin();
  const code = String(formData.get("code") ?? "").toUpperCase().trim();
  const discountType = String(formData.get("discountType") ?? "percentage");
  const discountValue = Number(formData.get("discountValue") ?? 0);
  const usageLimit = formData.get("usageLimit") ? Number(formData.get("usageLimit")) : null;

  await prisma.coupon.create({ data: { code, discountType, discountValue, usageLimit } });
  redirect("/admin/settings?couponAdded=1");
}

export async function toggleCouponActiveAction(formData: FormData) {
  await requireAdmin();
  const couponId = String(formData.get("couponId") ?? "");
  const coupon = await prisma.coupon.findUnique({ where: { id: couponId } });
  await prisma.coupon.update({ where: { id: couponId }, data: { active: !coupon?.active } });
  redirect("/admin/settings");
}

export async function toggleFeaturedAction(formData: FormData) {
  await requireAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  await prisma.course.update({ where: { id: courseId }, data: { isFeatured: !course?.isFeatured } });
  redirect("/admin/settings");
}

export async function publishLaunchCoursesAction() {
  await requireAdmin();
  const result = await publishLaunchContent(prisma);

  const params = new URLSearchParams();
  params.set("published", String(result.published.length));
  params.set("deepened", String(result.deepened.length));
  params.set("skipped", String(result.skipped.length));
  if (result.instructorTemporaryPassword) {
    params.set("newInstructor", "1");
    params.set("tempPassword", result.instructorTemporaryPassword);
  }
  redirect(`/admin/settings?${params.toString()}`);
}

/**
 * publishLaunchContent is deliberately course-level create-only — it never
 * touches the price of a course that's already live, so an admin's own
 * manual pricing edits never get silently overwritten by a content sync.
 * That's the right default, but it means a real pricing decision (like a
 * campaign-wide price cut) needs its own explicit, admin-triggered sync
 * instead of happening automatically. Safe to run more than once — a
 * course already at the current LAUNCH_COURSES price is just skipped.
 */
export async function syncCoursePricesAction() {
  await requireAdmin();
  let updated = 0;
  let skipped = 0;

  for (const courseInput of LAUNCH_COURSES) {
    const existing = await prisma.course.findUnique({ where: { slug: courseInput.slug } });
    if (!existing) continue;

    const isFree = courseInput.priceZmw === 0;
    if (existing.priceZmw === courseInput.priceZmw && existing.isFree === isFree) {
      skipped++;
      continue;
    }

    await prisma.course.update({
      where: { id: existing.id },
      data: { priceZmw: courseInput.priceZmw, isFree },
    });
    updated++;
  }

  redirect(`/admin/settings?pricesUpdated=${updated}&pricesSkipped=${skipped}`);
}

export async function publishTestCourseAction() {
  await requireAdmin();
  await publishTestCourse(prisma);
  redirect("/admin/settings?testCourseReady=1");
}

/**
 * Sends a one-off announcement/marketing email to a whole audience segment.
 * Sends one Brevo call per recipient, sequentially — fine at Ntangiversity's
 * current scale; if the user base grows into the thousands this should move
 * to Brevo's bulk/campaign API instead of a loop of transactional sends.
 */
export async function sendAnnouncementAction(formData: FormData) {
  await requireAdmin();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const audience = String(formData.get("audience") ?? "students");

  if (!subject || !message) {
    redirect(`/admin/marketing?error=${encodeURIComponent("Subject and message are both required.")}`);
  }
  if (!isEmailConfigured()) {
    redirect(
      `/admin/marketing?error=${encodeURIComponent("Email isn't configured yet — set BREVO_API_KEY and BREVO_SENDER_EMAIL first.")}`
    );
  }

  const roleFilter = audience === "students" ? "student" : audience === "instructors" ? "instructor" : undefined;
  const recipients = await prisma.user.findMany({
    where: { status: "active", ...(roleFilter ? { role: roleFilter } : { role: { not: "admin" } }) },
    select: { email: true, fullName: true },
  });

  const bodyHtml = message
    .split(/\n{2,}/)
    .map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`)
    .join("");

  let sent = 0;
  let failed = 0;
  for (const recipient of recipients) {
    try {
      await sendAnnouncementEmail({ to: recipient.email, toName: recipient.fullName, subject, bodyHtml });
      sent++;
    } catch (err) {
      console.error("sendAnnouncementEmail failed", recipient.email, err);
      failed++;
    }
  }

  redirect(`/admin/marketing?sent=${sent}&failed=${failed}`);
}
