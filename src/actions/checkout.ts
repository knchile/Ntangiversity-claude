"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { randomReferenceCode } from "@/lib/auth";
import { computeDiscountedPrice } from "@/lib/payments";
import { getFirstLessonId } from "@/lib/learn";
import { notify } from "@/lib/notify";
import { maybeCreditReferral } from "@/lib/referrals";

const METHOD_PREFIX: Record<string, string> = {
  mtn_momo: "MOMO",
  airtel_money: "AIRTEL",
  card: "CARD",
  bank_transfer: "BANK",
};

export async function initiatePaymentAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const paymentMethod = String(formData.get("paymentMethod") ?? "mtn_momo");
  const momoPhone = String(formData.get("momoPhone") ?? "");
  const couponCode = String(formData.get("couponCode") ?? "").trim() || null;

  const userId = await getSessionUserId();
  if (!userId) redirect(`/login`);

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || course.status !== "published") redirect("/courses");

  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: userId!, courseId } },
  });
  if (existing) {
    const firstLessonId = await getFirstLessonId(courseId);
    redirect(`/learn/${existing.id}/${firstLessonId}`);
  }

  const { amount, coupon } = await computeDiscountedPrice(course!.priceZmw, couponCode);
  if (coupon) {
    await prisma.coupon.update({ where: { code: coupon.code }, data: { timesUsed: { increment: 1 } } });
  }

  const payment = await prisma.payment.create({
    data: {
      userId: userId!,
      amount,
      currency: "ZMW",
      paymentMethod,
      providerReference: randomReferenceCode(METHOD_PREFIX[paymentMethod] ?? "PAY"),
      status: "pending",
      couponCode: coupon?.code,
    },
  });

  redirect(`/checkout/${courseId}/pending?paymentId=${payment.id}&phone=${encodeURIComponent(momoPhone)}`);
}

/**
 * Stands in for the mobile money provider's confirmation webhook. In
 * production, MTN/Airtel (via an aggregator like Flutterwave/DPO) call an
 * endpoint here with the provider_reference once the customer approves the
 * USSD/push prompt on their phone — this same finalize logic runs either way.
 */
export async function simulateApprovalAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  const courseId = String(formData.get("courseId") ?? "");

  const payment = await prisma.payment.update({ where: { id: paymentId }, data: { status: "successful" } });
  const course = await prisma.course.findUnique({ where: { id: courseId } });

  let enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: payment.userId, courseId } },
  });
  if (!enrollment) {
    enrollment = await prisma.enrollment.create({
      data: { studentId: payment.userId, courseId, source: "purchase", status: "active" },
    });
  }
  await prisma.payment.update({ where: { id: paymentId }, data: { enrollmentId: enrollment.id } });

  await notify({
    userId: payment.userId,
    templateName: "payment_successful",
    body: `Payment received for ${course?.title}. Receipt: ${payment.providerReference}. You're enrolled!`,
    linkUrl: `/courses/${course?.slug}`,
  });
  await maybeCreditReferral(payment.userId);

  const firstLessonId = await getFirstLessonId(courseId);
  redirect(`/learn/${enrollment.id}/${firstLessonId}?justEnrolled=1`);
}

export async function simulateFailureAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  const courseId = String(formData.get("courseId") ?? "");
  await prisma.payment.update({ where: { id: paymentId }, data: { status: "failed" } });
  redirect(`/checkout/${courseId}?failed=1`);
}
