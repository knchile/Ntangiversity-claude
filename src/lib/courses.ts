import { prisma } from "@/lib/db";
import type { CourseCardData } from "@/components/CourseCard";

export async function toCourseCards(courses: {
  slug: string;
  title: string;
  thumbnailUrl: string;
  category: string;
  level: string;
  priceZmw: number;
  isFree: boolean;
  totalDurationMinutes: number;
  dataSaverAvailable: boolean;
  id: string;
}[]): Promise<CourseCardData[]> {
  if (courses.length === 0) return [];
  const ratings = await prisma.courseReview.groupBy({
    by: ["courseId"],
    where: { courseId: { in: courses.map((c) => c.id) } },
    _avg: { rating: true },
    _count: { rating: true },
  });
  const ratingMap = new Map(ratings.map((r) => [r.courseId, r]));

  return courses.map((c) => {
    const r = ratingMap.get(c.id);
    return {
      slug: c.slug,
      title: c.title,
      thumbnailUrl: c.thumbnailUrl,
      category: c.category,
      level: c.level,
      priceZmw: c.priceZmw,
      isFree: c.isFree,
      totalDurationMinutes: c.totalDurationMinutes,
      dataSaverAvailable: c.dataSaverAvailable,
      avgRating: r?._avg.rating ?? undefined,
      reviewCount: r?._count.rating ?? undefined,
    };
  });
}
