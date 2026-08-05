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
      className="group block h-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-raised)] overflow-hidden shrink-0 w-[260px] sm:w-auto hover:border-[var(--copper)]"
    >
      <div className="relative w-full aspect-video bg-[var(--paper-sunk)] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={course.thumbnailUrl}
          alt=""
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />

        <div className="absolute top-2.5 left-2.5">
          <span className="badge bg-[var(--deep)]/80 backdrop-blur-sm text-[#F5EFE6] border border-white/10">
            {CATEGORY_LABELS[course.category] ?? course.category}
          </span>
        </div>
        {course.dataSaverAvailable && (
          <div className="absolute top-2.5 right-2.5">
            <span className="badge bg-[var(--pine)]/90 backdrop-blur-sm text-white" title="Works on a low-data connection">
              📶 data saver
            </span>
          </div>
        )}

        <div className="absolute bottom-2.5 right-2.5">
          <span className="rounded-md bg-[var(--paper-raised)] px-2.5 py-1 text-sm font-display font-bold shadow-md">
            {course.isFree ? <span className="text-[var(--pine)]">Free</span> : formatZmw(course.priceZmw)}
          </span>
        </div>
      </div>

      <div className="p-4">
        <h3 className="font-display font-bold text-base leading-snug mb-2.5 line-clamp-2 group-hover:text-[var(--copper-strong)] transition-colors">
          {course.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-[var(--slate)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="font-medium text-[var(--ink-soft)]">{LEVEL_LABELS[course.level]}</span>
            <span aria-hidden>·</span>
            <span>⏱ {formatDuration(course.totalDurationMinutes)}</span>
          </span>
          {course.avgRating ? (
            <span className="inline-flex items-center gap-1 font-mono text-[var(--warn)]">
              <span aria-hidden>★</span>
              {course.avgRating.toFixed(1)}
              <span className="text-[var(--slate)]">({course.reviewCount})</span>
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
