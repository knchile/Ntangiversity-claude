import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { createCouponAction, toggleCouponActiveAction, toggleFeaturedAction } from "@/actions/admin";

export default async function AdminSettingsPage() {
  const coupons = await prisma.coupon.findMany({ orderBy: { id: "desc" } });
  const courses = await prisma.course.findMany({ where: { status: "published" }, orderBy: { title: "asc" } });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <h1 className="font-display font-bold text-3xl">Settings</h1>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Coupons</h2>
        <form action={createCouponAction} className="grid sm:grid-cols-4 gap-2 mb-5">
          <input name="code" required placeholder="CODE" className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm uppercase" />
          <select name="discountType" className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm">
            <option value="percentage">% off</option>
            <option value="fixed">ZMW off</option>
          </select>
          <input name="discountValue" type="number" required placeholder="Value" className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm" />
          <input name="usageLimit" type="number" placeholder="Usage limit (optional)" className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm" />
          <button className="sm:col-span-4 bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
            Create coupon
          </button>
        </form>
        <div className="border border-[var(--line-strong)] rounded overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper-sunk)]">
              <tr>
                <th className="text-left px-3 py-2">Code</th>
                <th className="text-left px-3 py-2">Discount</th>
                <th className="text-left px-3 py-2">Used</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id} className="border-t border-[var(--line)]">
                  <td className="px-3 py-2 font-mono">{c.code}</td>
                  <td className="px-3 py-2">{c.discountType === "percentage" ? `${c.discountValue}%` : formatZmw(c.discountValue)}</td>
                  <td className="px-3 py-2 font-mono">
                    {c.timesUsed}
                    {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                  </td>
                  <td className="px-3 py-2">
                    <span className={c.active ? "text-[var(--good)]" : "text-[var(--slate)]"}>{c.active ? "active" : "inactive"}</span>
                  </td>
                  <td className="px-3 py-2">
                    <form action={toggleCouponActiveAction}>
                      <input type="hidden" name="couponId" value={c.id} />
                      <button className="text-xs font-semibold text-[var(--copper-strong)]">
                        {c.active ? "Deactivate" : "Activate"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Featured on landing page</h2>
        <div className="space-y-2">
          {courses.map((c) => (
            <div key={c.id} className="flex items-center justify-between border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded px-4 py-2.5 text-sm">
              <span>{c.title}</span>
              <form action={toggleFeaturedAction}>
                <input type="hidden" name="courseId" value={c.id} />
                <button className={`text-xs font-semibold ${c.isFeatured ? "text-[var(--good)]" : "text-[var(--slate)]"}`}>
                  {c.isFeatured ? "★ Featured" : "☆ Feature this"}
                </button>
              </form>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
