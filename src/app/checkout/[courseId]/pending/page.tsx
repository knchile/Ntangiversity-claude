import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { getFirstLessonId } from "@/lib/learn";
import { isAstragateConfigured, fetchTransactionStatus } from "@/lib/astragate";
import { finalizeSuccessfulPayment, markPaymentFailed } from "@/lib/paymentFinalize";
import { simulateApprovalAction, simulateFailureAction } from "@/actions/checkout";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function PendingPaymentPage({
  params,
  searchParams,
}: {
  params: { courseId: string };
  searchParams: { paymentId?: string; phone?: string };
}) {
  let payment = searchParams.paymentId
    ? await prisma.payment.findUnique({ where: { id: searchParams.paymentId } })
    : null;
  if (!payment) notFound();

  const astragateOn = isAstragateConfigured();

  // Belt-and-suspenders: the Astragate webhook may not have arrived yet, so
  // every render of this page also asks Astragate directly.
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

  if (payment.status === "successful") {
    const enrollment = await prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId: payment.userId, courseId: params.courseId } },
    });
    if (enrollment) {
      const firstLessonId = await getFirstLessonId(params.courseId);
      redirect(`/learn/${enrollment.id}/${firstLessonId}?justEnrolled=1&value=${payment.amount}`);
    }
  }
  if (payment.status === "failed") redirect(`/checkout/${params.courseId}?failed=1`);

  const isCard = payment.paymentMethod === "card";
  const methodLabel =
    payment.paymentMethod === "mtn_momo"
      ? "MTN Mobile Money"
      : payment.paymentMethod === "airtel_money"
        ? "Airtel Money"
        : "Zamtel Money";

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
          <p className="text-[var(--ink-soft)] mb-1">
            We sent a {methodLabel} approval request to <span className="font-mono">{searchParams.phone}</span>.
          </p>
          <p className="text-[var(--ink-soft)] mb-8">Approve it to pay {formatZmw(payment.amount)}.</p>
        </>
      )}

      {astragateOn ? (
        <p className="text-sm text-[var(--ink-soft)]">
          This page checks automatically — you'll be moved into the course the moment you approve.
        </p>
      ) : (
        <>
          <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm text-left mb-8">
            <strong>Dev mode:</strong> no payment gateway is connected yet, so approval is simulated here. In
            production this screen polls until Astragate confirms the payment.
          </div>
          <div className="flex flex-col gap-3">
            <form action={simulateApprovalAction}>
              <input type="hidden" name="paymentId" value={payment.id} />
              <input type="hidden" name="courseId" value={params.courseId} />
              <button className="w-full bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-4 py-3">
                {isCard ? "Simulate successful card payment" : "Simulate approval on phone"}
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
        </>
      )}
    </div>
  );
}
