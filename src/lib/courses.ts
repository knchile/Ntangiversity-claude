import { prisma } from "@/lib/db";
import type { CourseCardData } from "@/components/CourseCard";

/**
 * A single course can be pinned to the top of the homepage's Featured
 * Courses section and the general catalog — used to promote a specific
 * launch (currently the new Mandarin course) without needing a
 * general-purpose admin "priority ordering" system. Set to null to unpin
 * and fall back to normal isFeatured/recency ordering everywhere.
 */
export const PINNED_COURSE_SLUG: string | null = "practical-mandarin-for-work-and-trade";

/** Moves the pinned course (if present in the list) to the front, in place order otherwise. */
export function withPinnedFirst<T extends { slug: string }>(courses: T[]): T[] {
  if (!PINNED_COURSE_SLUG) return courses;
  const idx = courses.findIndex((c) => c.slug === PINNED_COURSE_SLUG);
  if (idx <= 0) return courses; // not found, or already first — nothing to do
  const reordered = courses.slice();
  const [pinned] = reordered.splice(idx, 1);
  reordered.unshift(pinned);
  return reordered;
}

/**
 * Fetches the homepage's featured courses, guaranteeing the pinned course
 * (see PINNED_COURSE_SLUG) is always included and first, even once there
 * are more than `limit` other featured/recent courses that would otherwise
 * push it out of a plain `take: limit` query.
 */
export async function getFeaturedCourses(limit: number) {
  const pinned = PINNED_COURSE_SLUG
    ? await prisma.course.findFirst({
        where: { slug: PINNED_COURSE_SLUG, status: "published", isInternal: false },
      })
    : null;

  const rest = await prisma.course.findMany({
    where: {
      status: "published",
      isInternal: false,
      ...(pinned ? { slug: { not: PINNED_COURSE_SLUG! } } : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: pinned ? Math.max(0, limit - 1) : limit,
  });

  return pinned ? [pinned, ...rest] : rest;
}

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
