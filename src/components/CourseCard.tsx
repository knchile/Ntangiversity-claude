import Link from "next/link";
import { CATEGORY_LABELS, LEVEL_LABELS, formatDuration, formatZmw } from "@/lib/format";

export type CourseCardData = {
  slug: string;
  title: string;
  thumbnailUrl: string;
  category: string;
  level: string;
  priceZmw: number;
  isFree: boolean;
  totalDurationMinutes: number;
  dataSaverAvailable: boolean;
  avgRating?: number;
  reviewCount?: number;
};

export function CourseCard({ course }: { course: CourseCardData }) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group block rounded-lg border border-[var(--line-strong)] bg-[var(--paper-raised)] overflow-hidden shrink-0 w-[260px] sm:w-auto"
    >
      <div className="relative w-full aspect-video bg-[var(--paper-sunk)] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={course.thumbnailUrl}
          alt=""
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2 text-[0.68rem] uppercase tracking-wide text-[var(--copper-strong)] font-display font-semibold mb-1.5">
          <span>{CATEGORY_LABELS[course.category] ?? course.category}</span>
          {course.dataSaverAvailable && (
            <span className="text-[var(--pine)] normal-case tracking-normal font-mono text-[0.65rem]">
              · data saver
            </span>
          )}
        </div>
        <h3 className="font-display font-bold text-base leading-snug mb-2 line-clamp-2">{course.title}</h3>
        <div className="flex items-center justify-between text-sm text-[var(--ink-soft)]">
          <span>
            {LEVEL_LABELS[course.level]} · {formatDuration(course.totalDurationMinutes)}
          </span>
          {course.avgRating ? (
            <span className="font-mono text-xs">
              ★{course.avgRating.toFixed(1)} ({course.reviewCount})
            </span>
          ) : null}
        </div>
        <div className="mt-2 font-display font-bold">
          {course.isFree ? <span className="text-[var(--pine)]">Free</span> : formatZmw(course.priceZmw)}
        </div>
      </div>
    </Link>
  );
}
