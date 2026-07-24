import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZmw, formatDate } from "@/lib/format";
import { initiateSubscriptionPaymentAction, cancelSubscriptionAction } from "@/actions/subscription";

export default async function ProPage({ searchParams }: { searchParams: { failed?: string } }) {
  const user = await getCurrentUser();
  const subscription = user ? await prisma.subscription.findUnique({ where: { userId: user.id } }) : null;
  const proCourses = await prisma.subscriptionCourse.findMany({ include: { course: true } });
  const isActive = subscription?.status === "active" && subscription.currentPeriodEnd > new Date();

  return (
    <div className="max-w-lg mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Ntangiversity Pro</h1>
      <p className="text-[var(--ink-soft)] mb-6">Unlimited access to every Pro-included course, one flat monthly fee.</p>

      {searchParams.failed && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          That payment didn't go through. Try again below.
        </div>
      )}

      <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5 mb-6">
        <div className="font-display font-bold text-2xl mb-1">{formatZmw(60)}/month</div>
        <div className="text-sm text-[var(--ink-soft)]">Cancel anytime.</div>
      </div>

      <h2 className="font-display font-bold text-lg mb-3">Included in Pro</h2>
      <ul className="mb-8 space-y-1.5">
        {proCourses.map((pc) => (
          <li key={pc.id} className="text-sm flex gap-2">
            <span className="text-[var(--pine)]">✓</span>
            {pc.course.title}
          </li>
        ))}
      </ul>

      {!user ? (
        <a href="/login" className="block text-center bg-[var(--copper)] text-white font-semibold rounded px-4 py-3">
          Log in to subscribe
        </a>
      ) : isActive ? (
        <div>
          <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm mb-4">
            Active until {formatDate(subscription!.currentPeriodEnd)}
          </div>
          <form action={cancelSubscriptionAction}>
            <button className="w-full border border-[var(--line-strong)] font-semibold rounded px-4 py-3 hover:bg-[var(--paper-sunk)]">
              Cancel subscription
            </button>
          </form>
        </div>
      ) : (
        <form action={initiateSubscriptionPaymentAction} className="space-y-3">
          <select name="paymentMethod" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2">
            <option value="mtn_momo">MTN Mobile Money</option>
            <option value="airtel_money">Airtel Money</option>
            <option value="zamtel_money">Zamtel Money</option>
          </select>
          <input
            name="momoPhone"
            type="tel"
            required
            defaultValue={user.phone}
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
          />
          <button className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-3">
            Subscribe — {formatZmw(60)}/month
          </button>
        </form>
      )}
    </div>
  );
}
