"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId, randomReferenceCode } from "@/lib/auth";
import { isAstragateConfigured, initiateCollection } from "@/lib/astragate";
import { finalizeSuccessfulPayment, markPaymentFailed } from "@/lib/paymentFinalize";

const PRO_PRICE_ZMW = 60;

export async function initiateSubscriptionPaymentAction(formData: FormData) {
  const paymentMethod = String(formData.get("paymentMethod") ?? "mtn_momo");
  const momoPhone = String(formData.get("momoPhone") ?? "");

  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  if (!momoPhone.trim()) redirect("/pro?failed=1");

  const payment = await prisma.payment.create({
    data: {
      userId: userId!,
      amount: PRO_PRICE_ZMW,
      currency: "ZMW",
      paymentMethod,
      providerReference: randomReferenceCode("PRO"),
      status: "pending",
      isSubscription: true,
    },
  });

  if (isAstragateConfigured()) {
    const result = await initiateCollection({
      accountNumber: momoPhone,
      amount: PRO_PRICE_ZMW,
      correlatorId: payment.providerReference,
      paymentDescription: "Ntangiversity Pro subscription",
    });
    if (!result.ok) {
      await markPaymentFailed(payment.id);
      redirect("/pro?failed=1");
    }
  }

  redirect(`/pro/pending?paymentId=${payment.id}&phone=${encodeURIComponent(momoPhone)}`);
}

/**
 * Local-dev-only fallback for when Astragate isn't configured. In
 * production the real gateway calls src/app/api/webhooks/astragate/route.ts
 * instead, which runs the same finalizeSuccessfulPayment() logic.
 */
export async function simulateSubscriptionApprovalAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  const result = await finalizeSuccessfulPayment(paymentId);
  if (result.kind !== "subscription") redirect("/pro?failed=1");
  redirect("/dashboard?proActive=1");
}

export async function simulateSubscriptionFailureAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  await markPaymentFailed(paymentId);
  redirect("/pro?failed=1");
}

export async function cancelSubscriptionAction() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  await prisma.subscription.update({ where: { userId: userId! }, data: { status: "cancelled" } });
  redirect("/dashboard?proCancelled=1");
}
