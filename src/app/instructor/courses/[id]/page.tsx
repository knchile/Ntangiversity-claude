import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CATEGORY_LABELS } from "@/lib/format";
import {
  updateCourseAction,
  submitCourseForReviewAction,
  createModuleAction,
  updateModuleAction,
  deleteModuleAction,
  createLessonAction,
  updateLessonAction,
  deleteLessonAction,
} from "@/actions/instructor";

const LESSON_ICON: Record<string, string> = {
  video: "▶",
  text: "▤",
  quiz: "?",
  assignment: "✎",
  live_session_link: "●",
};

export default async function EditCoursePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: {
    saved?: string;
    submitted?: string;
    moduleAdded?: string;
    lessonAdded?: string;
    moduleSaved?: string;
    lessonSaved?: string;
  };
}) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) redirect("/login");

  const course = await prisma.course.findUnique({
    where: { id: params.id },
    include: { modules: { orderBy: { orderIndex: "asc" }, include: { lessons: { orderBy: { orderIndex: "asc" } } } } },
  });
  if (!course || (course.instructorId !== user.id && user.role !== "admin")) notFound();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-3xl">{course.title || "Untitled course"}</h1>
          <span className="text-xs font-mono uppercase text-[var(--copper-strong)]">{course.status}</span>
        </div>
        <div className="flex gap-2">
          <Link href={`/instructor/courses/${course.id}/submissions`} className="text-sm text-[var(--copper-strong)] font-medium">
            Review submissions
          </Link>
        </div>
      </div>

      {(searchParams.saved || searchParams.submitted || searchParams.moduleSaved || searchParams.lessonSaved) && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          {searchParams.submitted ? "Submitted for review." : "Saved."}
        </div>
      )}

      <section className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
        <h2 className="font-display font-bold text-lg mb-4">Course details</h2>
        <form action={updateCourseAction} className="space-y-4">
          <input type="hidden" name="courseId" value={course.id} />
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input
              name="title"
              defaultValue={course.title}
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select name="category" defaultValue={course.category} className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm">
                {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Level</label>
              <select name="level" defaultValue={course.level} className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm">
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Price (ZMW)</label>
              <input
                name="priceZmw"
                type="number"
                min={0}
                defaultValue={course.priceZmw}
                className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Short pitch (one line)</label>
            <input
              name="shortPitch"
              defaultValue={course.shortPitch}
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              name="description"
              defaultValue={course.description}
              rows={4}
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">What you'll learn (one outcome per line)</label>
            <textarea
              name="learningOutcomes"
              defaultValue={(JSON.parse(course.learningOutcomes || "[]") as string[]).join("\n")}
              rows={4}
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Requirements</label>
            <input
              name="requirements"
              defaultValue={course.requirements}
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Thumbnail image URL{" "}
              <span className="text-[var(--slate)] font-normal">
                (upload your image anywhere that gives you a direct link — e.g. Imgur, Cloudinary, or a file host —
                then paste that link here)
              </span>
            </label>
            <input
              name="thumbnailUrl"
              defaultValue={course.thumbnailUrl}
              placeholder="https://..."
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
            />
            {course.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={course.thumbnailUrl} alt="" className="mt-2 h-24 rounded border border-[var(--line)] object-cover" />
            )}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="dataSaverAvailable" defaultChecked={course.dataSaverAvailable} className="w-4 h-4" />
            An audio-only / low-bandwidth version is available for this course
          </label>
          <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
            Save details
          </button>
        </form>
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Curriculum</h2>
        <div className="space-y-4">
          {course.modules.map((m) => (
            <div key={m.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4">
              <div className="flex items-center justify-between mb-2 gap-3">
                <details className="flex-1 min-w-0">
                  <summary className="cursor-pointer font-display font-semibold list-none">{m.title}</summary>
                  <form action={updateModuleAction} className="mt-2 flex gap-2">
                    <input type="hidden" name="courseId" value={course.id} />
                    <input type="hidden" name="moduleId" value={m.id} />
                    <input
                      name="title"
                      required
                      defaultValue={m.title}
                      className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-1.5 text-sm"
                    />
                    <button className="bg-[var(--pine)] text-white rounded px-3 py-1.5 text-xs font-semibold">Rename</button>
                  </form>
                </details>
                <form action={deleteModuleAction}>
                  <input type="hidden" name="courseId" value={course.id} />
                  <input type="hidden" name="moduleId" value={m.id} />
                  <button className="text-xs text-[var(--crit)] whitespace-nowrap">Remove module</button>
                </form>
              </div>
              <ul className="mb-3">
                {m.lessons.map((l) => (
                  <li key={l.id} className="text-sm py-1.5 border-t border-[var(--line)] first:border-t-0">
                    <details>
                      <summary className="flex items-center justify-between cursor-pointer list-none">
                        <span className="flex items-center gap-2">
                          <span className="font-mono text-[var(--pine)] w-4">{LESSON_ICON[l.lessonType]}</span>
                          {l.title}
                          {l.isPreviewable && <span className="text-xs font-mono text-[var(--pine)]">preview</span>}
                        </span>
                        <span className="flex items-center gap-3">
                          {l.lessonType === "quiz" && (
                            <Link href={`/instructor/courses/${course.id}/lessons/${l.id}/quiz`} className="text-xs text-[var(--copper-strong)] font-medium">
                              Manage questions
                            </Link>
                          )}
                          <span className="text-xs text-[var(--copper-strong)] font-medium">Edit</span>
                          <form action={deleteLessonAction}>
                            <input type="hidden" name="courseId" value={course.id} />
                            <input type="hidden" name="lessonId" value={l.id} />
                            <button className="text-xs text-[var(--crit)]">Remove</button>
                          </form>
                        </span>
                      </summary>
                      <form action={updateLessonAction} className="mt-3 space-y-2">
                        <input type="hidden" name="courseId" value={course.id} />
                        <input type="hidden" name="lessonId" value={l.id} />
                        <input
                          name="title"
                          required
                          defaultValue={l.title}
                          placeholder="Lesson title"
                          className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2"
                        />
                        <select
                          name="lessonType"
                          defaultValue={l.lessonType}
                          className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2"
                        >
                          <option value="text">Text</option>
                          <option value="video">Video</option>
                          <option value="quiz">Quiz</option>
                          <option value="assignment">Assignment</option>
                          <option value="live_session_link">Live session link</option>
                        </select>
                        <textarea
                          name="contentBody"
                          defaultValue={l.contentBody ?? ""}
                          placeholder="Text/markdown content or assignment instructions"
                          rows={3}
                          className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2"
                        />
                        <input
                          name="contentUrl"
                          defaultValue={l.contentUrl ?? ""}
                          placeholder="Video URL (mp4/webm, if applicable)"
                          className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2"
                        />
                        <input
                          name="lowBandwidthAudioUrl"
                          defaultValue={l.lowBandwidthAudioUrl ?? ""}
                          placeholder="Audio-only URL (mp3, for Data Saver — optional)"
                          className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2"
                        />
                        <input
                          name="videoDurationSeconds"
                          type="number"
                          defaultValue={l.videoDurationSeconds ?? ""}
                          placeholder="Video duration (seconds)"
                          className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2"
                        />
                        <label className="flex items-center gap-2">
                          <input type="checkbox" name="isPreviewable" defaultChecked={l.isPreviewable} className="w-4 h-4" /> Free preview
                        </label>
                        <button className="bg-[var(--pine)] text-white rounded px-4 py-1.5 text-sm font-semibold">Save lesson</button>
                      </form>
                    </details>
                  </li>
                ))}
              </ul>
              <details className="text-sm">
                <summary className="cursor-pointer text-[var(--copper-strong)] font-medium">+ Add lesson</summary>
                <form action={createLessonAction} className="mt-3 space-y-2">
                  <input type="hidden" name="courseId" value={course.id} />
                  <input type="hidden" name="moduleId" value={m.id} />
                  <input name="title" required placeholder="Lesson title" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2" />
                  <select name="lessonType" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2">
                    <option value="text">Text</option>
                    <option value="video">Video</option>
                    <option value="quiz">Quiz</option>
                    <option value="assignment">Assignment</option>
                    <option value="live_session_link">Live session link</option>
                  </select>
                  <textarea name="contentBody" placeholder="Text/markdown content or assignment instructions" rows={3} className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2" />
                  <input name="contentUrl" placeholder="Video URL (mp4/webm, if applicable)" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2" />
                  <input name="lowBandwidthAudioUrl" placeholder="Audio-only URL (mp3, for Data Saver — optional)" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2" />
                  <input name="videoDurationSeconds" type="number" placeholder="Video duration (seconds)" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2" />
                  <label className="flex items-center gap-2">
                    <input type="checkbox" name="isPreviewable" className="w-4 h-4" /> Free preview
                  </label>
                  <button className="bg-[var(--pine)] text-white rounded px-4 py-1.5 text-sm font-semibold">Add lesson</button>
                </form>
              </details>
            </div>
          ))}
        </div>

        <details className="mt-4 border border-dashed border-[var(--line-strong)] rounded p-4">
          <summary className="cursor-pointer text-[var(--copper-strong)] font-medium text-sm">+ Add module</summary>
          <form action={createModuleAction} className="mt-3 flex gap-2">
            <input type="hidden" name="courseId" value={course.id} />
            <input name="title" required placeholder="Module title" className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
            <button className="bg-[var(--pine)] text-white rounded px-4 py-2 text-sm font-semibold">Add</button>
          </form>
        </details>
      </section>

      {course.status === "draft" && (
        <form action={submitCourseForReviewAction}>
          <input type="hidden" name="courseId" value={course.id} />
          <button className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-3">
            Submit for review
          </button>
        </form>
      )}
      {course.status === "pending_review" && (
        <p className="text-sm text-[var(--warn)] font-mono">Awaiting admin approval — editing is still enabled.</p>
      )}
    </div>
  );
}
