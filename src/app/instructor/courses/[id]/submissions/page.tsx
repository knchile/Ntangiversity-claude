import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { reviewSubmissionAction } from "@/actions/instructor";

export default async function SubmissionsPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { reviewed?: string };
}) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) redirect("/login");

  const course = await prisma.course.findUnique({ where: { id: params.id } });
  if (!course || (course.instructorId !== user.id && user.role !== "admin")) notFound();

  const submissions = await prisma.assignmentSubmission.findMany({
    where: { lesson: { module: { courseId: params.id } } },
    include: { student: true, lesson: true },
    orderBy: { submittedAt: "desc" },
  });

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="font-display font-bold text-2xl">Assignment submissions</h1>
      <p className="text-sm text-[var(--ink-soft)]">{course.title}</p>

      {searchParams.reviewed && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">Feedback saved.</div>
      )}

      {submissions.length === 0 ? (
        <p className="text-sm text-[var(--ink-soft)]">No submissions yet.</p>
      ) : (
        <div className="space-y-4">
          {submissions.map((s) => (
            <div key={s.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-semibold">{s.student.fullName}</span>
                <span className={`text-xs font-mono uppercase ${s.status === "reviewed" ? "text-[var(--good)]" : "text-[var(--warn)]"}`}>
                  {s.status}
                </span>
              </div>
              <div className="text-xs text-[var(--slate)] mb-2">{s.lesson.title}</div>
              <p className="text-sm whitespace-pre-wrap mb-3">{s.textResponse}</p>
              {s.feedback && <p className="text-sm text-[var(--pine)] mb-3">Feedback: {s.feedback}</p>}
              {s.status !== "reviewed" && (
                <form action={reviewSubmissionAction} className="flex gap-2">
                  <input type="hidden" name="courseId" value={params.id} />
                  <input type="hidden" name="submissionId" value={s.id} />
                  <input name="feedback" placeholder="Leave feedback..." className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-1.5 text-sm" />
                  <button className="bg-[var(--pine)] text-white rounded px-4 py-1.5 text-sm font-semibold">Mark reviewed</button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
