import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { deleteCourseAction, archiveCourseAction, getCourseActivityCounts } from "@/actions/admin";

const LABELS: Record<string, string> = {
  enrollments: "enrollment",
  certificates: "certificate",
  reviews: "review",
  payments: "payment",
  bundleUses: "bundle inclusion",
  subscriptionUses: "Pro inclusion",
  events: "calendar event",
  consultations: "consultation booking",
  questions: "student question",
};

export default async function ConfirmDeleteCoursePage({ params }: { params: { id: string } }) {
  const course = await prisma.course.findUnique({ where: { id: params.id } });
  if (!course) notFound();

  const counts = await getCourseActivityCounts(course.id);
  const activity = Object.entries(counts).filter(([, n]) => n > 0);
  const isSafe = activity.length === 0;

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Delete course</h1>
      <p className="text-[var(--ink-soft)] mb-6">
        This permanently deletes <strong>{course.title}</strong> and its modules, lessons, and quiz questions. This
        cannot be undone.
      </p>

      {!isSafe && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm space-y-2">
          <p>
            This course has real activity on it, so deleting it would destroy student records — it can&apos;t be
            deleted here:
          </p>
          <ul className="list-disc list-inside">
            {activity.map(([key, n]) => (
              <li key={key}>
                {n} {LABELS[key] ?? key}
                {n === 1 ? "" : "s"}
              </li>
            ))}
          </ul>
          <p>
            Use <strong>Archive</strong> instead — it removes the course from the public catalog and homepage
            immediately, without touching anyone who&apos;s already enrolled or certified.
          </p>
        </div>
      )}

      <div className="flex gap-3">
        <Link
          href="/admin/courses"
          className="flex-1 text-center border border-[var(--line-strong)] font-semibold rounded px-4 py-2.5 hover:bg-[var(--paper-sunk)]"
        >
          Cancel
        </Link>
        {isSafe ? (
          <form action={deleteCourseAction} className="flex-1">
            <input type="hidden" name="courseId" value={course.id} />
            <button
              type="submit"
              className="w-full bg-[var(--crit)] hover:opacity-90 text-white font-semibold rounded px-4 py-2.5"
            >
              Delete permanently
            </button>
          </form>
        ) : (
          <form action={archiveCourseAction} className="flex-1">
            <input type="hidden" name="courseId" value={course.id} />
            <button
              type="submit"
              className="w-full bg-[var(--warn)] hover:opacity-90 text-white font-semibold rounded px-4 py-2.5"
            >
              Archive instead
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
