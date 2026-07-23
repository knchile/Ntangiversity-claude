import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZmw } from "@/lib/format";
import { initiateBundlePaymentAction } from "@/actions/bundles";

export default async function BundlesPage({ searchParams }: { searchParams: { failed?: string } }) {
  const user = await getCurrentUser();
  const bundles = await prisma.bundle.findMany({ include: { courses: { include: { course: true } } } });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="font-display font-bold text-3xl">Course bundles</h1>
      <p className="text-[var(--ink-soft)]">Related courses, sold together at a discount.</p>

      {searchParams.failed && (
        <div className="border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          That payment didn't go through. Try again below.
        </div>
      )}

      {bundles.map((b) => {
        const fullPrice = b.courses.reduce((s, bc) => s + bc.course.priceZmw, 0);
        return (
          <div key={b.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
            <h2 className="font-display font-bold text-xl mb-1">{b.title}</h2>
            <p className="text-sm text-[var(--ink-soft)] mb-3">{b.description}</p>
            <ul className="text-sm mb-3 list-disc pl-5">
              {b.courses.map((bc) => (
                <li key={bc.courseId}>{bc.course.title}</li>
              ))}
            </ul>
            <div className="flex items-center gap-3 mb-4">
              <span className="font-display font-bold text-xl">{formatZmw(b.priceZmw)}</span>
              <span className="text-sm text-[var(--slate)] line-through">{formatZmw(fullPrice)}</span>
            </div>
            {user ? (
              <form action={initiateBundlePaymentAction} className="flex flex-wrap gap-2 items-center">
                <input type="hidden" name="bundleId" value={b.id} />
                <select name="paymentMethod" className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm">
                  <option value="mtn_momo">MTN Mobile Money</option>
                  <option value="airtel_money">Airtel Money</option>
                  <option value="zamtel_money">Zamtel Money</option>
                </select>
                <input
                  name="momoPhone"
                  type="tel"
                  required
                  defaultValue={user.phone}
                  className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
                />
                <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
                  Enroll in bundle
                </button>
              </form>
            ) : (
              <a href="/login" className="text-sm font-semibold text-[var(--copper-strong)]">
                Log in to enroll →
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}
