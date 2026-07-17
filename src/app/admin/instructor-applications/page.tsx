import { prisma } from "@/lib/db";
import { approveInstructorApplicationAction, rejectInstructorApplicationAction } from "@/actions/admin";

export default async function InstructorApplicationsPage({
  searchParams,
}: {
  searchParams: { approved?: string; rejected?: string };
}) {
  const applications = await prisma.instructorApplication.findMany({
    where: { status: "pending" },
    include: { user: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="font-display font-bold text-3xl">Instructor applications</h1>

      {(searchParams.approved || searchParams.rejected) && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          {searchParams.approved ? "Applicant approved and promoted to instructor." : "Application rejected."}
        </div>
      )}

      {applications.length === 0 ? (
        <p className="text-sm text-[var(--ink-soft)]">No pending applications.</p>
      ) : (
        <div className="space-y-4">
          {applications.map((a) => (
            <div key={a.id} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5 text-sm">
              <div className="font-display font-bold mb-1">{a.user.fullName}</div>
              <div className="text-[var(--ink-soft)] mb-2">{a.user.phone}</div>
              <div className="mb-1">
                <span className="font-semibold">Expertise:</span> {a.areaOfExpertise}
              </div>
              <div className="mb-1">
                <span className="font-semibold">Bio:</span> {a.bio}
              </div>
              <div className="mb-3">
                <span className="font-semibold">Sample lesson idea:</span> {a.sampleLessonIdea}
              </div>
              <div className="flex gap-3">
                <form action={approveInstructorApplicationAction}>
                  <input type="hidden" name="applicationId" value={a.id} />
                  <button className="bg-[var(--good)] text-white rounded px-4 py-1.5 font-semibold">Approve</button>
                </form>
                <form action={rejectInstructorApplicationAction}>
                  <input type="hidden" name="applicationId" value={a.id} />
                  <button className="bg-[var(--crit)] text-white rounded px-4 py-1.5 font-semibold">Reject</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
