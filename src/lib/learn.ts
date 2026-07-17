import { prisma } from "@/lib/db";

/** All lessons in a course, in curriculum order (module order, then lesson order). */
export async function getOrderedLessons(courseId: string) {
  const modules = await prisma.module.findMany({
    where: { courseId },
    orderBy: { orderIndex: "asc" },
    include: { lessons: { orderBy: { orderIndex: "asc" } } },
  });
  return modules.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleTitle: m.title })));
}

export async function getFirstLessonId(courseId: string) {
  const lessons = await getOrderedLessons(courseId);
  return lessons[0]?.id ?? null;
}
