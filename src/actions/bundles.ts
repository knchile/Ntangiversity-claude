"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId, randomReferenceCode } from "@/lib/auth";
import { isAstragateConfigured, initiateCollection, createCheckoutSession } from "@/lib/astragate";
import { finalizeSuccessfulPayment, markPaymentFailed } from "@/lib/paymentFinalize";

export async function initiateBundlePaymentAction(formData: FormData) {
  const bundleId = String(formData.get("bundleId") ?? "");
  const paymentMethod = String(formData.get("paymentMethod") ?? "mtn_momo");
  const momoPhone = String(formData.get("momoPhone") ?? "");

  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  if (paymentMethod !== "card" && !momoPhone.trim()) redirect("/bundles?failed=1");

  const bundle = await prisma.bundle.findUnique({ where: { id: bundleId } });
  if (!bundle) redirect("/bundles");

  const payment = await prisma.payment.create({
    data: {
      userId: userId!,
      amount: bundle!.priceZmw,
      currency: "ZMW",
      paymentMethod,
      providerReference: randomReferenceCode("BUNDLE"),
      status: "pending",
      bundleId,
    },
  });

  if (paymentMethod === "card") {
    if (isAstragateConfigured()) {
      const user = await prisma.user.findUnique({ where: { id: userId! } });
      const session = await createCheckoutSession({
        amount: bundle!.priceZmw,
        correlatorId: payment.providerReference,
        description: `Ntangiversity bundle — ${bundle!.title}`,
        customerName: user?.fullName,
        customerEmail: user?.email,
        customerPhone: user?.phone,
      });
      if (!session.ok) {
        await markPaymentFailed(payment.id);
        redirect("/bundles?failed=1");
      }
      redirect(session.redirectUrl);
    }
    redirect(`/bundles/pending?bundleId=${bundleId}&paymentId=${payment.id}`);
  }

  if (isAstragateConfigured()) {
    const result = await initiateCollection({
      accountNumber: momoPhone,
      amount: bundle!.priceZmw,
      correlatorId: payment.providerReference,
      paymentDescription: `Ntangiversity bundle — ${bundle!.title}`,
    });
    if (!result.ok) {
      await markPaymentFailed(payment.id);
      redirect("/bundles?failed=1");
    }
  }

  redirect(`/bundles/pending?bundleId=${bundleId}&paymentId=${payment.id}&phone=${encodeURIComponent(momoPhone)}`);
}

/**
 * Local-dev-only fallback for when Astragate isn't configured. In
 * production the real gateway calls src/app/api/webhooks/astragate/route.ts
 * instead, which runs the same finalizeSuccessfulPayment() logic.
 */
export async function simulateBundleApprovalAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");

  const result = await finalizeSuccessfulPayment(paymentId);
  if (result.kind !== "bundle") redirect("/bundles?failed=1");

  redirect("/dashboard?bundleEnrolled=1");
}

export async function simulateBundleFailureAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  await markPaymentFailed(paymentId);
  redirect(`/bundles?failed=1`);
}
