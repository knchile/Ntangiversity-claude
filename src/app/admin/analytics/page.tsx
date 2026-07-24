import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { HorizontalBarChart, TrendBarChart } from "@/components/charts";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

function dayBuckets(days: number) {
  const buckets: Record<string, number> = {};
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    buckets[d.toISOString().slice(0, 10)] = 0;
  }
  return buckets;
}

export default async function AdminAnalyticsPage() {
  const courses = await prisma.course.findMany({ where: { status: "published" } });

  const withStats = await Promise.all(
    courses.map(async (c) => {
      const [enrollmentCount, completedCount, revenue] = await Promise.all([
        prisma.enrollment.count({ where: { courseId: c.id } }),
        prisma.enrollment.count({ where: { courseId: c.id, status: "completed" } }),
        prisma.payment.aggregate({ where: { enrollment: { courseId: c.id }, status: "successful" }, _sum: { amount: true } }),
      ]);
      return {
        title: c.title,
        enrollmentCount,
        completionRate: enrollmentCount ? Math.round((completedCount / enrollmentCount) * 100) : 0,
        revenue: revenue._sum.amount ?? 0,
      };
    })
  );

  const byEnrollment = [...withStats].sort((a, b) => b.enrollmentCount - a.enrollmentCount);
  const top5 = byEnrollment.slice(0, 5);
  const byRevenue = [...withStats].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

  const totalRevenue = withStats.reduce((s, c) => s + c.revenue, 0);
  const totalEnrollments = withStats.reduce((s, c) => s + c.enrollmentCount, 0);
  const last30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [enrollmentsLast30, revenueLast30, recentEnrollments, recentPayments] = await Promise.all([
    prisma.enrollment.count({ where: { enrolledAt: { gte: last30 } } }),
    prisma.payment.aggregate({ where: { status: "successful", createdAt: { gte: last30 } }, _sum: { amount: true } }),
    prisma.enrollment.findMany({ where: { enrolledAt: { gte: last30 } }, select: { enrolledAt: true } }),
    prisma.payment.findMany({
      where: { status: "successful", createdAt: { gte: last30 } },
      select: { createdAt: true, amount: true },
    }),
  ]);

  const enrollmentBuckets = dayBuckets(30);
  for (const e of recentEnrollments) {
    const key = e.enrolledAt.toISOString().slice(0, 10);
    if (key in enrollmentBuckets) enrollmentBuckets[key]++;
  }
  const enrollmentTrend = Object.entries(enrollmentBuckets).map(([date, value]) => ({
    label: date.slice(5),
    value,
  }));

  const revenueBuckets = dayBuckets(30);
  for (const p of recentPayments) {
    const key = p.createdAt.toISOString().slice(0, 10);
    if (key in revenueBuckets) revenueBuckets[key] += p.amount;
  }
  const revenueTrend = Object.entries(revenueBuckets).map(([date, value]) => ({ label: date.slice(5), value }));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <AutoRefresh intervalMs={30000} />
      <h1 className="font-display font-bold text-3xl">Platform analytics</h1>

      <div className="grid sm:grid-cols-4 gap-4">
        {[
          ["Total enrollments", totalEnrollments],
          ["Total revenue", formatZmw(totalRevenue)],
          ["Enrollments (30d)", enrollmentsLast30],
          ["Revenue (30d)", formatZmw(revenueLast30._sum.amount ?? 0)],
        ].map(([label, value]) => (
          <div key={label as string} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
            <div className="text-xs font-mono uppercase text-[var(--slate)] mb-1">{label}</div>
            <div className="font-display font-bold text-2xl">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-8">
        <section className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
          <h2 className="font-display font-bold text-lg mb-4">Enrollments — last 30 days</h2>
          <TrendBarChart data={enrollmentTrend} />
        </section>
        <section className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
          <h2 className="font-display font-bold text-lg mb-4">Revenue — last 30 days</h2>
          <TrendBarChart data={revenueTrend} formatValue={(v) => formatZmw(v)} />
        </section>
      </div>

      <div className="grid sm:grid-cols-2 gap-8">
        <section className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
          <h2 className="font-display font-bold text-lg mb-4">Top 5 by enrollment</h2>
          <HorizontalBarChart data={top5.map((c) => ({ label: c.title, value: c.enrollmentCount }))} />
        </section>
        <section className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
          <h2 className="font-display font-bold text-lg mb-4">Top 5 by revenue</h2>
          <HorizontalBarChart data={byRevenue.map((c) => ({ label: c.title, value: c.revenue }))} formatValue={(v) => formatZmw(v)} />
        </section>
      </div>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Completion rate by course</h2>
        <div className="border border-[var(--line-strong)] rounded overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper-sunk)]">
              <tr>
                <th className="text-left px-3 py-2">Course</th>
                <th className="text-left px-3 py-2">Enrollments</th>
                <th className="text-left px-3 py-2">Completion rate</th>
                <th className="text-left px-3 py-2">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {withStats.map((c) => (
                <tr key={c.title} className="border-t border-[var(--line)]">
                  <td className="px-3 py-2">{c.title}</td>
                  <td className="px-3 py-2 font-mono">{c.enrollmentCount}</td>
                  <td className="px-3 py-2 font-mono">{c.completionRate}%</td>
                  <td className="px-3 py-2 font-mono">{formatZmw(c.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
