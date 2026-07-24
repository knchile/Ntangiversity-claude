import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const [
    signupsToday,
    revenueToday,
    activeLearners,
    pendingCourses,
    pendingApplications,
    stalePayments,
  ] = await Promise.all([
    prisma.user.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.payment.aggregate({ where: { status: "successful", createdAt: { gte: startOfDay } }, _sum: { amount: true } }),
    prisma.enrollment.count({ where: { status: "active" } }),
    prisma.course.count({ where: { status: "pending_review" } }),
    prisma.instructorApplication.count({ where: { status: "pending" } }),
    prisma.payment.count({ where: { status: { in: ["pending", "failed"] }, createdAt: { lt: oneHourAgo } } }),
  ]);

  const actionItems = pendingCourses + pendingApplications + stalePayments;

  const stat = (label: string, value: string | number) => (
    <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
      <div className="text-xs font-mono uppercase text-[var(--slate)] mb-1">{label}</div>
      <div className="font-display font-bold text-2xl">{value}</div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <AutoRefresh intervalMs={20000} />
      <h1 className="font-display font-bold text-3xl">Overview</h1>

      <div className="grid sm:grid-cols-4 gap-4">
        {stat("Signups today", signupsToday)}
        {stat("Revenue today", formatZmw(revenueToday._sum.amount ?? 0))}
        {stat("Active learners", activeLearners)}
        {stat("Needs action", actionItems)}
      </div>

      {actionItems > 0 && (
        <div className="border-l-2 border-[var(--warn)] bg-[var(--copper-soft)] rounded p-4 space-y-2 text-sm">
          {pendingCourses > 0 && (
            <div>
              <Link href="/admin/courses" className="font-semibold text-[var(--copper-strong)]">
                {pendingCourses} course{pendingCourses === 1 ? "" : "s"} awaiting approval →
              </Link>
            </div>
          )}
          {pendingApplications > 0 && (
            <div>
              <Link href="/admin/instructor-applications" className="font-semibold text-[var(--copper-strong)]">
                {pendingApplications} instructor application{pendingApplications === 1 ? "" : "s"} to review →
              </Link>
            </div>
          )}
          {stalePayments > 0 && (
            <div>
              <Link href="/admin/payments" className="font-semibold text-[var(--copper-strong)]">
                {stalePayments} payment{stalePayments === 1 ? "" : "s"} stuck pending/failed over 1 hour →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
