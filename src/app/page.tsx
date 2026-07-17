import Link from "next/link";
import { prisma } from "@/lib/db";
import { CourseCard } from "@/components/CourseCard";
import { toCourseCards } from "@/lib/courses";
import { CATEGORY_LABELS } from "@/lib/format";

export default async function LandingPage() {
  const [featured, studentCount, courseCount] = await Promise.all([
    prisma.course.findMany({
      where: { status: "published" },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 6,
    }),
    prisma.user.count({ where: { role: "student" } }),
    prisma.course.count({ where: { status: "published" } }),
  ]);
  const featuredCards = await toCourseCards(featured);

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[var(--line)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid sm:grid-cols-2 gap-10 items-center">
          <div>
            <h1 className="font-display font-bold text-4xl sm:text-5xl leading-tight text-balance">
              Learn AI, digital skills, and how to earn from them — on your phone, in Kwacha.
            </h1>
            <p className="mt-4 text-lg text-[var(--ink-soft)] max-w-prose">
              Bite-sized courses built for Zambia: mobile money checkout, WhatsApp community, and lessons that work
              even when data is tight.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-5 py-3"
              >
                Start Learning Free
              </Link>
              <Link
                href="/courses"
                className="border border-[var(--line-strong)] font-semibold rounded px-5 py-3 hover:bg-[var(--paper-sunk)]"
              >
                Browse courses
              </Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[280px]">
            <div className="rounded-[28px] border-4 border-[var(--ink)] bg-[var(--paper-raised)] p-3 shadow-lg">
              <div className="rounded-2xl bg-[var(--paper-sunk)] p-4 space-y-3">
                <div className="text-xs font-mono text-[var(--slate)]">Continue learning</div>
                <div className="font-display font-bold text-sm">AI for Small Business</div>
                <div className="h-2 rounded-full bg-[var(--line-strong)] overflow-hidden">
                  <div className="h-full bg-[var(--pine)]" style={{ width: "40%" }} />
                </div>
                <div className="text-xs text-[var(--slate)] font-mono">40% complete</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section className="border-b border-[var(--line)] bg-[var(--paper-raised)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap gap-x-10 gap-y-2 text-sm font-mono text-[var(--ink-soft)]">
          <span>{studentCount}+ Zambian learners</span>
          <span>{courseCount}+ courses</span>
          <span>Built in Lusaka</span>
        </div>
      </section>

      {/* Category grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="font-display font-bold text-2xl mb-6">What do you want to learn?</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <Link
              key={value}
              href={`/courses?category=${value}`}
              className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] p-4 text-center font-display font-semibold hover:bg-[var(--paper-sunk)]"
            >
              {label}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured courses */}
      {featuredCards.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display font-bold text-2xl">Featured courses</h2>
            <Link href="/courses" className="text-sm text-[var(--copper-strong)] font-medium">
              See all →
            </Link>
          </div>
          <div className="flex sm:grid sm:grid-cols-3 gap-4 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            {featuredCards.map((c) => (
              <CourseCard key={c.slug} course={c} />
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-[var(--line)]">
        <h2 className="font-display font-bold text-2xl mb-6">How it works</h2>
        <div className="grid sm:grid-cols-3 gap-6">
          {[
            ["Sign up free", "Just your name and phone number — verified with a one-time code."],
            ["Enroll with mobile money", "Pay with MTN Mobile Money or Airtel Money, right from checkout."],
            ["Learn and earn a certificate", "Complete the course and get a certificate you can verify and share."],
          ].map(([title, body], i) => (
            <div key={title} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
              <div className="font-mono text-xs text-[var(--copper-strong)] mb-2">STEP {i + 1}</div>
              <div className="font-display font-bold mb-1.5">{title}</div>
              <p className="text-sm text-[var(--ink-soft)]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Success story */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-[var(--line)]">
        <blockquote className="max-w-2xl">
          <p className="font-body italic text-xl text-[var(--ink)]">
            "After the AI for Small Business course I started taking design orders on WhatsApp."
          </p>
          <footer className="mt-3 text-sm text-[var(--ink-soft)] font-mono">— Chanda, Ndola</footer>
        </blockquote>
      </section>

      {/* Instructor CTA */}
      <section className="border-t border-[var(--line)] bg-[var(--pine-soft)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display font-bold text-2xl mb-2">Have a skill worth teaching?</h2>
            <p className="text-[var(--ink-soft)] max-w-prose">
              Apply to become an instructor and earn from every student who enrolls in your course.
            </p>
          </div>
          <Link
            href="/instructor/apply"
            className="bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-5 py-3 whitespace-nowrap"
          >
            Apply to teach
          </Link>
        </div>
      </section>

      {/* WhatsApp CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-[var(--line)] text-center">
        <p className="font-display font-bold text-xl mb-2">Join the Ntangiversity community on WhatsApp</p>
        <p className="text-[var(--ink-soft)] mb-4">
          Study groups, course announcements, and support — right where you already check messages.
        </p>
        <a
          href="https://wa.me/260970000000"
          className="inline-block border border-[var(--line-strong)] font-semibold rounded px-5 py-3 hover:bg-[var(--paper-sunk)]"
        >
          Join on WhatsApp
        </a>
      </section>

      <footer className="border-t border-[var(--line-strong)] bg-[var(--paper-raised)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-sm text-[var(--slate)] flex flex-wrap justify-between gap-4">
          <span>© {new Date().getFullYear()} Ntangi Technologies</span>
          <span className="font-mono">Ntangiversity.com</span>
        </div>
      </footer>
    </div>
  );
}
