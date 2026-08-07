import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { CourseCard } from "@/components/CourseCard";
import { toCourseCards, withPinnedFirst } from "@/lib/courses";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/lib/format";
import { PromoBanners } from "@/components/PromoBanners";

type SearchParams = {
  q?: string;
  category?: string;
  level?: string;
  price?: string; // "free" | "paid"
  dataSaver?: string; // "1"
};

export function generateMetadata({ searchParams }: { searchParams: SearchParams }): Metadata {
  const category = searchParams.category ? CATEGORY_LABELS[searchParams.category as keyof typeof CATEGORY_LABELS] : null;
  const title = category ? `${category} Courses | Ntangiversity` : "Course Catalog | Ntangiversity";
  const description = category
    ? `Browse ${category.toLowerCase()} courses on Ntangiversity — practical, mobile-money-priced, and built for Africa.`
    : "Practical AI, digital skills, and business courses built for Africa — pay with MTN, Airtel, or Zamtel Money, no card required.";
  return {
    title,
    description,
    alternates: { canonical: category ? `/courses?category=${searchParams.category}` : "/courses" },
  };
}

export default async function CoursesPage({ searchParams }: { searchParams: SearchParams }) {
  const totalPublished = await prisma.course.count({ where: { status: "published", isInternal: false } });

  if (totalPublished === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="text-xs font-display font-semibold uppercase tracking-[0.18em] text-[var(--copper-strong)] mb-4">
          The Catalog Is Launching Soon
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl mb-4">
          We're building a curriculum worth waiting for.
        </h1>
        <p className="text-[var(--ink-soft)] mb-8 max-w-prose mx-auto">
          The first courses are in development with real employers and industry practitioners. Create a free
          account now and be the first to know when enrollment opens.
        </p>
        <Link
          href="/signup"
          className="inline-block bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-display font-bold rounded px-6 py-3"
        >
          Get Notified
        </Link>
      </div>
    );
  }

  const where: Record<string, unknown> = { status: "published", isInternal: false };
  if (searchParams.q) where.title = { contains: searchParams.q, mode: "insensitive" };
  if (searchParams.category) where.category = searchParams.category;
  if (searchParams.level) where.level = searchParams.level;
  if (searchParams.price === "free") where.isFree = true;
  if (searchParams.price === "paid") where.isFree = false;
  if (searchParams.dataSaver === "1") where.dataSaverAvailable = true;

  const courses = withPinnedFirst(await prisma.course.findMany({ where, orderBy: { createdAt: "desc" } }));
  const cards = await toCourseCards(courses);

  const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-sm border ${
      active
        ? "bg-[var(--copper)] text-white border-[var(--copper)]"
        : "border-[var(--line-strong)] hover:bg-[var(--paper-sunk)]"
    }`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <PromoBanners />
      <h1 className="font-display font-bold text-3xl mb-6">Course catalog</h1>

      <form method="GET" className="mb-6">
        <input
          name="q"
          defaultValue={searchParams.q}
          placeholder="Search courses..."
          className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-4 py-2.5 mb-4"
        />
        {searchParams.category && <input type="hidden" name="category" value={searchParams.category} />}
        {searchParams.level && <input type="hidden" name="level" value={searchParams.level} />}
        {searchParams.price && <input type="hidden" name="price" value={searchParams.price} />}
        {searchParams.dataSaver && <input type="hidden" name="dataSaver" value={searchParams.dataSaver} />}
        <button className="sr-only">Search</button>
      </form>

      <div className="flex flex-wrap gap-2 mb-3">
        <a href={buildUrl(searchParams, { category: undefined })} className={chip(!searchParams.category)}>
          All categories
        </a>
        {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
          <a key={value} href={buildUrl(searchParams, { category: value })} className={chip(searchParams.category === value)}>
            {label}
          </a>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        <a href={buildUrl(searchParams, { level: undefined })} className={chip(!searchParams.level)}>
          Any level
        </a>
        {Object.entries(LEVEL_LABELS).map(([value, label]) => (
          <a key={value} href={buildUrl(searchParams, { level: value })} className={chip(searchParams.level === value)}>
            {label}
          </a>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mb-8">
        <a href={buildUrl(searchParams, { price: undefined })} className={chip(!searchParams.price)}>
          Any price
        </a>
        <a href={buildUrl(searchParams, { price: "free" })} className={chip(searchParams.price === "free")}>
          Free
        </a>
        <a href={buildUrl(searchParams, { price: "paid" })} className={chip(searchParams.price === "paid")}>
          Paid
        </a>
        <a
          href={buildUrl(searchParams, { dataSaver: searchParams.dataSaver === "1" ? undefined : "1" })}
          className={chip(searchParams.dataSaver === "1")}
        >
          Data Saver available
        </a>
      </div>

      {cards.length === 0 ? (
        <p className="text-[var(--ink-soft)] py-12 text-center">No courses match yet — try clearing a filter.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => (
            <CourseCard key={c.slug} course={c} />
          ))}
        </div>
      )}
    </div>
  );
}

function buildUrl(current: SearchParams, patch: Partial<SearchParams>) {
  const merged: SearchParams = { ...current, ...patch };
  const params = new URLSearchParams();
  Object.entries(merged).forEach(([k, v]) => {
    if (v) params.set(k, v);
  });
  const qs = params.toString();
  return qs ? `/courses?${qs}` : "/courses";
}
