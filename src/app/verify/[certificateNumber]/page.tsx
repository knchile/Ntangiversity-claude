import { prisma } from "@/lib/db";

export default async function VerifyCertificatePage({ params }: { params: { certificateNumber: string } }) {
  const certificate = await prisma.certificate.findUnique({
    where: { certificateNumber: params.certificateNumber },
    include: { student: true, course: { include: { instructor: true } } },
  });

  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      {certificate ? (
        <div className="border-2 border-[var(--pine)] rounded p-8 text-center">
          <div className="inline-block bg-[var(--pine)] text-white text-xs font-display font-bold uppercase tracking-wide rounded-full px-4 py-1.5 mb-6">
            ✓ Verified
          </div>
          <div className="font-mono text-xs text-[var(--slate)] mb-1">{certificate.certificateNumber}</div>
          <h1 className="font-display font-bold text-2xl mb-1">{certificate.student.fullName}</h1>
          <p className="text-[var(--ink-soft)] mb-6">has successfully completed</p>
          <h2 className="font-display font-bold text-xl mb-2">{certificate.course.title}</h2>
          <p className="text-sm text-[var(--ink-soft)] mb-6">
            taught by {certificate.course.instructor.fullName}
          </p>
          <p className="text-sm font-mono text-[var(--slate)]">
            Issued {certificate.issuedAt.toLocaleDateString()}
            {certificate.gradeOrScore != null ? ` · Score: ${certificate.gradeOrScore}%` : ""}
          </p>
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
