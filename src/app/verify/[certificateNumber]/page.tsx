import { prisma } from "@/lib/db";

export default async function VerifyCertificatePage({ params }: { params: { certificateNumber: string } }) {
  const certificate = await prisma.certificate.findUnique({
    where: { certificateNumber: params.certificateNumber },
    include: { student: true, course: { include: { instructor: true } } },
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-16">
      {certificate ? (
        <div className="border-[3px] border-[var(--copper)] rounded-lg p-10 text-center bg-[var(--paper-raised)] relative overflow-hidden">
          <div className="absolute inset-3 border border-[var(--line-strong)] rounded pointer-events-none" />

          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/icon.png" alt="Ntangiversity" className="h-16 w-16 mx-auto rounded mb-4" />

            <div className="inline-block bg-[var(--pine)] text-white text-xs font-display font-bold uppercase tracking-wide rounded-full px-4 py-1.5 mb-6">
              ✓ Verified Certificate
            </div>

            <p className="text-xs font-mono uppercase tracking-widest text-[var(--slate)] mb-1">
              Certificate of Completion
            </p>
            <h1 className="font-display font-bold text-3xl mb-1">{certificate.student.fullName}</h1>
            <p className="text-[var(--ink-soft)] mb-6">has successfully completed</p>
            <h2 className="font-display font-bold text-2xl mb-2">{certificate.course.title}</h2>
            <p className="text-sm text-[var(--ink-soft)] mb-8">
              taught by {certificate.course.instructor.fullName}
            </p>

            <div className="flex items-center justify-center gap-8 text-sm mb-6">
              <div>
                <div className="text-xs uppercase tracking-wide text-[var(--slate)] mb-0.5">Completion Date</div>
                <div className="font-display font-semibold">{certificate.issuedAt.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</div>
              </div>
              {certificate.gradeOrScore != null && (
                <div>
                  <div className="text-xs uppercase tracking-wide text-[var(--slate)] mb-0.5">Final Score</div>
                  <div className="font-display font-semibold">{certificate.gradeOrScore}%</div>
                </div>
              )}
            </div>

            <p className="text-xs font-mono text-[var(--slate)] border-t border-[var(--line)] pt-4">
              Certificate No. {certificate.certificateNumber} · verify at ntangiversity.com/verify
            </p>
          </div>
        </div>
      ) : (
        <div className="border-2 border-[var(--crit)] rounded p-8 text-center">
          <div className="inline-block bg-[var(--crit)] text-white text-xs font-display font-bold uppercase tracking-wide rounded-full px-4 py-1.5 mb-6">
            Not found
          </div>
          <p className="text-[var(--ink-soft)]">
            Certificate number <span className="font-mono">{params.certificateNumber}</span> was not found. Check
            that it was entered correctly.
          </p>
        </div>
      )}
    </div>
  );
}
