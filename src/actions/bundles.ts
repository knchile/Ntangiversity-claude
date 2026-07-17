"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUserId, randomReferenceCode } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { maybeCreditReferral } from "@/lib/referrals";

export async function initiateBundlePaymentAction(formData: FormData) {
  const bundleId = String(formData.get("bundleId") ?? "");
  const paymentMethod = String(formData.get("paymentMethod") ?? "mtn_momo");
  const momoPhone = String(formData.get("momoPhone") ?? "");

  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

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

  redirect(`/bundles/pending?bundleId=${bundleId}&paymentId=${payment.id}&phone=${encodeURIComponent(momoPhone)}`);
}

export async function simulateBundleApprovalAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  const bundleId = String(formData.get("bundleId") ?? "");

  const payment = await prisma.payment.update({ where: { id: paymentId }, data: { status: "successful" } });
  const bundle = await prisma.bundle.findUnique({ where: { id: bundleId }, include: { courses: { include: { course: true } } } });
  if (!bundle) redirect("/bundles");

  for (const bc of bundle!.courses) {
    const existing = await prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId: payment.userId, courseId: bc.courseId } },
    });
    if (!existing) {
      await prisma.enrollment.create({
        data: { studentId: payment.userId, courseId: bc.courseId, source: "bundle", status: "active" },
      });
    }
  }

  await notify({
    userId: payment.userId,
    templateName: "bundle_purchased",
    body: `You're enrolled in all ${bundle!.courses.length} courses in the ${bundle!.title} bundle!`,
    linkUrl: "/dashboard",
  });
  await maybeCreditReferral(payment.userId);

  redirect("/dashboard?bundleEnrolled=1");
}

export async function simulateBundleFailureAction(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "");
  const bundleId = String(formData.get("bundleId") ?? "");
  await prisma.payment.update({ where: { id: paymentId }, data: { status: "failed" } });
  redirect(`/bundles?failed=1`);
}
