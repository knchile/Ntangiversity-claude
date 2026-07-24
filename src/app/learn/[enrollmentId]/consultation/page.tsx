import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { bookConsultationAction, cancelConsultationAction } from "@/actions/consultations";
import { formatDateTime, formatTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function BookConsultationPage({
  params,
  searchParams,
}: {
  params: { enrollmentId: string };
  searchParams: { booked?: string; error?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const enrollment = await prisma.enrollment.findUnique({
    where: { id: params.enrollmentId },
    include: { course: { include: { instructor: true } } },
  });
  if (!enrollment || enrollment.studentId !== user.id) notFound();

  const existingBooking = await prisma.consultationBooking.findFirst({
    where: { studentId: user.id, instructorId: enrollment.course.instructorId, status: "confirmed" },
    include: { slot: true, course: true },
    orderBy: { createdAt: "desc" },
  });

  const openSlots = await prisma.availabilitySlot.findMany({
    where: { instructorId: enrollment.course.instructorId, status: "open", startsAt: { gte: new Date() } },
    orderBy: { startsAt: "asc" },
  });

  return (
    <div className="max-w-xl mx-auto px-4 py-10 space-y-6">
      <Link href={`/courses/${enrollment.course.slug}`} className="text-sm text-[var(--slate)] hover:text-[var(--ink)]">
        ← {enrollment.course.title}
      </Link>
      <h1 className="font-display font-bold text-2xl">Book a consultation with {enrollment.course.instructor.fullName}</h1>

      {searchParams.booked && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          Booked — you'll get a reminder as it approaches.
        </div>
      )}
      {searchParams.error && (
        <div className="border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          That slot is no longer available — pick another below.
        </div>
      )}

      {existingBooking ? (
        <div className="border border-[var(--pine)] bg-[var(--pine-soft)] rounded p-5 space-y-2 text-sm">
          <div className="font-display font-bold">
            You have a confirmed consultation on{" "}
            {formatDateTime(existingBooking.slot.startsAt)}
          </div>
          {existingBooking.topic && <p className="text-[var(--ink-soft)]">Topic: {existingBooking.topic}</p>}
          <form action={cancelConsultationAction}>
            <input type="hidden" name="bookingId" value={existingBooking.id} />
            <button className="text-xs font-semibold text-[var(--crit)]">Cancel this booking</button>
          </form>
        </div>
      ) : openSlots.length === 0 ? (
        <p className="text-sm text-[var(--ink-soft)]">No open slots right now — check back soon.</p>
      ) : (
        <div className="space-y-3">
          {openSlots.map((s) => (
            <form
              key={s.id}
              action={bookConsultationAction}
              className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 flex items-center justify-between gap-3"
            >
              <input type="hidden" name="slotId" value={s.id} />
              <input type="hidden" name="enrollmentId" value={enrollment.id} />
              <span className="font-mono text-sm">
                {formatDateTime(s.startsAt)} – {formatTime(s.endsAt)}
              </span>
              <input
                name="topic"
                placeholder="What would you like to discuss? (optional)"
                className="hidden sm:block flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-1.5 text-sm mx-3"
              />
              <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm whitespace-nowrap">
                Book
              </button>
            </form>
          ))}
        </div>
      )}
    </div>
  );
}
