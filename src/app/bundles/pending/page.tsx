import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { isAstragateConfigured, fetchTransactionStatus } from "@/lib/astragate";
import { finalizeSuccessfulPayment, markPaymentFailed } from "@/lib/paymentFinalize";
import { simulateBundleApprovalAction, simulateBundleFailureAction } from "@/actions/bundles";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function BundlePendingPage({
  searchParams,
}: {
  searchParams: { bundleId?: string; paymentId?: string; phone?: string };
}) {
  let payment = searchParams.paymentId ? await prisma.payment.findUnique({ where: { id: searchParams.paymentId } }) : null;
  if (!payment || !searchParams.bundleId) notFound();

  const astragateOn = isAstragateConfigured();

  if (payment.status === "pending" && astragateOn) {
    const confirmed = await fetchTransactionStatus(payment.providerReference);
    if (confirmed.status === "successful") {
      await finalizeSuccessfulPayment(payment.id);
      payment = await prisma.payment.findUnique({ where: { id: payment.id } });
    } else if (confirmed.status === "failed") {
      await markPaymentFailed(payment.id);
      payment = await prisma.payment.findUnique({ where: { id: payment.id } });
    }
  }
  if (!payment) notFound();

  if (payment.status === "successful") redirect("/dashboard?bundleEnrolled=1");
  if (payment.status === "failed") redirect("/bundles?failed=1");

  const isCard = payment.paymentMethod === "card";

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      {astragateOn && <AutoRefresh intervalMs={4000} />}
      <div className="mx-auto w-14 h-14 rounded-full border-4 border-[var(--copper)] border-t-transparent animate-spin mb-6" />
      {isCard ? (
        <>
          <h1 className="font-display font-bold text-2xl mb-2">Confirming your payment</h1>
          <p className="text-[var(--ink-soft)] mb-8">Finishing up your card payment of {formatZmw(payment.amount)}.</p>
        </>
      ) : (
        <>
          <h1 className="font-display font-bold text-2xl mb-2">Check your phone</h1>
          <p className="text-[var(--ink-soft)] mb-8">
            Approve the mobile money request for {formatZmw(payment.amount)} sent to{" "}
            <span className="font-mono">{searchParams.phone}</span>.
          </p>
        </>
      )}

      {astragateOn ? (
        <p className="text-sm text-[var(--ink-soft)]">
          This page checks automatically — you'll land on your dashboard the moment you approve.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <form action={simulateBundleApprovalAction}>
            <input type="hidden" name="paymentId" value={payment.id} />
            <input type="hidden" name="bundleId" value={searchParams.bundleId} />
            <button className="w-full bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-4 py-3">
              {isCard ? "Simulate successful card payment" : "Simulate approval on phone"}
            </button>
          </form>
          <form action={simulateBundleFailureAction}>
            <input type="hidden" name="paymentId" value={payment.id} />
            <input type="hidden" name="bundleId" value={searchParams.bundleId} />
            <button className="w-full border border-[var(--line-strong)] font-semibold rounded px-4 py-3 hover:bg-[var(--paper-sunk)]">
              Simulate declined payment
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
