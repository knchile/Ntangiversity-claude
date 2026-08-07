import Link from "next/link";
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { marked } from "marked";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getOrderedLessons } from "@/lib/learn";
import { getCourseProgressPercent } from "@/lib/progress";
import { markLessonCompleteAction, downloadForOfflineAction, postQuestionAction, postAnswerAction } from "@/actions/learning";
import { submitQuizAction, submitAssignmentAction } from "@/actions/assessments";
import { formatDateShort } from "@/lib/format";
import { PurchaseConversionPixel } from "@/components/PurchaseConversionPixel";

const LESSON_ICON: Record<string, string> = {
  video: "▶",
  text: "▤",
  quiz: "?",
  assignment: "✎",
  live_session_link: "●",
};

export default async function LessonPlayerPage({
  params,
  searchParams,
}: {
  params: { enrollmentId: string; lessonId: string };
  searchParams: { completed?: string; quizScore?: string; quizPassed?: string; submitted?: string; downloaded?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const enrollment = await prisma.enrollment.findUnique({
    where: { id: params.enrollmentId },
    include: { course: { include: { instructor: true } } },
  });
  if (!enrollment || enrollment.studentId !== user.id) redirect("/dashboard");

  const lessons = await getOrderedLessons(enrollment.courseId);
  const currentIndex = lessons.findIndex((l) => l.id === params.lessonId);
  const lesson = lessons[currentIndex];
  if (!lesson) notFound();

  const progressRows = await prisma.lessonProgress.findMany({ where: { enrollmentId: enrollment.id } });
  const completedIds = new Set(progressRows.filter((p) => p.status === "completed").map((p) => p.lessonId));
  const firstIncompleteIndex = lessons.findIndex((l) => !completedIds.has(l.id));

  const progressPercent = await getCourseProgressPercent(enrollment.id, enrollment.courseId);
  const certificate = await prisma.certificate.findUnique({ where: { enrollmentId: enrollment.id } });

  const quizQuestions =
    lesson.lessonType === "quiz"
      ? await prisma.quizQuestion.findMany({ where: { lessonId: lesson.id }, orderBy: { orderIndex: "asc" } })
      : [];

  const questions = await prisma.lessonQuestion.findMany({
    where: { lessonId: lesson.id },
    include: { student: true, answers: { include: { author: true }, orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "desc" },
  });

  const canAnswer = user.role === "instructor" || user.role === "admin";
  const nextLesson = lessons[currentIndex + 1];
  const prevLesson = lessons[currentIndex - 1];
  const isCompleted = completedIds.has(lesson.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid lg:grid-cols-[1fr_300px] gap-8">
      <Suspense fallback={null}>
        <PurchaseConversionPixel triggerParam="justEnrolled" />
      </Suspense>
      <div>
        <div className="mb-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <Link href={`/courses/${enrollment.course.slug}`} className="text-sm text-[var(--slate)] hover:text-[var(--ink)]">
              ← {enrollment.course.title}
            </Link>
            <div className="flex items-center gap-4">
              <Link href={`/learn/${enrollment.id}/consultation`} className="text-sm font-semibold text-[var(--copper-strong)]">
                Book consultation
              </Link>
              <Link href={`/learn/${enrollment.id}/messages`} className="text-sm font-semibold text-[var(--copper-strong)]">
                Message {enrollment.course.instructor.fullName} →
              </Link>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--line-strong)] overflow-hidden mt-2">
            <div className="h-full bg-[var(--pine)]" style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="text-xs font-mono text-[var(--slate)] mt-1">{progressPercent}% of course complete</div>
        </div>

        {searchParams.completed && certificate && (
          <div className="mb-4 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
            🎓 Congratulations — you've earned a certificate for this course!{" "}
            <Link href={`/verify/${certificate.certificateNumber}`} className="font-semibold text-[var(--pine)]">
              View it →
            </Link>
          </div>
        )}
        {searchParams.downloaded && (
          <div className="mb-4 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
            Saved for offline use.
          </div>
        )}

        <h1 className="font-display font-bold text-2xl mb-4">{lesson.title}</h1>

        {lesson.lessonType === "video" && (
          <VideoLesson enrollmentId={enrollment.id} lesson={lesson} isCompleted={isCompleted} lastPosition={progressRows.find((p) => p.lessonId === lesson.id)?.lastPositionSeconds} />
        )}

        {lesson.lessonType === "text" && (
          <div>
            <div
              className="prose-sm max-w-none border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-6 leading-relaxed [&_h2]:font-display [&_h2]:font-bold [&_h2]:text-lg [&_h2]:mb-2 [&_h2]:mt-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3"
              dangerouslySetInnerHTML={{ __html: marked.parse(lesson.contentBody ?? "") as string }}
            />
            <div className="flex gap-3 mt-4">
              <form action={downloadForOfflineAction}>
                <input type="hidden" name="enrollmentId" value={enrollment.id} />
                <input type="hidden" name="lessonId" value={lesson.id} />
                <button className="border border-[var(--line-strong)] rounded px-4 py-2 text-sm hover:bg-[var(--paper-sunk)]">
                  Download for offline
                </button>
              </form>
              {!isCompleted && (
                <form action={markLessonCompleteAction}>
                  <input type="hidden" name="enrollmentId" value={enrollment.id} />
                  <input type="hidden" name="lessonId" value={lesson.id} />
                  <button className="bg-[var(--pine)] hover:opacity-90 text-white rounded px-4 py-2 text-sm font-semibold">
                    Mark complete
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {lesson.lessonType === "quiz" && (
          <QuizBlock
            lesson={lesson}
            enrollmentId={enrollment.id}
            questions={quizQuestions}
            score={searchParams.quizScore ? Number(searchParams.quizScore) : undefined}
            passed={searchParams.quizPassed === "1"}
          />
        )}

        {lesson.lessonType === "assignment" && (
          <div>
            <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-6 mb-4 whitespace-pre-wrap text-sm">
              {lesson.contentBody}
            </div>
            {searchParams.submitted && (
              <div className="mb-4 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
                Submitted! Your instructor may leave feedback later.
              </div>
            )}
            <form action={submitAssignmentAction} className="space-y-3">
              <input type="hidden" name="lessonId" value={lesson.id} />
              <input type="hidden" name="enrollmentId" value={enrollment.id} />
              <textarea
                name="textResponse"
                required
                rows={6}
                placeholder="Write your response here..."
                className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
              />
              <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
                Submit assignment
              </button>
            </form>
          </div>
        )}

        <div className="flex justify-between mt-8 pt-6 border-t border-[var(--line)]">
          {prevLesson ? (
            <Link href={`/learn/${enrollment.id}/${prevLesson.id}`} className="text-sm text-[var(--ink-soft)] hover:text-[var(--ink)]">
              ← {prevLesson.title}
            </Link>
          ) : (
            <span />
          )}
          {nextLesson && (
            <Link href={`/learn/${enrollment.id}/${nextLesson.id}`} className="text-sm font-semibold text-[var(--copper-strong)]">
              {nextLesson.title} →
            </Link>
          )}
        </div>

        {/* Q&A */}
        <section className="mt-10 pt-8 border-t border-[var(--line)]">
          <h2 className="font-display font-bold text-lg mb-4">Questions about this lesson</h2>
          <form action={postQuestionAction} className="mb-6 space-y-2">
            <input type="hidden" name="lessonId" value={lesson.id} />
            <input type="hidden" name="enrollmentId" value={enrollment.id} />
            <textarea
              name="body"
              required
              rows={2}
              placeholder="Ask a question..."
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm"
            />
            <button className="text-sm font-semibold bg-[var(--pine)] text-white rounded px-4 py-1.5">Post</button>
          </form>
          <div className="space-y-4">
            {questions.map((q) => (
              <div key={q.id} className="border border-[var(--line)] rounded p-3">
                <div className="text-sm">
                  <span className="font-semibold">{q.student.fullName}</span>{" "}
                  <span className="text-[var(--slate)] text-xs font-mono">{formatDateShort(q.createdAt)}</span>
                </div>
                <p className="text-sm mt-1">{q.body}</p>
                <div className="mt-2 pl-4 border-l border-[var(--line)] space-y-2">
                  {q.answers.map((a) => (
                    <div key={a.id} className="text-sm">
                      <span className="font-semibold">{a.author.fullName}</span>{" "}
                      <span className="text-[var(--pine)] text-xs">(instructor)</span>
                      <p>{a.body}</p>
                    </div>
                  ))}
                </div>
                {canAnswer && (
                  <form action={postAnswerAction} className="mt-2 flex gap-2">
                    <input type="hidden" name="questionId" value={q.id} />
                    <input type="hidden" name="lessonId" value={lesson.id} />
                    <input type="hidden" name="enrollmentId" value={enrollment.id} />
                    <input
                      name="body"
                      placeholder="Reply..."
                      className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-2 py-1 text-sm"
                    />
                    <button className="text-xs font-semibold text-[var(--copper-strong)]">Reply</button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Curriculum sidebar */}
      <aside className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 h-fit lg:sticky lg:top-20">
        <h3 className="font-display font-bold text-sm mb-3">Curriculum</h3>
        <ul className="space-y-1">
          {lessons.map((l, i) => {
            const done = completedIds.has(l.id);
            const locked = i > firstIncompleteIndex && firstIncompleteIndex !== -1;
            const current = l.id === lesson.id;
            const content = (
              <span className="flex items-center gap-2">
                <span className="font-mono text-xs w-4">{done ? "✓" : locked ? "🔒" : LESSON_ICON[l.lessonType] ?? "•"}</span>
                <span className="truncate">{l.title}</span>
              </span>
            );
            return (
              <li key={l.id}>
                {locked ? (
                  <span className="block px-2 py-1.5 text-sm text-[var(--slate)] rounded">{content}</span>
                ) : (
                  <Link
                    href={`/learn/${enrollment.id}/${l.id}`}
                    className={`block px-2 py-1.5 text-sm rounded ${
                      current ? "bg-[var(--copper-soft)] font-semibold" : "hover:bg-[var(--paper-sunk)]"
                    }`}
                  >
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}

function VideoLesson({
  enrollmentId,
  lesson,
  isCompleted,
  lastPosition,
}: {
  enrollmentId: string;
  lesson: { id: string; contentUrl: string | null; lowBandwidthAudioUrl: string | null; videoDurationSeconds: number | null };
  isCompleted: boolean;
  lastPosition?: number;
}) {
  const mins = Math.round((lesson.videoDurationSeconds ?? 0) / 60);
  // Media Fragments URI (#t=N) seeks to a start time natively, no JS needed.
  const resumeAt = lastPosition && lastPosition > 0 ? `#t=${lastPosition}` : "";
  const videoSrc = lesson.contentUrl ? `${lesson.contentUrl}${resumeAt}` : null;
  const audioSrc = lesson.lowBandwidthAudioUrl ? `${lesson.lowBandwidthAudioUrl}${resumeAt}` : null;

  const dataSaverId = `data-saver-${lesson.id}`;

  return (
    <div>
      {videoSrc && audioSrc ? (
        // The checkbox, its labels, and the video/audio elements must all be
        // direct siblings for Tailwind's peer-checked (CSS `~`) to reach them —
        // nesting the checkbox inside one of the labels would only let it
        // toggle content inside that same label.
        <>
          <input type="checkbox" id={dataSaverId} className="peer sr-only" />
          <label htmlFor={dataSaverId} className="peer-checked:hidden block w-fit mb-3 text-sm font-medium cursor-pointer">
            Data Saver: off (streaming video) — switch to audio only
          </label>
          <label htmlFor={dataSaverId} className="hidden peer-checked:block w-fit mb-3 text-sm font-medium text-[var(--pine)] cursor-pointer">
            Data Saver: on (audio only) — switch back to video
          </label>
          <video controls preload="metadata" className="peer-checked:hidden w-full aspect-video rounded border border-[var(--line-strong)] bg-[var(--ink)] mb-2">
            <source src={videoSrc} />
            Your browser doesn't support embedded video —{" "}
            <a href={lesson.contentUrl!} className="underline">
              download it instead
            </a>
            .
          </video>
          <audio controls preload="metadata" className="hidden peer-checked:block w-full mb-2">
            <source src={audioSrc} />
          </audio>
        </>
      ) : videoSrc ? (
        <video controls preload="metadata" className="w-full aspect-video rounded border border-[var(--line-strong)] bg-[var(--ink)] mb-2">
          <source src={videoSrc} />
          Your browser doesn't support embedded video —{" "}
          <a href={lesson.contentUrl!} className="underline">
            download it instead
          </a>
          .
        </video>
      ) : audioSrc ? (
        <audio controls preload="metadata" className="w-full mb-2">
          <source src={audioSrc} />
        </audio>
      ) : (
        <div className="aspect-video rounded border border-[var(--line-strong)] bg-[var(--ink)] text-[var(--paper)] flex flex-col items-center justify-center gap-2 mb-2">
          <div className="text-4xl">▶</div>
          <div className="text-xs font-mono opacity-70">{mins} min · no video uploaded for this lesson yet</div>
        </div>
      )}

      <div className="flex gap-3 mt-4">
        {audioSrc && (
          <a
            href={lesson.lowBandwidthAudioUrl!}
            download
            className="border border-[var(--line-strong)] rounded px-4 py-2 text-sm hover:bg-[var(--paper-sunk)]"
          >
            Save audio for offline
          </a>
        )}
        {!isCompleted && (
          <form action={markLessonCompleteAction}>
            <input type="hidden" name="enrollmentId" value={enrollmentId} />
            <input type="hidden" name="lessonId" value={lesson.id} />
            <input type="hidden" name="positionSeconds" value={lesson.videoDurationSeconds ?? 0} />
            <button className="bg-[var(--pine)] hover:opacity-90 text-white rounded px-4 py-2 text-sm font-semibold">
              Mark complete
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function QuizBlock({
  lesson,
  enrollmentId,
  questions,
  score,
  passed,
}: {
  lesson: { id: string };
  enrollmentId: string;
  questions: { id: string; questionText: string; options: string; correctAnswer: string }[];
  score?: number;
  passed?: boolean;
}) {
  return (
    <div>
      {score !== undefined && (
        <div
          className={`mb-4 border-l-2 px-4 py-3 text-sm ${
            passed ? "border-[var(--pine)] bg-[var(--pine-soft)]" : "border-[var(--crit)] bg-[var(--copper-soft)]"
          }`}
        >
          Score: {score}% — {passed ? "Passed ✓" : "Not quite — review the lesson and try again."}
        </div>
      )}
      <form action={submitQuizAction} className="space-y-5">
        <input type="hidden" name="lessonId" value={lesson.id} />
        <input type="hidden" name="enrollmentId" value={enrollmentId} />
        {questions.map((q, i) => (
          <fieldset key={q.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4">
            <legend className="text-sm font-semibold px-1">
              {i + 1}. {q.questionText}
            </legend>
            <div className="space-y-1.5 mt-2">
              {(JSON.parse(q.options) as string[]).map((opt) => (
                <label key={opt} className="flex items-center gap-2 text-sm">
                  <input type="radio" name={`q_${q.id}`} value={opt} required className="w-4 h-4" />
                  {opt}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-5 py-2.5">
          Submit answers
        </button>
      </form>
    </div>
  );
}
