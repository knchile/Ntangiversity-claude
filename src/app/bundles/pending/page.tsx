import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { simulateBundleApprovalAction, simulateBundleFailureAction } from "@/actions/bundles";

export default async function BundlePendingPage({
  searchParams,
}: {
  searchParams: { bundleId?: string; paymentId?: string; phone?: string };
}) {
  const payment = searchParams.paymentId ? await prisma.payment.findUnique({ where: { id: searchParams.paymentId } }) : null;
  if (!payment || !searchParams.bundleId) notFound();

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className="mx-auto w-14 h-14 rounded-full border-4 border-[var(--copper)] border-t-transparent animate-spin mb-6" />
      <h1 className="font-display font-bold text-2xl mb-2">Check your phone</h1>
      <p className="text-[var(--ink-soft)] mb-8">
        Approve the mobile money request for {formatZmw(payment.amount)} sent to{" "}
        <span className="font-mono">{searchParams.phone}</span>.
      </p>
      <div className="flex flex-col gap-3">
        <form action={simulateBundleApprovalAction}>
          <input type="hidden" name="paymentId" value={payment.id} />
          <input type="hidden" name="bundleId" value={searchParams.bundleId} />
          <button className="w-full bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-4 py-3">
            Simulate approval on phone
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
    </div>
  );
}
