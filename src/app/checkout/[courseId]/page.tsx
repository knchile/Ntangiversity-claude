import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZmw } from "@/lib/format";
import { computeDiscountedPrice } from "@/lib/payments";
import { initiatePaymentAction } from "@/actions/checkout";

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: { courseId: string };
  searchParams: { failed?: string; coupon?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login`);

  const course = await prisma.course.findUnique({ where: { id: params.courseId } });
  if (!course || course.status !== "published" || course.isFree) notFound();

  const couponCode = searchParams.coupon?.trim() || null;
  const { amount, coupon } = await computeDiscountedPrice(course.priceZmw, couponCode);
  const couponInvalid = !!couponCode && !coupon;

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-1">Checkout</h1>
      <p className="text-[var(--ink-soft)] mb-6">{course.title}</p>

      {searchParams.failed && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          That payment didn't go through. Try again below.
        </div>
      )}

      {coupon && (
        <div className="mb-6 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          Coupon <span className="font-mono font-semibold">{coupon.code}</span> applied — you saved{" "}
          {formatZmw(course.priceZmw - amount)}.
        </div>
      )}
      {couponInvalid && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          "{couponCode}" isn't a valid coupon code — it may be inactive, expired, or fully used.
        </div>
      )}

      <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 mb-6 flex justify-between items-center">
        <span className="text-sm text-[var(--ink-soft)]">Total</span>
        <span className="font-display font-bold text-xl">
          {coupon && <span className="text-sm font-normal text-[var(--slate)] line-through mr-2">{formatZmw(course.priceZmw)}</span>}
          {formatZmw(amount)}
        </span>
      </div>

      <form method="get" className="flex gap-2 mb-6">
        <input
          name="coupon"
          defaultValue={couponCode ?? ""}
          placeholder="Coupon code (optional)"
          className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 uppercase"
        />
        <button
          type="submit"
          className="border border-[var(--line-strong)] rounded px-4 py-2 text-sm font-semibold hover:bg-[var(--paper-sunk)] whitespace-nowrap"
        >
          Apply
        </button>
      </form>

      <form action={initiatePaymentAction} className="space-y-5">
        <input type="hidden" name="courseId" value={course.id} />
        <input type="hidden" name="couponCode" value={coupon?.code ?? ""} />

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
            <label className="flex items-center gap-3 border border-[var(--line-strong)] rounded px-4 py-3 bg-[var(--paper-raised)] cursor-pointer has-[:checked]:border-[var(--copper)] has-[:checked]:bg-[var(--copper-soft)]">
              <input type="radio" name="paymentMethod" value="zamtel_money" className="w-4 h-4" />
              <span className="font-semibold">Zamtel Money</span>
            </label>
          </div>
        </fieldset>

        <div>
          <label className="block text-sm font-medium mb-1">Mobile money number</label>
          <input
            name="momoPhone"
            type="tel"
            required
            defaultValue={user.phone}
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-3"
        >
          Pay {formatZmw(amount)}
        </button>

        <div className="text-xs text-[var(--ink-soft)] space-y-1.5 pt-1">
          <p className="flex gap-1.5">
            <span className="text-[var(--pine)]">✓</span>
            You'll get a payment prompt on {user.phone} to approve — nothing is charged without it.
          </p>
          <p className="flex gap-1.5">
            <span className="text-[var(--pine)]">✓</span>
            Not right for you? Full refund within 7 days if you haven't finished more than 20% of the course — see
            our <a href="/faq" className="text-[var(--copper-strong)] font-medium">refund policy</a>.
          </p>
        </div>
      </form>
    </div>
  );
}
