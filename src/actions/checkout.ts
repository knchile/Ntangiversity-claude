"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { randomReferenceCode } from "@/lib/auth";
import { computeDiscountedPrice } from "@/lib/payments";
import { getFirstLessonId } from "@/lib/learn";
import { isAstragateConfigured, initiateCollection, createCheckoutSession } from "@/lib/astragate";
import { finalizeSuccessfulPayment, markPaymentFailed } from "@/lib/paymentFinalize";

const METHOD_PREFIX: Record<string, string> = {
  mtn_momo: "MOMO",
  airtel_money: "AIRTEL",
  zamtel_money: "ZAMTEL",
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

  if (paymentMethod !== "card" && !momoPhone.trim()) redirect(`/checkout/${courseId}?failed=1`);

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || course.status !== "published") redirect("/courses");

  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: userId!, courseId } },
  });
  if (existing) {
    const firstLessonId = await getFirstLessonId(courseId);
    redirect(`/learn/${existing.id}/${firstLessonId}`);
  }

  // Note: a coupon's usage-limit check here reflects only CONFIRMED
  // redemptions (see finalizeSuccessfulPayment) — a failed or abandoned
  // attempt never consumes it, so a retry with the same code still gets
  // the discount instead of silently reverting to full price.
  const { amount, coupon } = await computeDiscountedPrice(course!.priceZmw, couponCode);

  const payment = await prisma.payment.create({
    data: {
      userId: userId!,
      amount,
      currency: "ZMW",
      paymentMethod,
      providerReference: randomReferenceCode(METHOD_PREFIX[paymentMethod] ?? "PAY"),
      status: "pending",
      couponCode: coupon?.code,
      courseId,
    },
  });

  // A coupon can discount a course all the way to ZMW 0 — there's nothing
  // left for a mobile money gateway to actually collect, and Astragate
  // rejects a zero-amount request outright, which surfaced as "payment
  // didn't go through" for a 100%-off code. Skip the gateway entirely and
  // finalize straight to enrollment, same as the dev-mode simulated
  // approval already does.
  if (amount <= 0) {
    const result = await finalizeSuccessfulPayment(payment.id);
    if (result.kind !== "course") redirect(`/checkout/${courseId}?failed=1`);
    redirect(`/learn/${result.enrollmentId}/${result.firstLessonId}?justEnrolled=1&value=${amount}`);
  }

  if (paymentMethod === "card") {
    if (isAstragateConfigured()) {
      const user = await prisma.user.findUnique({ where: { id: userId! } });
      const session = await createCheckoutSession({
        amount,
        correlatorId: payment.providerReference,
        description: `Ntangiversity — ${course!.title}`,
        customerName: user?.fullName,
        customerEmail: user?.email,
        customerPhone: user?.phone,
      });
      if (!session.ok) {
        await markPaymentFailed(payment.id);
        redirect(`/checkout/${courseId}?failed=1`);
      }
      redirect(session.redirectUrl);
    }
    // Not configured locally — same dev fallback as mobile money, just
    // without a phone number to display.
    redirect(`/checkout/${courseId}/pending?paymentId=${payment.id}`);
  }

  if (isAstragateConfigured()) {
    const result = await initiateCollection({
      accountNumber: momoPhone,
      amount,
      correlatorId: payment.providerReference,
      paymentDescription: `Ntangiversity — ${course!.title}`,
    });
    if (!result.ok) {
      await markPaymentFailed(payment.id);
      redirect(`/checkout/${courseId}?failed=1`);
    }
  }

  redirect(`/checkout/${courseId}/pending?paymentId=${payment.id}&phone=${encodeURIComponent(momoPhone)}`);
}

/**
 * Local-dev-only fallback for when Astragate isn't configured (no
 * ASTRAGATE_CLIENT_ID/SECRET set). In production the real gateway calls
 * src/app/api/webhooks/astragate/route.ts instead, which runs the same
 * finalizeSuccessfulPayment() logic after independently confirming status.
 */
export async function simulateApprovalAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  const courseId = String(formData.get("courseId") ?? "");

  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  const result = await finalizeSuccessfulPayment(paymentId);
  if (result.kind !== "course") redirect(`/checkout/${courseId}?failed=1`);

  redirect(`/learn/${result.enrollmentId}/${result.firstLessonId}?justEnrolled=1&value=${payment?.amount ?? 0}`);
}

export async function simulateFailureAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  const courseId = String(formData.get("courseId") ?? "");
  await markPaymentFailed(paymentId);
  redirect(`/checkout/${courseId}?failed=1`);
}
