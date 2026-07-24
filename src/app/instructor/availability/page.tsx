import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { addAvailabilitySlotAction, deleteAvailabilitySlotAction, cancelConsultationAction } from "@/actions/consultations";
import { formatDateTime, formatTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function InstructorAvailabilityPage({
  searchParams,
}: {
  searchParams: { added?: string; removed?: string; cancelled?: string; error?: string };
}) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) redirect("/instructor/apply");

  const [openSlots, bookings] = await Promise.all([
    prisma.availabilitySlot.findMany({
      where: { instructorId: user.id, status: "open", startsAt: { gte: new Date() } },
      orderBy: { startsAt: "asc" },
    }),
    prisma.consultationBooking.findMany({
      where: { instructorId: user.id, status: "confirmed" },
      include: { student: true, course: true, slot: true },
      orderBy: { slot: { startsAt: "asc" } },
    }),
  ]);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <h1 className="font-display font-bold text-3xl">Consultation availability</h1>
      <p className="text-[var(--ink-soft)]">
        Open time slots students enrolled in your courses can book for a private consultation.
      </p>

      {searchParams.added && <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">Slot added.</div>}
      {searchParams.removed && <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">Slot removed.</div>}
      {searchParams.cancelled && <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">Booking cancelled.</div>}
      {searchParams.error && (
        <div className="border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          End time must be after the start time, and both are required.
        </div>
      )}

      <section className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5 space-y-4">
        <h2 className="font-display font-bold text-lg">Add an open slot</h2>
        <form action={addAvailabilitySlotAction} className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Starts</label>
            <input name="startsAt" type="datetime-local" required className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Ends</label>
            <input name="endsAt" type="datetime-local" required className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm" />
          </div>
          <button className="sm:col-span-2 bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
            Add slot
          </button>
        </form>
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-3">Open slots ({openSlots.length})</h2>
        {openSlots.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">No open slots — add one above.</p>
        ) : (
          <div className="space-y-2">
            {openSlots.map((s) => (
              <div key={s.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-3 flex items-center justify-between text-sm">
                <span className="font-mono">
                  {formatDateTime(s.startsAt)} – {formatTime(s.endsAt)}
                </span>
                <form action={deleteAvailabilitySlotAction}>
                  <input type="hidden" name="slotId" value={s.id} />
                  <button className="text-xs font-semibold text-[var(--crit)]">Remove</button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-3">Upcoming bookings ({bookings.length})</h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">No bookings yet.</p>
        ) : (
          <div className="space-y-2">
            {bookings.map((b) => (
              <div key={b.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold">{b.student.fullName}</span>
                  <span className="font-mono text-xs text-[var(--slate)]">
                    {formatDateTime(b.slot.startsAt)}
                  </span>
                </div>
                <div className="text-xs text-[var(--copper-strong)] font-semibold mt-0.5">{b.course?.title}</div>
                {b.topic && <p className="text-[var(--ink-soft)] mt-1">{b.topic}</p>}
                <form action={cancelConsultationAction} className="mt-2">
                  <input type="hidden" name="bookingId" value={b.id} />
                  <button className="text-xs font-semibold text-[var(--crit)]">Cancel booking</button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
