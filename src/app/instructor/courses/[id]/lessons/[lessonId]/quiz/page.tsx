import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { addQuizQuestionAction } from "@/actions/instructor";

export default async function ManageQuizPage({
  params,
  searchParams,
}: {
  params: { id: string; lessonId: string };
  searchParams: { added?: string };
}) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) redirect("/login");

  const lesson = await prisma.lesson.findUnique({
    where: { id: params.lessonId },
    include: { module: { include: { course: true } } },
  });
  if (!lesson || (lesson.module.course.instructorId !== user.id && user.role !== "admin")) notFound();

  const questions = await prisma.quizQuestion.findMany({ where: { lessonId: lesson.id }, orderBy: { orderIndex: "asc" } });

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-display font-bold text-2xl mb-1">Quiz questions</h1>
        <p className="text-sm text-[var(--ink-soft)]">{lesson.title}</p>
      </div>

      {searchParams.added && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">Question added.</div>
      )}

      <div className="space-y-3">
        {questions.map((q, i) => (
          <div key={q.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 text-sm">
            <div className="font-semibold mb-1">
              {i + 1}. {q.questionText}
            </div>
            <div className="text-[var(--ink-soft)]">
              Options: {(JSON.parse(q.options) as string[]).join(" · ")}
            </div>
            <div className="text-[var(--pine)] font-mono text-xs mt-1">Correct: {q.correctAnswer}</div>
          </div>
        ))}
      </div>

      <form action={addQuizQuestionAction} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 space-y-3">
        <input type="hidden" name="courseId" value={params.id} />
        <input type="hidden" name="lessonId" value={lesson.id} />
        <div>
          <label className="block text-sm font-medium mb-1">Question</label>
          <input name="questionText" required className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Type</label>
          <select name="questionType" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm">
            <option value="multiple_choice">Multiple choice</option>
            <option value="true_false">True / False</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Options (one per line, ignored for True/False)</label>
          <textarea name="options" rows={3} className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Correct answer (must match an option exactly)</label>
          <input name="correctAnswer" required className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
        </div>
        <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
          Add question
        </button>
      </form>
    </div>
  );
}
