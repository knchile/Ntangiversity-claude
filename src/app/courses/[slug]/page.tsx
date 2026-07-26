import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getOrderedLessons } from "@/lib/learn";
import { CATEGORY_LABELS, LEVEL_LABELS, ENROLLMENT_SOURCE_LABEL, formatDuration, formatZmw } from "@/lib/format";
import { CourseCard } from "@/components/CourseCard";
import { toCourseCards } from "@/lib/courses";
import { enrollFreeAction, enrollViaSubscriptionAction } from "@/actions/enrollment";
import { PRO_MONTHLY_PRICE_ZMW } from "@/lib/pricing";

const LESSON_ICON: Record<string, string> = {
  video: "▶",
  text: "▤",
  quiz: "?",
  assignment: "✎",
  live_session_link: "●",
};


export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const course = await prisma.course.findUnique({ where: { slug: params.slug } });
  if (!course || (course.status !== "published" && course.status !== "pending_review")) return {};

  const title = `${course.title} | Ntangiversity`;
  const description = course.shortPitch || course.description.slice(0, 155);

  return {
    title,
    description,
    alternates: { canonical: `/courses/${course.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      images: course.thumbnailUrl ? [{ url: course.thumbnailUrl }] : undefined,
    },
  };
}

export default async function CourseDetailPage({ params }: { params: { slug: string } }) {
  const course = await prisma.course.findUnique({
    where: { slug: params.slug },
    include: { instructor: true },
  });
  if (!course || (course.status !== "published" && course.status !== "pending_review")) notFound();

  const user = await getCurrentUser();
  const [modules, reviews, related, instructorCourses] = await Promise.all([
    prisma.module.findMany({
      where: { courseId: course.id },
      orderBy: { orderIndex: "asc" },
      include: { lessons: { orderBy: { orderIndex: "asc" } } },
    }),
    prisma.courseReview.findMany({ where: { courseId: course.id }, include: { student: true }, orderBy: { createdAt: "desc" } }),
    prisma.course.findMany({
      where: { category: course.category, status: "published", isInternal: false, id: { not: course.id } },
      take: 3,
    }),
    prisma.course.count({ where: { instructorId: course.instructorId, status: "published" } }),
  ]);
  const relatedCards = await toCourseCards(related);

  const [enrollment, subscription, proIncluded] = await Promise.all([
    user
      ? prisma.enrollment.findUnique({ where: { studentId_courseId: { studentId: user.id, courseId: course.id } } })
      : null,
    user ? prisma.subscription.findUnique({ where: { userId: user.id } }) : null,
    prisma.subscriptionCourse.findUnique({ where: { courseId: course.id } }),
  ]);
  const hasActiveSubscription = !!subscription && subscription.status === "active" && subscription.currentPeriodEnd > new Date();

  const totalLessons = modules.reduce((sum, m) => sum + m.lessons.length, 0);
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const instructorStudents = await prisma.enrollment.count({
    where: { course: { instructorId: course.instructorId } },
  });

  const orderedLessons = await getOrderedLessons(course.id);
  const firstLessonId = orderedLessons[0]?.id;

  return (
    <div className="pb-24">
      {/* Hero */}
      <section className="border-b border-[var(--line)] bg-[var(--paper-raised)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <div className="text-xs font-display font-semibold uppercase tracking-wide text-[var(--copper-strong)] mb-2">
            {CATEGORY_LABELS[course.category]}
          </div>
          {user && (user.role === "admin" || user.id === course.instructorId) && (
            <Link
              href={`/instructor/courses/${course.id}`}
              className="inline-block mb-3 text-xs font-semibold text-[var(--copper-strong)] border border-[var(--copper)] rounded-full px-3 py-1"
            >
              Edit this course →
            </Link>
          )}
          <h1 className="font-display font-bold text-3xl sm:text-4xl mb-2 text-balance">{course.title}</h1>
          {course.shortPitch && <p className="text-lg text-[var(--ink-soft)] mb-4">{course.shortPitch}</p>}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--ink-soft)] font-mono">
            <span>{LEVEL_LABELS[course.level]}</span>
            <span>·</span>
            <span>English</span>
            <span>·</span>
            <span>{formatDuration(course.totalDurationMinutes)}</span>
            {avgRating && (
              <>
                <span>·</span>
                <span>
                  ★{avgRating.toFixed(1)} ({reviews.length})
                </span>
              </>
            )}
          </div>
          <div className="mt-3 text-sm">
            by <span className="font-semibold">{course.instructor.fullName}</span>
          </div>
          <div className="mt-6 aspect-video w-full max-w-md rounded overflow-hidden border border-[var(--line-strong)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={course.thumbnailUrl} alt="" className="w-full h-full object-cover" />
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* What you'll learn */}
        <section className="py-8 border-b border-[var(--line)]">
          <h2 className="font-display font-bold text-xl mb-4">What you'll learn</h2>
          <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
            {(JSON.parse(course.learningOutcomes || "[]") as string[]).map((o) => (
              <li key={o} className="flex gap-2 text-sm">
                <span className="text-[var(--pine)]">✓</span>
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Curriculum */}
        <section className="py-8 border-b border-[var(--line)]">
          <h2 className="font-display font-bold text-xl mb-4">
            Curriculum <span className="text-[var(--slate)] font-normal text-sm">({totalLessons} lessons)</span>
          </h2>
          <div className="space-y-3">
            {modules.map((m) => (
              <details key={m.id} className="border border-[var(--line-strong)] rounded bg-[var(--paper-raised)]" open>
                <summary className="px-4 py-3 font-display font-semibold cursor-pointer flex justify-between">
                  <span>{m.title}</span>
                  <span className="text-[var(--slate)] font-mono text-xs font-normal self-center">
                    {m.lessons.length} lessons
                  </span>
                </summary>
                <ul className="border-t border-[var(--line)]">
                  {m.lessons.map((l) => (
                    <li key={l.id} className="px-4 py-2.5 flex items-center justify-between text-sm border-t border-[var(--line)] first:border-t-0">
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-[var(--pine)] w-4">{LESSON_ICON[l.lessonType] ?? "•"}</span>
                        {l.title}
                      </span>
                      {l.isPreviewable ? (
                        <span className="text-xs font-mono text-[var(--pine)]">free preview</span>
                      ) : !enrollment ? (
                        <span className="text-[var(--slate)]">🔒</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>

        {/* Instructor + Requirements */}
        <section className="py-8 border-b border-[var(--line)] grid sm:grid-cols-2 gap-6">
          <div>
            <h3 className="font-display font-bold mb-2">Your instructor</h3>
            <div className="font-semibold">{course.instructor.fullName}</div>
            <p className="text-sm text-[var(--ink-soft)] mt-1">
              {instructorCourses} published course{instructorCourses === 1 ? "" : "s"} · {instructorStudents} students taught
            </p>
          </div>
          <div>
            <h3 className="font-display font-bold mb-2">Requirements</h3>
            <p className="text-sm text-[var(--ink-soft)]">{course.requirements}</p>
          </div>
        </section>

        {/* Reviews */}
        <section className="py-8 border-b border-[var(--line)]">
          <h2 className="font-display font-bold text-xl mb-4">Reviews</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[var(--slate)]">No reviews yet — be the first to complete this course.</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="border-b border-[var(--line)] pb-4 last:border-0">
                  <div className="flex items-center gap-2 text-sm mb-1">
                    <span className="font-semibold">{r.student.fullName}</span>
                    <span className="font-mono text-[var(--copper-strong)]">{"★".repeat(r.rating)}</span>
                  </div>
                  <p className="text-sm text-[var(--ink-soft)]">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* FAQ */}
        <section className="py-8 border-b border-[var(--line)]">
          <h2 className="font-display font-bold text-xl mb-4">FAQ</h2>
          <details className="border-b border-[var(--line)] py-3">
            <summary className="cursor-pointer font-medium">Do I need a lot of data to complete this course?</summary>
            <p className="text-sm text-[var(--ink-soft)] mt-2">
              No — lessons are text-based and lightweight to load, and can be downloaded for offline reading. Any
              video lessons include a Data Saver toggle for audio-only playback.
            </p>
          </details>
          <details className="border-b border-[var(--line)] py-3">
            <summary className="cursor-pointer font-medium">How do I pay?</summary>
            <p className="text-sm text-[var(--ink-soft)] mt-2">MTN Mobile Money, Airtel Money, or Zamtel Money.</p>
          </details>
        </section>

        {/* Related */}
        {relatedCards.length > 0 && (
          <section className="py-8">
            <h2 className="font-display font-bold text-xl mb-4">Related courses</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {relatedCards.map((c) => (
                <CourseCard key={c.slug} course={c} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-[var(--line-strong)] bg-[var(--paper-raised)] px-4 sm:px-6 py-3 z-30">
        <div className="flex items-center justify-between gap-3">
          <div className="font-display font-bold text-lg">
            {enrollment ? (
              <span className="text-sm font-mono font-normal text-[var(--slate)] uppercase tracking-wide">
                {ENROLLMENT_SOURCE_LABEL[enrollment.source] ?? "Enrolled"}
              </span>
            ) : course.isFree ? (
              <span className="text-[var(--pine)]">Free</span>
            ) : (
              formatZmw(course.priceZmw)
            )}
          </div>
          {enrollment ? (
            <Link
              href={`/learn/${enrollment.id}/${firstLessonId}`}
              className="bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-5 py-2.5"
            >
              Continue learning
            </Link>
          ) : course.isFree ? (
            <form action={enrollFreeAction}>
              <input type="hidden" name="courseId" value={course.id} />
              <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-5 py-2.5">
                Enroll free
              </button>
            </form>
          ) : proIncluded && hasActiveSubscription ? (
            <form action={enrollViaSubscriptionAction}>
              <input type="hidden" name="courseId" value={course.id} />
              <button className="bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-5 py-2.5">
                Start learning — included with Pro
              </button>
            </form>
          ) : (
            <Link
              href={`/checkout/${course.id}`}
              className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-5 py-2.5"
            >
              Enroll — {formatZmw(course.priceZmw)}
            </Link>
          )}
        </div>
        {!enrollment && proIncluded && !hasActiveSubscription && (
          <p className="text-xs text-[var(--ink-soft)] mt-1.5">
            Included with{" "}
            <Link href="/pro" className="text-[var(--copper-strong)] font-semibold">
              Ntangiversity Pro
            </Link>{" "}
            — {formatZmw(PRO_MONTHLY_PRICE_ZMW)}/month for unlimited access to every Pro course.
          </p>
        )}
      </div>
    </div>
  );
}
