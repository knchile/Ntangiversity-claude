import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createCourseAction } from "@/actions/instructor";
import { CATEGORY_LABELS, formatZmw } from "@/lib/format";

const STATUS_STYLE: Record<string, string> = {
  draft: "text-[var(--slate)]",
  pending_review: "text-[var(--warn)]",
  published: "text-[var(--good)]",
  archived: "text-[var(--slate)]",
};

export default async function InstructorStudioPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) redirect("/instructor/apply");

  const courses = await prisma.course.findMany({
    where: { instructorId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const stats = await Promise.all(
    courses.map(async (c) => {
      const [enrollmentCount, completedCount, revenue] = await Promise.all([
        prisma.enrollment.count({ where: { courseId: c.id } }),
        prisma.enrollment.count({ where: { courseId: c.id, status: "completed" } }),
        prisma.payment.aggregate({
          where: { enrollment: { courseId: c.id }, status: "successful" },
          _sum: { amount: true },
        }),
      ]);
      return {
        course: c,
        enrollmentCount,
        completionRate: enrollmentCount ? Math.round((completedCount / enrollmentCount) * 100) : 0,
        revenue: revenue._sum.amount ?? 0,
      };
    })
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display font-bold text-3xl">Instructor Studio</h1>
        <div className="flex items-center gap-4">
          <Link href="/instructor/availability" className="text-sm font-semibold text-[var(--copper-strong)]">
            Consultations
          </Link>
          <Link href="/instructor/messages" className="text-sm font-semibold text-[var(--copper-strong)]">
            Messages
          </Link>
          <span className="text-sm text-[var(--ink-soft)]">{user.fullName}</span>
        </div>
      </div>

      <section className="mb-10 border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
        <h2 className="font-display font-bold text-lg mb-3">Create a new course</h2>
        <form action={createCourseAction} className="grid sm:grid-cols-4 gap-3">
          <input
            name="title"
            required
            placeholder="Course title"
            className="sm:col-span-2 rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
          />
          <select name="category" className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm">
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select name="level" className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm">
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <input
            name="priceZmw"
            type="number"
            min={0}
            step="1"
            placeholder="Price (ZMW, 0 = free)"
            className="sm:col-span-3 rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
          />
          <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
            Create draft
          </button>
        </form>
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-3">Your courses</h2>
        {stats.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">No courses yet — create your first one above.</p>
        ) : (
          <div className="space-y-3">
            {stats.map(({ course, enrollmentCount, completionRate, revenue }) => (
              <Link
                key={course.id}
                href={`/instructor/courses/${course.id}`}
                className="block border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 hover:bg-[var(--paper-sunk)]"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-display font-semibold">{course.title}</span>
                  <span className={`text-xs font-mono uppercase ${STATUS_STYLE[course.status]}`}>{course.status}</span>
                </div>
                <div className="text-sm text-[var(--ink-soft)] font-mono">
                  {enrollmentCount} enrolled · {completionRate}% completion · {formatZmw(revenue)} revenue
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
