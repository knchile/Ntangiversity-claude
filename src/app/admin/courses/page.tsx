import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import { approveCourseAction, rejectCourseAction, archiveCourseAction, restoreCourseAction } from "@/actions/admin";

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: {
    approved?: string;
    rejected?: string;
    archived?: string;
    restored?: string;
    deleted?: string;
    deleteError?: string;
  };
}) {
  const pending = await prisma.course.findMany({
    where: { status: "pending_review" },
    include: { instructor: true },
    orderBy: { createdAt: "asc" },
  });
  const allCourses = await prisma.course.findMany({ include: { instructor: true }, orderBy: { createdAt: "desc" } });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <h1 className="font-display font-bold text-3xl">Course approvals</h1>

      {(searchParams.approved || searchParams.rejected || searchParams.archived || searchParams.restored || searchParams.deleted) && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          {searchParams.approved && "Course approved and published."}
          {searchParams.rejected && "Course sent back to draft with feedback."}
          {searchParams.archived && "Course archived — removed from the public catalog. Anyone already enrolled keeps access."}
          {searchParams.restored && "Course restored and published again."}
          {searchParams.deleted && "Course deleted permanently."}
        </div>
      )}
      {searchParams.deleteError && (
        <div className="border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.deleteError === "1" ? "Course not found." : searchParams.deleteError}
        </div>
      )}

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Pending review ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">Nothing waiting — the queue is clear.</p>
        ) : (
          <div className="space-y-4">
            {pending.map((c) => (
              <div key={c.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <Link href={`/courses/${c.slug}`} className="font-display font-bold hover:underline">
                      {c.title}
                    </Link>
                    <div className="text-sm text-[var(--ink-soft)]">
                      by {c.instructor.fullName} · {c.isFree ? "Free" : formatZmw(c.priceZmw)}
                    </div>
                  </div>
                  <Link href={`/instructor/courses/${c.id}`} className="text-sm font-semibold text-[var(--copper-strong)] whitespace-nowrap">
                    Edit curriculum →
                  </Link>
                </div>
                <div className="flex flex-wrap gap-3">
                  <form action={approveCourseAction}>
                    <input type="hidden" name="courseId" value={c.id} />
                    <button className="bg-[var(--good)] text-white font-semibold rounded px-4 py-2 text-sm">Approve</button>
                  </form>
                  <details className="flex-1">
                    <summary className="cursor-pointer text-sm text-[var(--crit)] font-semibold py-2">Reject with feedback</summary>
                    <form action={rejectCourseAction} className="flex gap-2 mt-2">
                      <input type="hidden" name="courseId" value={c.id} />
                      <input
                        name="feedback"
                        required
                        placeholder="What needs to change?"
                        className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-1.5 text-sm"
                      />
                      <button className="bg-[var(--crit)] text-white rounded px-4 py-1.5 text-sm font-semibold">Send back</button>
                    </form>
                  </details>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">All courses</h2>
        <div className="border border-[var(--line-strong)] rounded overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper-sunk)]">
              <tr>
                <th className="text-left px-3 py-2">Title</th>
                <th className="text-left px-3 py-2">Instructor</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Price</th>
                <th className="text-left px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {allCourses.map((c) => (
                <tr key={c.id} className="border-t border-[var(--line)]">
                  <td className="px-3 py-2">{c.title}</td>
                  <td className="px-3 py-2">{c.instructor.fullName}</td>
                  <td className="px-3 py-2 font-mono text-xs uppercase">{c.status}</td>
                  <td className="px-3 py-2 font-mono">{c.isFree ? "Free" : formatZmw(c.priceZmw)}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      <Link href={`/instructor/courses/${c.id}`} className="text-xs font-semibold text-[var(--copper-strong)]">
                        Edit →
                      </Link>
                      {c.status === "archived" ? (
                        <form action={restoreCourseAction}>
                          <input type="hidden" name="courseId" value={c.id} />
                          <button className="text-xs font-semibold text-[var(--good)]">Restore</button>
                        </form>
                      ) : (
                        <form action={archiveCourseAction}>
                          <input type="hidden" name="courseId" value={c.id} />
                          <button className="text-xs font-semibold text-[var(--warn)]">Archive</button>
                        </form>
                      )}
                      <Link href={`/admin/courses/${c.id}/delete`} className="text-xs font-semibold text-[var(--crit)]">
                        Delete
                      </Link>
                    </div>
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
