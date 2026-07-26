/**
 * Shared payment finalization logic — the single place that turns a
 * "successful" payment into an enrollment/bundle-enrollment/subscription.
 *
 * Used by two callers:
 *  - src/app/api/webhooks/astragate/route.ts (real gateway callback path)
 *  - the simulate*Action functions in src/actions/{checkout,bundles,subscription}.ts
 *    (local-dev fallback when Astragate isn't configured)
 *
 * Both callers only ever call this after independently confirming the
 * payment is actually successful — this module doesn't re-check anything,
 * it just does the DB work. It's written to be safe to call more than once
 * for the same payment (the webhook may fire twice, or a status poll may
 * race a callback): enrollment/subscription writes are idempotent, and
 * notify()/maybeCreditReferral() only fire the first time a payment
 * transitions into "successful".
 */
import { prisma } from "@/lib/db";
import { getFirstLessonId } from "@/lib/learn";
import { notify } from "@/lib/notify";
import { maybeCreditReferral } from "@/lib/referrals";
import type { Payment } from "@prisma/client";

export type FinalizeResult =
  | { kind: "course"; enrollmentId: string; firstLessonId: string | null; courseSlug: string }
  | { kind: "bundle" }
  | { kind: "subscription" }
  | { kind: "not_found" }
  | { kind: "unknown" };

export async function findPaymentByReference(providerReference: string): Promise<Payment | null> {
  return prisma.payment.findUnique({ where: { providerReference } });
}

/**
 * Marks a payment successful (if not already) and applies whatever
 * enrollment/subscription side effect that payment represents. Safe to call
 * more than once — a repeat call re-derives the redirect target without
 * re-sending notifications or re-crediting referrals.
 */
export async function finalizeSuccessfulPayment(paymentId: string): Promise<FinalizeResult> {
  const existing = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!existing) return { kind: "not_found" };

  const alreadyFinalized = existing.status === "successful";
  const payment = alreadyFinalized
    ? existing
    : await prisma.payment.update({ where: { id: paymentId }, data: { status: "successful" } });

  if (payment.bundleId) return finalizeBundle(payment, alreadyFinalized);
  if (payment.isSubscription) return finalizeSubscription(payment, alreadyFinalized);
  if (payment.courseId) return finalizeCourse(payment, alreadyFinalized);
  return { kind: "unknown" };
}

/** Marks a payment failed. Never downgrades a payment that already settled successfully. */
export async function markPaymentFailed(paymentId: string): Promise<void> {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status === "successful") return;
  await prisma.payment.update({ where: { id: paymentId }, data: { status: "failed" } });
}

async function finalizeCourse(payment: Payment, alreadyFinalized: boolean): Promise<FinalizeResult> {
  const course = await prisma.course.findUnique({ where: { id: payment.courseId! } });
  if (!course) return { kind: "not_found" };

  let enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: payment.userId, courseId: payment.courseId! } },
  });
  if (!enrollment) {
    enrollment = await prisma.enrollment.create({
      data: { studentId: payment.userId, courseId: payment.courseId!, source: "purchase", status: "active" },
    });
  }
  if (!payment.enrollmentId) {
    await prisma.payment.update({ where: { id: payment.id }, data: { enrollmentId: enrollment.id } });
  }

  if (!alreadyFinalized) {
    if (payment.couponCode) {
      // Only a confirmed successful payment counts against a coupon's usage
      // limit — an attempt that fails or is abandoned never consumes it.
      const coupon = await prisma.coupon.findUnique({ where: { code: payment.couponCode } });
      if (coupon && (!coupon.usageLimit || coupon.timesUsed < coupon.usageLimit)) {
        await prisma.coupon.update({ where: { code: payment.couponCode }, data: { timesUsed: { increment: 1 } } });
      }
    }
    await notify({
      userId: payment.userId,
      templateName: "payment_successful",
      body: `Payment received for ${course.title}. Receipt: ${payment.providerReference}. You're enrolled!`,
      linkUrl: `/courses/${course.slug}`,
    });
    await maybeCreditReferral(payment.userId);
  }

  const firstLessonId = await getFirstLessonId(payment.courseId!);
  return { kind: "course", enrollmentId: enrollment.id, firstLessonId, courseSlug: course.slug };
}

async function finalizeBundle(payment: Payment, alreadyFinalized: boolean): Promise<FinalizeResult> {
  const bundle = await prisma.bundle.findUnique({
    where: { id: payment.bundleId! },
    include: { courses: { include: { course: true } } },
  });
  if (!bundle) return { kind: "not_found" };

  for (const bc of bundle.courses) {
    const existing = await prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId: payment.userId, courseId: bc.courseId } },
    });
    if (!existing) {
      await prisma.enrollment.create({
        data: { studentId: payment.userId, courseId: bc.courseId, source: "bundle", status: "active" },
      });
    }
  }

  if (!alreadyFinalized) {
    await notify({
      userId: payment.userId,
      templateName: "bundle_purchased",
      body: `You're enrolled in all ${bundle.courses.length} courses in the ${bundle.title} bundle!`,
      linkUrl: "/dashboard",
    });
    await maybeCreditReferral(payment.userId);
  }

  return { kind: "bundle" };
}

async function finalizeSubscription(payment: Payment, alreadyFinalized: boolean): Promise<FinalizeResult> {
  const interval = payment.subscriptionInterval === "annual" ? "annual" : "monthly";
  const periodEnd = new Date();
  periodEnd.setDate(periodEnd.getDate() + (interval === "annual" ? 365 : 30));

  await prisma.subscription.upsert({
    where: { userId: payment.userId },
    create: {
      userId: payment.userId,
      status: "active",
      interval,
      priceZmw: payment.amount,
      currentPeriodEnd: periodEnd,
      providerReference: payment.providerReference,
    },
    update: { status: "active", interval, currentPeriodEnd: periodEnd, providerReference: payment.providerReference },
  });

  if (!alreadyFinalized) {
    await notify({
      userId: payment.userId,
      templateName: "subscription_active",
      body: "Ntangiversity Pro is active! Enjoy unlimited access to every Pro-included course.",
      linkUrl: "/dashboard",
    });
    await maybeCreditReferral(payment.userId);
  }

  return { kind: "subscription" };
}
