import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { overridePaymentStatusAction } from "@/actions/admin";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage({ searchParams }: { searchParams: { reconciled?: string } }) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const flagged = await prisma.payment.findMany({
    where: { status: { in: ["pending", "failed"] }, createdAt: { lt: oneHourAgo } },
    include: { user: true },
    orderBy: { createdAt: "asc" },
  });
  const recent = await prisma.payment.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <AutoRefresh intervalMs={20000} />
      <h1 className="font-display font-bold text-3xl">Payment reconciliation</h1>

      {searchParams.reconciled && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">Payment status updated.</div>
      )}

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Flagged — pending/failed over 1 hour ({flagged.length})</h2>
        {flagged.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">Nothing stuck — mobile money references are reconciling normally.</p>
        ) : (
          <div className="space-y-3">
            {flagged.map((p) => (
              <div key={p.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <div className="font-semibold">{p.user.fullName}</div>
                  <div className="text-[var(--slate)] font-mono text-xs">
                    {p.providerReference} · {p.paymentMethod} · {formatZmw(p.amount)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <form action={overridePaymentStatusAction}>
                    <input type="hidden" name="paymentId" value={p.id} />
                    <input type="hidden" name="status" value="successful" />
                    <button className="bg-[var(--good)] text-white rounded px-3 py-1.5 text-xs font-semibold">
                      Mark successful
                    </button>
                  </form>
                  <form action={overridePaymentStatusAction}>
                    <input type="hidden" name="paymentId" value={p.id} />
                    <input type="hidden" name="status" value="failed" />
                    <button className="bg-[var(--crit)] text-white rounded px-3 py-1.5 text-xs font-semibold">
                      Mark failed
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Recent payments</h2>
        <div className="border border-[var(--line-strong)] rounded overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper-sunk)]">
              <tr>
                <th className="text-left px-3 py-2">User</th>
                <th className="text-left px-3 py-2">Method</th>
                <th className="text-left px-3 py-2">Amount</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Reference</th>
                <th className="text-left px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {recent.map((p) => (
                <tr key={p.id} className="border-t border-[var(--line)]">
                  <td className="px-3 py-2">{p.user.fullName}</td>
                  <td className="px-3 py-2">{p.paymentMethod}</td>
                  <td className="px-3 py-2 font-mono">{formatZmw(p.amount)}</td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        p.status === "successful" ? "text-[var(--good)]" : p.status === "pending" ? "text-[var(--warn)]" : "text-[var(--crit)]"
                      }
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{p.providerReference}</td>
                  <td className="px-3 py-2">
                    {p.status === "successful" && (
                      <Link href={`/receipt/${p.id}`} className="text-xs font-semibold text-[var(--copper-strong)]">
                        Receipt
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
