import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function InstructorMessagesPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) redirect("/instructor/apply");

  const enrollments = await prisma.enrollment.findMany({
    where: { course: { instructorId: user.id }, messages: { some: {} } },
    include: {
      student: true,
      course: true,
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { enrolledAt: "desc" },
  });

  const unreadCounts = await prisma.courseMessage.groupBy({
    by: ["enrollmentId"],
    where: { enrollmentId: { in: enrollments.map((e) => e.id) }, senderId: { not: user.id }, readAt: null },
    _count: true,
  });
  const unreadByEnrollment = new Map(unreadCounts.map((u) => [u.enrollmentId, u._count]));

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="font-display font-bold text-3xl">Messages</h1>
      {enrollments.length === 0 ? (
        <p className="text-sm text-[var(--ink-soft)]">No conversations yet — students can message you from any course they're enrolled in.</p>
      ) : (
        <div className="space-y-2">
          {enrollments.map((e) => {
            const unread = unreadByEnrollment.get(e.id) ?? 0;
            return (
              <Link
                key={e.id}
                href={`/learn/${e.id}/messages`}
                className="block border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 hover:bg-[var(--paper-sunk)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-sm">{e.student.fullName}</span>
                  {unread > 0 && (
                    <span className="bg-[var(--copper)] text-white text-xs font-mono rounded-full px-2 py-0.5">{unread}</span>
                  )}
                </div>
                <div className="text-xs text-[var(--copper-strong)] font-semibold mt-0.5">{e.course.title}</div>
                {e.messages[0] && <p className="text-sm text-[var(--ink-soft)] mt-1 line-clamp-1">{e.messages[0].body}</p>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
