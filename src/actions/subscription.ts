"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId, randomReferenceCode } from "@/lib/auth";
import { isAstragateConfigured, initiateCollection, createCheckoutSession } from "@/lib/astragate";
import { finalizeSuccessfulPayment, markPaymentFailed } from "@/lib/paymentFinalize";
import { PRO_ANNUAL_PRICE_ZMW, getMonthlyProPriceForUser } from "@/lib/pricing";

export async function initiateSubscriptionPaymentAction(formData: FormData) {
  const paymentMethod = String(formData.get("paymentMethod") ?? "mtn_momo");
  const momoPhone = String(formData.get("momoPhone") ?? "");
  const interval = String(formData.get("interval") ?? "monthly") === "annual" ? "annual" : "monthly";

  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const amount = interval === "annual" ? PRO_ANNUAL_PRICE_ZMW : await getMonthlyProPriceForUser(userId!);

  if (paymentMethod !== "card" && !momoPhone.trim()) redirect("/pro?failed=1");

  const payment = await prisma.payment.create({
    data: {
      userId: userId!,
      amount,
      currency: "ZMW",
      paymentMethod,
      providerReference: randomReferenceCode("PRO"),
      status: "pending",
      isSubscription: true,
      subscriptionInterval: interval,
    },
  });

  if (paymentMethod === "card") {
    if (isAstragateConfigured()) {
      const user = await prisma.user.findUnique({ where: { id: userId! } });
      const session = await createCheckoutSession({
        amount,
        correlatorId: payment.providerReference,
        description: `Ntangiversity Pro subscription (${interval})`,
        customerName: user?.fullName,
        customerEmail: user?.email,
        customerPhone: user?.phone,
      });
      if (!session.ok) {
        await markPaymentFailed(payment.id);
        redirect("/pro?failed=1");
      }
      redirect(session.redirectUrl);
    }
    redirect(`/pro/pending?paymentId=${payment.id}`);
  }

  if (isAstragateConfigured()) {
    const result = await initiateCollection({
      accountNumber: momoPhone,
      amount,
      correlatorId: payment.providerReference,
      paymentDescription: `Ntangiversity Pro subscription (${interval})`,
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
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  const result = await finalizeSuccessfulPayment(paymentId);
  if (result.kind !== "subscription") redirect("/pro?failed=1");
  redirect(`/dashboard?proActive=1&value=${payment?.amount ?? 0}`);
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
