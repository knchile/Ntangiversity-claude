import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export default async function CalendarPage() {
  const events = await prisma.event.findMany({
    where: { startsAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    orderBy: { startsAt: "asc" },
    include: { course: true },
  });

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="font-display font-bold text-3xl">Upcoming sessions</h1>
      <p className="text-[var(--ink-soft)]">Live sessions and course start dates — all times shown in Zambian time (CAT).</p>

      {events.length === 0 ? (
        <p className="text-sm text-[var(--ink-soft)]">Nothing scheduled right now — check back soon.</p>
      ) : (
        <div className="space-y-3">
          {events.map((e) => (
            <div key={e.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="font-display font-bold">{e.title}</div>
                  {e.course && <div className="text-xs text-[var(--copper-strong)] font-semibold mt-0.5">{e.course.title}</div>}
                </div>
                <div className="font-mono text-sm text-[var(--ink-soft)] shrink-0">
                  {formatDateTime(e.startsAt)}
                </div>
              </div>
              {e.description && <p className="text-sm text-[var(--ink-soft)] mt-2">{e.description}</p>}
              {e.linkUrl && (
                <a href={e.linkUrl} className="inline-block mt-2 text-sm font-semibold text-[var(--copper-strong)]">
                  Join →
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
