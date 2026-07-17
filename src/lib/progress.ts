import { prisma } from "@/lib/db";

export async function getCourseProgressPercent(enrollmentId: string, courseId: string) {
  const totalLessons = await prisma.lesson.count({ where: { module: { courseId } } });
  if (totalLessons === 0) return 0;
  const completed = await prisma.lessonProgress.count({
    where: { enrollmentId, status: "completed" },
  });
  return Math.round((completed / totalLessons) * 100);
}
