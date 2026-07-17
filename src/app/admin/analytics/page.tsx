import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";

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
  const bottom5 = [...byEnrollment].reverse().slice(0, 5);

  const totalRevenue = withStats.reduce((s, c) => s + c.revenue, 0);
  const totalEnrollments = withStats.reduce((s, c) => s + c.enrollmentCount, 0);
  const last30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [enrollmentsLast30, revenueLast30] = await Promise.all([
    prisma.enrollment.count({ where: { enrolledAt: { gte: last30 } } }),
    prisma.payment.aggregate({ where: { status: "successful", createdAt: { gte: last30 } }, _sum: { amount: true } }),
  ]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">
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
        <section>
          <h2 className="font-display font-bold text-lg mb-3">Top 5 by enrollment</h2>
          <ol className="space-y-2 text-sm">
            {top5.map((c) => (
              <li key={c.title} className="flex justify-between border-b border-[var(--line)] pb-2">
                <span>{c.title}</span>
                <span className="font-mono">{c.enrollmentCount}</span>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="font-display font-bold text-lg mb-3">Bottom 5 by enrollment</h2>
          <ol className="space-y-2 text-sm">
            {bottom5.map((c) => (
              <li key={c.title} className="flex justify-between border-b border-[var(--line)] pb-2">
                <span>{c.title}</span>
                <span className="font-mono">{c.enrollmentCount}</span>
              </li>
            ))}
          </ol>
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
