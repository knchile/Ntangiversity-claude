import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { simulateApprovalAction, simulateFailureAction } from "@/actions/checkout";

export default async function PendingPaymentPage({
  params,
  searchParams,
}: {
  params: { courseId: string };
  searchParams: { paymentId?: string; phone?: string };
}) {
  const payment = searchParams.paymentId
    ? await prisma.payment.findUnique({ where: { id: searchParams.paymentId } })
    : null;
  if (!payment) notFound();

  const methodLabel =
    payment.paymentMethod === "mtn_momo" ? "MTN Mobile Money" : payment.paymentMethod === "airtel_money" ? "Airtel Money" : "Card";

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className="mx-auto w-14 h-14 rounded-full border-4 border-[var(--copper)] border-t-transparent animate-spin mb-6" />
      <h1 className="font-display font-bold text-2xl mb-2">Check your phone</h1>
      <p className="text-[var(--ink-soft)] mb-1">
        We sent a {methodLabel} approval request to <span className="font-mono">{searchParams.phone}</span>.
      </p>
      <p className="text-[var(--ink-soft)] mb-8">Approve it to pay {formatZmw(payment.amount)}.</p>

      <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm text-left mb-8">
        <strong>Dev mode:</strong> no mobile money aggregator is connected yet, so approval is simulated here. In
        production this screen polls until the provider's webhook marks the payment successful or failed.
      </div>

      <div className="flex flex-col gap-3">
        <form action={simulateApprovalAction}>
          <input type="hidden" name="paymentId" value={payment.id} />
          <input type="hidden" name="courseId" value={params.courseId} />
          <button className="w-full bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-4 py-3">
            Simulate approval on phone
          </button>
        </form>
        <form action={simulateFailureAction}>
          <input type="hidden" name="paymentId" value={payment.id} />
          <input type="hidden" name="courseId" value={params.courseId} />
          <button className="w-full border border-[var(--line-strong)] font-semibold rounded px-4 py-3 hover:bg-[var(--paper-sunk)]">
            Simulate declined payment
          </button>
        </form>
      </div>
    </div>
  );
}
