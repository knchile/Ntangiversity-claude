import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { fetchTransactionStatus } from "@/lib/astragate";
import { findPaymentByReference, finalizeSuccessfulPayment, markPaymentFailed } from "@/lib/paymentFinalize";

export const dynamic = "force-dynamic";

/**
 * Shared return target for Astragate's hosted Checkout Sessions (currently
 * used for card payments — mobile money still uses the push-based
 * initiateCollection flow and its own per-flow pending pages). This is the
 * exact URL to configure as the return destination in the Astragate
 * Merchant Portal ("Setup Core Routes" in their docs) — it isn't passable
 * per request, it's one-time account-wide config. See README.
 *
 * Astragate appends `correlatorId` to the redirect; that query param is
 * only ever used to look up which of our payments this is. The actual
 * outcome always comes from re-checking Astragate's own status endpoint
 * ourselves — same defensive pattern as the webhook handler
 * (src/app/api/webhooks/astragate/route.ts). Never trust a redirect's own
 * implied outcome; a customer's browser is not an authenticated source.
 */
export default async function CheckoutReturnPage({
  searchParams,
}: {
  searchParams: { correlatorId?: string };
}) {
  const correlatorId = searchParams.correlatorId;
  if (!correlatorId) redirect("/courses");

  const payment = await findPaymentByReference(correlatorId);
  if (!payment) redirect("/courses");

  if (payment.status === "pending") {
    const confirmed = await fetchTransactionStatus(correlatorId);
    if (confirmed.status === "successful") {
      await finalizeSuccessfulPayment(payment.id);
    } else if (confirmed.status === "failed") {
      await markPaymentFailed(payment.id);
    }
  }

  const fresh = await prisma.payment.findUnique({ where: { id: payment.id } });
  if (!fresh) redirect("/courses");

  if (fresh.status === "successful") {
    const result = await finalizeSuccessfulPayment(fresh.id);
    if (result.kind === "course") redirect(`/learn/${result.enrollmentId}/${result.firstLessonId}?justEnrolled=1&value=${fresh.amount}`);
    if (result.kind === "bundle") redirect("/dashboard?bundleEnrolled=1");
    if (result.kind === "subscription") redirect(`/dashboard?proActive=1&value=${fresh.amount}`);
    redirect("/dashboard");
  }

  if (fresh.status === "failed") {
    if (fresh.courseId) redirect(`/checkout/${fresh.courseId}?failed=1`);
    if (fresh.bundleId) redirect("/bundles?failed=1");
    if (fresh.isSubscription) redirect("/pro?failed=1");
    redirect("/courses");
  }

  // Still pending — rare for a synchronous hosted-checkout return, but
  // possible if Astragate's redirect lands a moment before their own
  // status settles. Send the customer to the matching per-flow pending
  // page, which already polls fetchTransactionStatus until it resolves.
  if (fresh.courseId) redirect(`/checkout/${fresh.courseId}/pending?paymentId=${fresh.id}`);
  if (fresh.bundleId) redirect(`/bundles/pending?bundleId=${fresh.bundleId}&paymentId=${fresh.id}`);
  if (fresh.isSubscription) redirect(`/pro/pending?paymentId=${fresh.id}`);
  redirect("/courses");
}
