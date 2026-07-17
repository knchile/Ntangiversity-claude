import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { generatePayoutsAction, markPayoutPaidAction } from "@/actions/admin";

export default async function AdminPayoutsPage({
  searchParams,
}: {
  searchParams: { generated?: string; paid?: string };
}) {
  const instructors = await prisma.user.findMany({ where: { role: "instructor" } });
  const payouts = await prisma.instructorPayout.findMany({ orderBy: { createdAt: "desc" } });
  const instructorMap = new Map(instructors.map((i) => [i.id, i.fullName]));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <h1 className="font-display font-bold text-3xl">Instructor payouts</h1>

      {(searchParams.generated || searchParams.paid) && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          {searchParams.generated ? "Payout batch generated." : "Payout marked as paid."}
        </div>
      )}

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Generate a payout (last 30 days, 70/30 split)</h2>
        <div className="flex flex-wrap gap-2">
          {instructors.map((i) => (
            <form key={i.id} action={generatePayoutsAction}>
              <input type="hidden" name="instructorId" value={i.id} />
              <button className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded px-3 py-1.5 text-sm hover:bg-[var(--paper-sunk)]">
                Generate for {i.fullName}
              </button>
            </form>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Payout history</h2>
        <div className="border border-[var(--line-strong)] rounded overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper-sunk)]">
              <tr>
                <th className="text-left px-3 py-2">Instructor</th>
                <th className="text-left px-3 py-2">Gross</th>
                <th className="text-left px-3 py-2">Commission</th>
                <th className="text-left px-3 py-2">Net</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id} className="border-t border-[var(--line)]">
                  <td className="px-3 py-2">{instructorMap.get(p.instructorId) ?? "—"}</td>
                  <td className="px-3 py-2 font-mono">{formatZmw(p.grossAmount)}</td>
                  <td className="px-3 py-2 font-mono">{formatZmw(p.commissionAmount)}</td>
                  <td className="px-3 py-2 font-mono font-semibold">{formatZmw(p.netAmount)}</td>
                  <td className="px-3 py-2">
                    <span className={p.status === "paid" ? "text-[var(--good)]" : "text-[var(--warn)]"}>{p.status}</span>
                  </td>
                  <td className="px-3 py-2">
                    {p.status !== "paid" && (
                      <form action={markPayoutPaidAction}>
                        <input type="hidden" name="payoutId" value={p.id} />
                        <button className="text-xs font-semibold text-[var(--copper-strong)]">Mark paid</button>
                      </form>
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
