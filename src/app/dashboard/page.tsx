import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCourseProgressPercent } from "@/lib/progress";
import { getOrderedLessons } from "@/lib/learn";
import { computeStreakDays } from "@/lib/streak";
import { CATEGORY_LABELS, ENROLLMENT_SOURCE_LABEL, formatZmw, formatDate, formatDateTime } from "@/lib/format";
import { PRO_MONTHLY_PRICE_ZMW } from "@/lib/pricing";
import { ProgressRing } from "@/components/ProgressRing";
import { PurchaseConversionPixel } from "@/components/PurchaseConversionPixel";

// Fixed weekly target used for the "weekly goal" widget below. There's no
// per-user configurable goal in the schema (and this pass deliberately
// doesn't add one) — a flat, sensible default keeps the widget honest
// without inventing a settings feature that doesn't exist yet.
const WEEKLY_LESSON_GOAL = 5;

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [enrollments, certificates, payments, subscription, referralRewards, consultations, completedProgress] =
    await Promise.all([
      prisma.enrollment.findMany({
        where: { studentId: user.id },
        include: { course: true },
        orderBy: { enrolledAt: "desc" },
      }),
      prisma.certificate.findMany({ where: { studentId: user.id }, include: { course: true } }),
      prisma.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
      prisma.subscription.findUnique({ where: { userId: user.id } }),
      prisma.referralReward.findMany({ where: { referrerId: user.id } }),
      prisma.consultationBooking.findMany({
        where: { studentId: user.id, status: "confirmed" },
        include: { instructor: true, course: true, slot: true },
        orderBy: { slot: { startsAt: "asc" } },
      }),
      prisma.lessonProgress.findMany({
        where: { enrollment: { studentId: user.id }, status: "completed", completedAt: { not: null } },
        select: { completedAt: true },
      }),
    ]);

  const withProgress = await Promise.all(
    enrollments.map(async (e) => ({
      ...e,
      progress: await getCourseProgressPercent(e.id, e.courseId),
    }))
  );

  const inProgress = withProgress
    .filter((e) => e.status === "active" && e.progress < 100)
    .sort((a, b) => b.enrolledAt.getTime() - a.enrolledAt.getTime())[0];

  let continueLessonId: string | null = null;
  if (inProgress) {
    const lessons = await getOrderedLessons(inProgress.courseId);
    const firstIncomplete = await prisma.lesson.findFirst({
      where: {
        module: { courseId: inProgress.courseId },
        lessonProgress: { none: { enrollmentId: inProgress.id, status: "completed" } },
      },
      include: { module: true },
    });
    continueLessonId = firstIncomplete?.id ?? lessons[0]?.id ?? null;
  }

  const interests = (JSON.parse(user.interests || "[]") as string[]) ?? [];
  const enrolledCourseIds = enrollments.map((e) => e.courseId);
  const recommended = await prisma.course.findMany({
    where: {
      status: "published",
      isInternal: false,
      id: { notIn: enrolledCourseIds },
      ...(interests.length ? { category: { in: interests } } : {}),
    },
    take: 3,
  });

  const certByCourse = new Map(certificates.map((c) => [c.courseId, c]));
  const referralLink = `https://www.ntangiversity.com/signup?ref=${user.referralCode}`;

  // ---- Derived stats — all computed from data the app already records,
  // nothing new stored anywhere. ----
  const completedAtDates = completedProgress.map((p) => p.completedAt!);
  const streakDays = computeStreakDays(completedAtDates);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const lessonsThisWeek = completedAtDates.filter((d) => d >= sevenDaysAgo).length;
  const coursesInProgressCount = withProgress.filter((e) => e.status === "active" && e.progress < 100).length;
  const isProActive = Boolean(subscription && subscription.status === "active");

  const achievements = [
    { icon: "🎓", label: "First Certificate", earned: certificates.length >= 1 },
    { icon: "📚", label: "3 Courses Enrolled", earned: enrollments.length >= 3 },
    { icon: "🔥", label: "7-Day Streak", earned: streakDays >= 7 },
    { icon: "🤝", label: "First Referral", earned: referralRewards.length >= 1 },
    { icon: "⭐", label: "Pro Member", earned: isProActive },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <Suspense fallback={null}>
        <PurchaseConversionPixel triggerParam="proActive" />
      </Suspense>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display font-bold text-3xl">Welcome back, {user.fullName.split(" ")[0]}</h1>
        {streakDays > 0 && (
          <span className="badge bg-[var(--copper-soft)] text-[var(--copper-strong)] text-sm">
            🔥 {streakDays}-day streak
          </span>
        )}
      </div>

      {/* Stat tiles */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Day streak", value: streakDays, accent: "copper" },
          { label: "Lessons completed", value: completedAtDates.length, accent: "pine" },
          { label: "Certificates", value: certificates.length, accent: "copper" },
          { label: "In progress", value: coursesInProgressCount, accent: "pine" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-[var(--line-strong)] bg-[var(--paper-raised)] p-4">
            <div
              className={`font-display font-bold text-2xl mb-0.5 ${
                stat.accent === "pine" ? "text-[var(--pine)]" : "text-[var(--copper-strong)]"
              }`}
            >
              {stat.value}
            </div>
            <div className="text-xs text-[var(--slate)]">{stat.label}</div>
          </div>
        ))}
      </section>

      {inProgress && continueLessonId && (
        <section>
          <h2 className="font-display font-bold text-lg mb-3 text-[var(--pine)]">Continue learning</h2>
          <Link
            href={`/learn/${inProgress.id}/${continueLessonId}`}
            className="flex items-center gap-5 border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded-lg p-5"
          >
            <ProgressRing percent={inProgress.progress} size={72} strokeWidth={6}>
              <span className="font-display font-bold text-sm">{inProgress.progress}%</span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <div className="font-display font-bold text-lg mb-1 truncate">{inProgress.course.title}</div>
              <div className="text-sm text-[var(--slate)]">Resume where you left off →</div>
            </div>
          </Link>
        </section>
      )}

      {/* Weekly goal */}
      <section>
        <h2 className="font-display font-bold text-lg mb-3">This week's goal</h2>
        <div className="flex items-center gap-5 border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded-lg p-5">
          <ProgressRing
            percent={Math.min(100, (lessonsThisWeek / WEEKLY_LESSON_GOAL) * 100)}
            size={56}
            strokeWidth={5}
            color={lessonsThisWeek >= WEEKLY_LESSON_GOAL ? "var(--pine)" : "var(--copper)"}
          >
            <span className="text-xs font-display font-bold">
              {lessonsThisWeek}/{WEEKLY_LESSON_GOAL}
            </span>
          </ProgressRing>
          <div>
            <div className="font-display font-semibold mb-0.5">
              {lessonsThisWeek >= WEEKLY_LESSON_GOAL
                ? "Goal reached — nice work this week."
                : `${WEEKLY_LESSON_GOAL - lessonsThisWeek} more lesson${WEEKLY_LESSON_GOAL - lessonsThisWeek === 1 ? "" : "s"} to hit your weekly goal.`}
            </div>
            <p className="text-sm text-[var(--ink-soft)]">{WEEKLY_LESSON_GOAL} lessons completed per week keeps momentum going.</p>
          </div>
        </div>
      </section>

      {/* Achievements */}
      <section>
        <h2 className="font-display font-bold text-lg mb-3">Achievements</h2>
        <div className="flex flex-wrap gap-2.5">
          {achievements.map((a) => (
            <span
              key={a.label}
              className={`badge ${
                a.earned ? "bg-[var(--pine-soft)] text-[var(--pine)]" : "bg-[var(--paper-sunk)] text-[var(--slate)] opacity-60"
              }`}
            >
              <span className={a.earned ? "" : "grayscale"}>{a.icon}</span> {a.label}
            </span>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-3">My courses</h2>
        {withProgress.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">
            You haven't enrolled in anything yet.{" "}
            <Link href="/courses" className="text-[var(--copper-strong)] font-medium">
              Browse courses →
            </Link>
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {withProgress.map((e) => {
              const cert = certByCourse.get(e.courseId);
              return (
                <Link
                  key={e.id}
                  href={`/courses/${e.course.slug}`}
                  className="flex items-center gap-4 border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded-lg p-4"
                >
                  <ProgressRing percent={e.progress} size={48} strokeWidth={4}>
                    <span className="text-[0.65rem] font-display font-bold">{e.progress}%</span>
                  </ProgressRing>
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-semibold mb-1 truncate">{e.course.title}</div>
                    <div className="flex items-center gap-2 text-xs font-mono text-[var(--slate)]">
                      <span>{ENROLLMENT_SOURCE_LABEL[e.source] ?? "Enrolled"}</span>
                      {cert && (
                        <span className="text-[var(--pine)] bg-[var(--pine-soft)] px-1.5 py-0.5 rounded">
                          🎓 certified
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {certificates.length > 0 && (
        <section>
          <h2 className="font-display font-bold text-lg mb-3">Certificates</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {certificates.map((c) => (
              <div key={c.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded-lg p-4">
                <div className="font-display font-semibold mb-1">{c.course.title}</div>
                <div className="text-xs font-mono text-[var(--slate)] mb-3">{c.certificateNumber}</div>
                <div className="flex gap-3 text-sm">
                  <Link href={`/verify/${c.certificateNumber}`} className="text-[var(--copper-strong)] font-medium">
                    View / verify →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {recommended.length > 0 && (
        <section>
          <h2 className="font-display font-bold text-lg mb-3">Recommended for you</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {recommended.map((c) => (
              <Link
                key={c.id}
                href={`/courses/${c.slug}`}
                className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded-lg p-4"
              >
                <div className="text-xs uppercase text-[var(--copper-strong)] font-semibold mb-1">
                  {CATEGORY_LABELS[c.category]}
                </div>
                <div className="font-display font-semibold">{c.title}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="font-display font-bold text-lg mb-3">Ntangiversity Pro</h2>
        {isProActive ? (
          <div className="border border-[var(--line-strong)] bg-[var(--pine-soft)] rounded-lg p-4 text-sm">
            <div className="font-semibold mb-0.5">
              {subscription!.interval === "annual" ? "Annual" : "Monthly"} plan — active until{" "}
              {formatDate(subscription!.currentPeriodEnd)}
            </div>
            <p className="text-[var(--ink-soft)]">
              You have access to every Pro-included course, no extra payment needed.{" "}
              <Link href="/courses" className="text-[var(--copper-strong)] font-medium">
                Browse the catalog →
              </Link>
            </p>
          </div>
        ) : (
          <Link
            href="/pro"
            className="block border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded-lg p-4 text-sm"
          >
            Unlimited access to Pro courses for {formatZmw(PRO_MONTHLY_PRICE_ZMW)}/month →
          </Link>
        )}
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-3">Refer a friend</h2>
        <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded-lg p-4 text-sm space-y-3">
          <p className="text-[var(--ink-soft)]">
            Share your link. When someone you refer completes their first paid course or subscription, you get a{" "}
            <strong className="text-[var(--ink)]">free month of Ntangiversity Pro</strong> — automatically, no
            action needed.
          </p>
          <input
            readOnly
            value={referralLink}
            className="w-full font-mono text-sm rounded border border-[var(--line-strong)] bg-[var(--paper-sunk)] px-3 py-2"
          />
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Learning AI and digital skills on Ntangiversity has been great — join with my link and we both benefit: ${referralLink}`
              )}`}
              className="inline-block bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-4 py-2 text-sm"
            >
              Share on WhatsApp
            </a>
            <span className="text-[var(--ink-soft)]">
              {referralRewards.length} free month{referralRewards.length === 1 ? "" : "s"} earned so far
            </span>
          </div>
        </div>
      </section>

      {consultations.length > 0 && (
        <section>
          <h2 className="font-display font-bold text-lg mb-3">Upcoming consultations</h2>
          <div className="space-y-2">
            {consultations.map((c) => (
              <div key={c.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded-lg p-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold">{c.instructor.fullName}</span>
                  <span className="font-mono text-xs text-[var(--slate)]">
                    {formatDateTime(c.slot.startsAt)}
                  </span>
                </div>
                {c.course && <div className="text-xs text-[var(--copper-strong)] font-semibold mt-0.5">{c.course.title}</div>}
                {c.topic && <p className="text-[var(--ink-soft)] mt-1">{c.topic}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {payments.length > 0 && (
        <section>
          <h2 className="font-display font-bold text-lg mb-3">Payments</h2>
          <div className="border border-[var(--line-strong)] rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[var(--paper-sunk)]">
                <tr>
                  <th className="text-left px-3 py-2">Date</th>
                  <th className="text-left px-3 py-2">Method</th>
                  <th className="text-left px-3 py-2">Amount</th>
                  <th className="text-left px-3 py-2">Status</th>
                  <th className="text-left px-3 py-2">Reference</th>
                  <th className="text-left px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-t border-[var(--line)]">
                    <td className="px-3 py-2">{formatDate(p.createdAt)}</td>
                    <td className="px-3 py-2">{p.paymentMethod}</td>
                    <td className="px-3 py-2 font-mono">{formatZmw(p.amount)}</td>
                    <td className="px-3 py-2">
                      <span
                        className={
                          p.status === "successful"
                            ? "text-[var(--good)]"
                            : p.status === "pending"
                            ? "text-[var(--warn)]"
                            : "text-[var(--crit)]"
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
      )}
    </div>
  );
}
