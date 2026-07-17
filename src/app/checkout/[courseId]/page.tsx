import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZmw } from "@/lib/format";
import { initiatePaymentAction } from "@/actions/checkout";

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: { courseId: string };
  searchParams: { failed?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login`);

  const course = await prisma.course.findUnique({ where: { id: params.courseId } });
  if (!course || course.status !== "published" || course.isFree) notFound();

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-1">Checkout</h1>
      <p className="text-[var(--ink-soft)] mb-6">{course.title}</p>

      {searchParams.failed && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          That payment didn't go through. Try again below.
        </div>
      )}

      <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 mb-6 flex justify-between items-center">
        <span className="text-sm text-[var(--ink-soft)]">Total</span>
        <span className="font-display font-bold text-xl">{formatZmw(course.priceZmw)}</span>
      </div>

      <form action={initiatePaymentAction} className="space-y-5">
        <input type="hidden" name="courseId" value={course.id} />

        <fieldset>
          <legend className="text-sm font-medium mb-2">Payment method</legend>
          <div className="space-y-2">
            <label className="flex items-center gap-3 border border-[var(--line-strong)] rounded px-4 py-3 bg-[var(--paper-raised)] cursor-pointer has-[:checked]:border-[var(--copper)] has-[:checked]:bg-[var(--copper-soft)]">
              <input type="radio" name="paymentMethod" value="mtn_momo" defaultChecked className="w-4 h-4" />
              <span className="font-semibold">MTN Mobile Money</span>
            </label>
            <label className="flex items-center gap-3 border border-[var(--line-strong)] rounded px-4 py-3 bg-[var(--paper-raised)] cursor-pointer has-[:checked]:border-[var(--copper)] has-[:checked]:bg-[var(--copper-soft)]">
              <input type="radio" name="paymentMethod" value="airtel_money" className="w-4 h-4" />
              <span className="font-semibold">Airtel Money</span>
            </label>
            <details className="border border-[var(--line-strong)] rounded px-4 py-3 bg-[var(--paper-raised)]">
              <summary className="cursor-pointer text-sm text-[var(--ink-soft)]">Pay by card instead</summary>
              <label className="flex items-center gap-3 mt-2">
                <input type="radio" name="paymentMethod" value="card" className="w-4 h-4" />
                <span>Card</span>
              </label>
            </details>
          </div>
        </fieldset>

        <div>
          <label className="block text-sm font-medium mb-1">Mobile money number</label>
          <input
            name="momoPhone"
            type="tel"
            defaultValue={user.phone}
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Coupon code (optional)</label>
          <input
            name="couponCode"
            placeholder="e.g. LAUNCH20"
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 uppercase"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-3"
        >
          Pay {formatZmw(course.priceZmw)}
        </button>
      </form>
    </div>
  );
}
