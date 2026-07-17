"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId, randomReferenceCode } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { maybeCreditReferral } from "@/lib/referrals";

const PRO_PRICE_ZMW = 60;

export async function initiateSubscriptionPaymentAction(formData: FormData) {
  const paymentMethod = String(formData.get("paymentMethod") ?? "mtn_momo");
  const momoPhone = String(formData.get("momoPhone") ?? "");

  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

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

  redirect(`/pro/pending?paymentId=${payment.id}&phone=${encodeURIComponent(momoPhone)}`);
}

export async function simulateSubscriptionApprovalAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  const payment = await prisma.payment.update({ where: { id: paymentId }, data: { status: "successful" } });

  const periodEnd = new Date();
  periodEnd.setDate(periodEnd.getDate() + 30);

  await prisma.subscription.upsert({
    where: { userId: payment.userId },
    create: { userId: payment.userId, status: "active", priceZmw: PRO_PRICE_ZMW, currentPeriodEnd: periodEnd, providerReference: payment.providerReference },
    update: { status: "active", currentPeriodEnd: periodEnd, providerReference: payment.providerReference },
  });

  await notify({
    userId: payment.userId,
    templateName: "subscription_active",
    body: "Ntangiversity Pro is active! Enjoy unlimited access to every Pro-included course.",
    linkUrl: "/dashboard",
  });
  await maybeCreditReferral(payment.userId);

  redirect("/dashboard?proActive=1");
}

export async function simulateSubscriptionFailureAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  await prisma.payment.update({ where: { id: paymentId }, data: { status: "failed" } });
  redirect("/pro?failed=1");
}

export async function cancelSubscriptionAction() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  await prisma.subscription.update({ where: { userId: userId! }, data: { status: "cancelled" } });
  redirect("/dashboard?proCancelled=1");
}
