import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { deleteUserAction } from "@/actions/admin";

export default async function ConfirmDeleteUserPage({ params }: { params: { id: string } }) {
  const user = await prisma.user.findUnique({ where: { id: params.id } });
  if (!user) notFound();

  const [enrollmentCount, paymentCount, coursesTaught] = await Promise.all([
    prisma.enrollment.count({ where: { studentId: user.id } }),
    prisma.payment.count({ where: { userId: user.id } }),
    prisma.course.count({ where: { instructorId: user.id } }),
  ]);

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Delete account</h1>
      <p className="text-[var(--ink-soft)] mb-6">
        This permanently deletes <strong>{user.fullName}</strong> ({user.phone}) and everything tied to their
        account — enrollments, payments, certificates, quiz history, reviews. This cannot be undone.
      </p>

      {(enrollmentCount > 0 || paymentCount > 0) && (
        <div className="mb-6 border-l-2 border-[var(--warn)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          This account has {enrollmentCount} enrollment{enrollmentCount === 1 ? "" : "s"} and {paymentCount} payment
          {paymentCount === 1 ? "" : "s"} on record — those will be deleted too.
        </div>
      )}

      {user.role === "admin" && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          Admin accounts can't be deleted from here.
        </div>
      )}
      {coursesTaught > 0 && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          This instructor still has {coursesTaught} course{coursesTaught === 1 ? "" : "s"} — reassign or remove those
          first.
        </div>
      )}

      <div className="flex gap-3">
        <Link
          href="/admin/users"
          className="flex-1 text-center border border-[var(--line-strong)] font-semibold rounded px-4 py-2.5 hover:bg-[var(--paper-sunk)]"
        >
          Cancel
        </Link>
        {user.role !== "admin" && coursesTaught === 0 && (
          <form action={deleteUserAction} className="flex-1">
            <input type="hidden" name="userId" value={user.id} />
            <button
              type="submit"
              className="w-full bg-[var(--crit)] hover:opacity-90 text-white font-semibold rounded px-4 py-2.5"
            >
              Delete permanently
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
