import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCourseProgressPercent } from "@/lib/progress";
import { getOrderedLessons } from "@/lib/learn";
import { CATEGORY_LABELS, ENROLLMENT_SOURCE_LABEL, formatZmw, formatDate, formatDateTime } from "@/lib/format";
import { PRO_MONTHLY_PRICE_ZMW } from "@/lib/pricing";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [enrollments, certificates, payments, subscription, referralRewards, consultations] = await Promise.all([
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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <h1 className="font-display font-bold text-3xl">Welcome back, {user.fullName.split(" ")[0]}</h1>

      {inProgress && continueLessonId && (
        <section>
          <h2 className="font-display font-bold text-lg mb-3 text-[var(--pine)]">Continue learning</h2>
          <Link
            href={`/learn/${inProgress.id}/${continueLessonId}`}
            className="block border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5 hover:bg-[var(--paper-sunk)]"
          >
            <div className="font-display font-bold text-lg mb-2">{inProgress.course.title}</div>
            <div className="h-2 rounded-full bg-[var(--line-strong)] overflow-hidden mb-1">
              <div className="h-full bg-[var(--pine)]" style={{ width: `${inProgress.progress}%` }} />
            </div>
            <div className="text-xs font-mono text-[var(--slate)]">{inProgress.progress}% complete · Resume →</div>
          </Link>
        </section>
      )}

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
                  className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 hover:bg-[var(--paper-sunk)] relative"
                >
                  {cert && (
                    <span className="absolute top-3 right-3 text-xs font-mono text-[var(--pine)] bg-[var(--pine-soft)] px-2 py-0.5 rounded">
                      🎓 certified
                    </span>
                  )}
                  <div className="font-display font-semibold mb-2 pr-16">{e.course.title}</div>
                  <div className="h-1.5 rounded-full bg-[var(--line-strong)] overflow-hidden mb-1">
                    <div className="h-full bg-[var(--pine)]" style={{ width: `${e.progress}%` }} />
                  </div>
                  <div className="text-xs font-mono text-[var(--slate)]">
                    {e.progress}% · {ENROLLMENT_SOURCE_LABEL[e.source] ?? "Enrolled"}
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
              <div key={c.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4">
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
                className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 hover:bg-[var(--paper-sunk)]"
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
        {subscription && subscription.status === "active" ? (
          <div className="border border-[var(--line-strong)] bg-[var(--pine-soft)] rounded p-4 text-sm">
            <div className="font-semibold mb-0.5">
              {subscription.interval === "annual" ? "Annual" : "Monthly"} plan — active until{" "}
              {formatDate(subscription.currentPeriodEnd)}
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
            className="block border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 hover:bg-[var(--paper-sunk)] text-sm"
          >
            Unlimited access to Pro courses for {formatZmw(PRO_MONTHLY_PRICE_ZMW)}/month →
          </Link>
        )}
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-3">Refer a friend</h2>
        <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 text-sm space-y-3">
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
              <div key={c.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 text-sm">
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
          <div className="border border-[var(--line-strong)] rounded overflow-hidden">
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
