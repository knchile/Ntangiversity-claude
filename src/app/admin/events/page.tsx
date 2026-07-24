import { prisma } from "@/lib/db";
import { createEventAction, deleteEventAction } from "@/actions/events";
import { formatDateTime } from "@/lib/format";

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: { created?: string; deleted?: string; error?: string };
}) {
  const [events, courses] = await Promise.all([
    prisma.event.findMany({ orderBy: { startsAt: "asc" }, include: { course: true } }),
    prisma.course.findMany({ where: { status: "published" }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
  ]);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="font-display font-bold text-3xl">Calendar events</h1>
      <p className="text-[var(--ink-soft)]">
        Live sessions and cohort start dates shown on the public calendar at{" "}
        <a href="/calendar" className="text-[var(--copper-strong)] font-semibold">
          /calendar
        </a>
        .
      </p>

      {searchParams.created && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">Event added.</div>
      )}
      {searchParams.deleted && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">Event removed.</div>
      )}
      {searchParams.error && (
        <div className="border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          Title and date/time are both required.
        </div>
      )}

      <form action={createEventAction} className="space-y-3 border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
        <input name="title" required placeholder="Event title" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
        <textarea name="description" placeholder="Description (optional)" rows={2} className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
        <div className="grid sm:grid-cols-2 gap-3">
          <input name="startsAt" type="datetime-local" required className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
          <select name="courseId" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm">
            <option value="">Not tied to a course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <input name="linkUrl" placeholder="Join link (WhatsApp/Zoom/etc., optional)" className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
        <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
          Add event
        </button>
      </form>

      <div className="space-y-2">
        {events.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">No events yet.</p>
        ) : (
          events.map((e) => (
            <div key={e.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 flex items-center justify-between gap-3 text-sm">
              <div>
                <div className="font-semibold">{e.title}</div>
                <div className="text-[var(--slate)] font-mono text-xs">
                  {formatDateTime(e.startsAt)}
                  {e.course && ` · ${e.course.title}`}
                </div>
              </div>
              <form action={deleteEventAction}>
                <input type="hidden" name="eventId" value={e.id} />
                <button className="text-xs font-semibold text-[var(--crit)]">Remove</button>
              </form>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
