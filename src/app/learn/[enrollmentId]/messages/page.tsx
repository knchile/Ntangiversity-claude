import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { sendCourseMessageAction } from "@/actions/messages";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function CourseMessagesPage({ params }: { params: { enrollmentId: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const enrollment = await prisma.enrollment.findUnique({
    where: { id: params.enrollmentId },
    include: { student: true, course: { include: { instructor: true } } },
  });
  if (!enrollment) notFound();

  const isStudent = enrollment.studentId === user.id;
  const isInstructor = enrollment.course.instructorId === user.id;
  if (!isStudent && !isInstructor && user.role !== "admin") notFound();

  const messages = await prisma.courseMessage.findMany({
    where: { enrollmentId: enrollment.id },
    orderBy: { createdAt: "asc" },
  });

  const otherPartyName = isStudent ? enrollment.course.instructor.fullName : enrollment.student.fullName;
  const backHref = isStudent ? `/courses/${enrollment.course.slug}` : `/instructor/courses/${enrollment.courseId}`;

  return (
    <div className="max-w-xl mx-auto px-4 py-10 space-y-4">
      <AutoRefresh intervalMs={10000} />
      <Link href={backHref} className="text-sm text-[var(--slate)] hover:text-[var(--ink)]">
        ← {enrollment.course.title}
      </Link>
      <h1 className="font-display font-bold text-2xl">Message {otherPartyName}</h1>

      <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 space-y-3 max-h-[55vh] overflow-y-auto">
        {messages.length === 0 && <p className="text-sm text-[var(--ink-soft)]">No messages yet — say hello.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.senderId === user.id ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] rounded px-3 py-2 text-sm ${
                m.senderId === user.id ? "bg-[var(--copper)] text-white" : "bg-[var(--paper-sunk)]"
              }`}
            >
              {m.body}
            </div>
          </div>
        ))}
      </div>

      <form action={sendCourseMessageAction} className="flex gap-2">
        <input type="hidden" name="enrollmentId" value={enrollment.id} />
        <input
          name="body"
          required
          placeholder="Type a message..."
          className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm"
        />
        <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
          Send
        </button>
      </form>
    </div>
  );
}
