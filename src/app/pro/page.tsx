import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZmw, formatDate } from "@/lib/format";
import { PRO_MONTHLY_PRICE_ZMW, PRO_ANNUAL_PRICE_ZMW, PRO_MONTHLY_NEW_SUBSCRIBER_PRICE_ZMW, getMonthlyProPriceForUser } from "@/lib/pricing";
import { initiateSubscriptionPaymentAction, cancelSubscriptionAction } from "@/actions/subscription";

const ANNUAL_MONTHS_FREE = Math.round((PRO_MONTHLY_PRICE_ZMW * 12 - PRO_ANNUAL_PRICE_ZMW) / PRO_MONTHLY_PRICE_ZMW);

export default async function ProPage({ searchParams }: { searchParams: { failed?: string } }) {
  const user = await getCurrentUser();
  const subscription = user ? await prisma.subscription.findUnique({ where: { userId: user.id } }) : null;
  const proCourses = await prisma.subscriptionCourse.findMany({ include: { course: true } });
  const isActive = subscription?.status === "active" && subscription.currentPeriodEnd > new Date();

  // Logged-in visitors get their real, exact rate looked up; a logged-out
  // visitor sees the promotional new-member framing (accurate for the vast
  // majority of ad-driven signups — anyone who turns out not to qualify
  // once logged in just sees their real price instead, never overcharged).
  const monthlyPrice = user ? await getMonthlyProPriceForUser(user.id) : PRO_MONTHLY_NEW_SUBSCRIBER_PRICE_ZMW;
  const isDiscountedMonthly = monthlyPrice === PRO_MONTHLY_NEW_SUBSCRIBER_PRICE_ZMW;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Ntangiversity Pro</h1>
      <p className="text-[var(--ink-soft)] mb-8">Unlimited access to every Pro-included course, for one flat fee.</p>

      {searchParams.failed && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          That payment didn't go through. Try again below.
        </div>
      )}

      <h2 className="font-display font-bold text-lg mb-3">Included in Pro</h2>
      <ul className="mb-8 space-y-1.5">
        {proCourses.map((pc) => (
          <li key={pc.id} className="text-sm flex gap-2">
            <span className="text-[var(--pine)]">✓</span>
            {pc.course.title}
          </li>
        ))}
      </ul>

      {isActive && (
        <div className="max-w-lg mb-8">
          <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm mb-4">
            {subscription!.interval === "annual" ? "Annual" : "Monthly"} plan — active until{" "}
            {formatDate(subscription!.currentPeriodEnd)}
          </div>
          <form action={cancelSubscriptionAction}>
            <button className="w-full border border-[var(--line-strong)] font-semibold rounded px-4 py-3 hover:bg-[var(--paper-sunk)]">
              Cancel subscription
            </button>
          </form>
        </div>
      )}

      {!isActive && (
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="relative border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
            {isDiscountedMonthly && (
              <span className="absolute -top-3 left-4 bg-[var(--copper)] text-white text-xs font-mono uppercase tracking-wide rounded-full px-3 py-1">
                New member offer
              </span>
            )}
            <div className="font-display font-bold text-2xl mb-1">
              {isDiscountedMonthly && (
                <span className="text-base font-normal text-[var(--slate)] line-through mr-2">
                  {formatZmw(PRO_MONTHLY_PRICE_ZMW)}
                </span>
              )}
              {formatZmw(monthlyPrice)}/month
            </div>
            <div className="text-sm text-[var(--ink-soft)] mb-4">
              {isDiscountedMonthly
                ? "25% off for as long as you stay subscribed. Cancel anytime."
                : "Cancel anytime."}
            </div>
            {!user ? (
              <a
                href="/login"
                className="block text-center bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5 text-sm"
              >
                Log in to subscribe
              </a>
            ) : (
              <form action={initiateSubscriptionPaymentAction} className="space-y-3">
                <input type="hidden" name="interval" value="monthly" />
                <select name="paymentMethod" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm">
                  <option value="mtn_momo">MTN Mobile Money</option>
                  <option value="airtel_money">Airtel Money</option>
                  <option value="zamtel_money">Zamtel Money</option>
                </select>
                <input
                  name="momoPhone"
                  type="tel"
                  required
                  defaultValue={user.phone}
                  className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
                />
                <button className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5 text-sm">
                  Subscribe monthly
                </button>
              </form>
            )}
          </div>

          <div className="border-2 border-[var(--pine)] bg-[var(--paper-raised)] rounded p-5 relative">
            <span className="absolute -top-3 left-4 bg-[var(--pine)] text-white text-xs font-mono uppercase tracking-wide rounded-full px-3 py-1">
              Save {ANNUAL_MONTHS_FREE} months
            </span>
            <div className="font-display font-bold text-2xl mb-1">{formatZmw(PRO_ANNUAL_PRICE_ZMW)}/year</div>
            <div className="text-sm text-[var(--ink-soft)] mb-4">
              Works out to {formatZmw(Math.round((PRO_ANNUAL_PRICE_ZMW / 12) * 100) / 100)}/month.
            </div>
            {!user ? (
              <a
                href="/login"
                className="block text-center bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-4 py-2.5 text-sm"
              >
                Log in to subscribe
              </a>
            ) : (
              <form action={initiateSubscriptionPaymentAction} className="space-y-3">
                <input type="hidden" name="interval" value="annual" />
                <select name="paymentMethod" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm">
                  <option value="mtn_momo">MTN Mobile Money</option>
                  <option value="airtel_money">Airtel Money</option>
                  <option value="zamtel_money">Zamtel Money</option>
                </select>
                <input
                  name="momoPhone"
                  type="tel"
                  required
                  defaultValue={user.phone}
                  className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
                />
                <button className="w-full bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-4 py-2.5 text-sm">
                  Subscribe annually
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
