import Link from "next/link";
import { prisma } from "@/lib/db";
import { CourseCard } from "@/components/CourseCard";
import { toCourseCards } from "@/lib/courses";
import { CATEGORY_LABELS } from "@/lib/format";
import { PromoBanners } from "@/components/PromoBanners";
import { submitNewsletterSignupAction } from "@/actions/leads";

const OUTCOMES = [
  {
    icon: "💼",
    title: "Get Hired",
    body: "Build the skills employers are actively looking for in the AI era.",
    accent: "copper",
  },
  {
    icon: "📈",
    title: "Grow a Business",
    body: "Apply practical AI and digital tools to run and scale what you're building.",
    accent: "pine",
  },
  {
    icon: "💰",
    title: "Create Income",
    body: "Turn new skills into freelance work, side income, or your next opportunity.",
    accent: "copper",
  },
] as const;

const VALUE_PROPS = [
  {
    icon: "⚡",
    title: "Built for the AI Era",
    body: "Practical, job-ready skills — not outdated theory.",
  },
  {
    icon: "🌍",
    title: "Made for Africa",
    body: "Mobile-first and priced for real life, launching in Zambia and expanding across Southern Africa.",
  },
  {
    icon: "🎓",
    title: "Credentials That Count",
    body: "Verifiable certificates that prove what you can actually do.",
  },
  {
    icon: "🚀",
    title: "Learn, Then Earn",
    body: "Every course is built around a real outcome — a job, a business, or new income.",
  },
];

const HOW_IT_WORKS = [
  ["Create Your Account", "Sign up free in under a minute."],
  ["Enroll With Mobile Money", "Pay with MTN, Airtel, or Zamtel Money — no card required."],
  ["Learn and Get Certified", "Complete the curriculum and earn a certificate that verifies your skills."],
];

export default async function LandingPage({
  searchParams,
}: {
  searchParams?: { newsletterSubscribed?: string; newsletterError?: string };
}) {
  const featured = await prisma.course.findMany({
    where: { status: "published", isInternal: false },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: 6,
  });
  const featuredCards = await toCourseCards(featured);

  return (
    <div>
      {/* Hero — deliberately dark/premium regardless of system theme */}
      <section className="relative overflow-hidden bg-[var(--deep)] text-[#F5EFE6]">
        <div className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-[var(--copper)] opacity-30 blur-[90px]" />
        <div className="pointer-events-none absolute top-1/2 -left-32 w-[360px] h-[360px] rounded-full bg-[var(--pine)] opacity-25 blur-[100px]" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-xs font-display font-semibold uppercase tracking-[0.18em] text-[var(--copper)] mb-5">
            Africa's AI &amp; Digital Skills Platform
          </div>
          <h1 className="font-display font-bold text-4xl sm:text-6xl leading-[1.05] text-balance max-w-3xl">
            Where Africa's Next Innovators Are Built.
          </h1>
          <p className="mt-5 text-lg sm:text-xl text-[#D8CFC3] max-w-2xl">
            Practical AI and digital skills that help you get hired, grow a business, or create new income —
            designed for Africa, launching in Zambia.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-[var(--deep)] font-display font-bold rounded px-6 py-3.5"
            >
              Start Learning Free
            </Link>
            <Link
              href="/courses"
              className="border border-white/25 font-display font-semibold rounded px-6 py-3.5 hover:bg-white/10"
            >
              Explore Courses
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <PromoBanners />
      </div>

      {/* Outcomes strip */}
      <section className="border-b border-[var(--line)] bg-[var(--paper-raised)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid sm:grid-cols-3 gap-6">
          {OUTCOMES.map((o) => (
            <div key={o.title} className="flex items-start gap-4">
              <div
                className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${
                  o.accent === "pine" ? "bg-[var(--pine-soft)]" : "bg-[var(--copper-soft)]"
                }`}
              >
                {o.icon}
              </div>
              <div>
                <div className="font-display font-bold text-lg mb-1">{o.title}</div>
                <p className="text-sm text-[var(--ink-soft)]">{o.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Category grid */}
      <section className="bg-wash-copper">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="font-display font-bold text-3xl mb-2">Choose Your Path</h2>
          <p className="text-[var(--ink-soft)] mb-7 max-w-prose">
            Five tracks built around what Africa's job market and economy need next.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <Link
                key={value}
                href={`/courses?category=${value}`}
                className="rounded-lg border border-[var(--line-strong)] bg-[var(--paper-raised)] p-4 text-center font-display font-semibold hover:border-[var(--copper)] hover:text-[var(--copper-strong)] transition-colors"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured courses, or a launching-soon placeholder if the catalog is still empty */}
      {featuredCards.length > 0 ? (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t border-[var(--line)]">
          <div className="flex items-center justify-between mb-7">
            <h2 className="font-display font-bold text-3xl">Featured Courses</h2>
            <Link href="/courses" className="text-sm text-[var(--copper-strong)] font-semibold">
              See all →
            </Link>
          </div>
          <div className="flex sm:grid sm:grid-cols-3 gap-4 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            {featuredCards.map((c) => (
              <CourseCard key={c.slug} course={c} />
            ))}
          </div>
        </section>
      ) : (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t border-[var(--line)]">
          <h2 className="font-display font-bold text-3xl mb-2">The First Courses Are Coming</h2>
          <p className="text-[var(--ink-soft)] mb-8 max-w-prose">
            We're building a curriculum shaped with employers and industry practitioners — not just theory.
          </p>
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            {["01", "02", "03"].map((n) => (
              <div
                key={n}
                className="rounded border border-dashed border-[var(--line-strong)] bg-[var(--paper-raised)] p-6"
              >
                <div className="font-mono text-xs text-[var(--slate)] mb-3">COURSE {n}</div>
                <div className="font-display font-bold text-lg mb-1">In Development</div>
                <div className="text-sm text-[var(--ink-soft)]">Curriculum details coming soon.</div>
              </div>
            ))}
          </div>
          <Link
            href="/signup"
            className="inline-block bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-display font-bold rounded px-6 py-3"
          >
            Get Notified When Enrollment Opens
          </Link>
        </section>
      )}

      {/* Why Ntangiversity */}
      <section className="border-t border-[var(--line)] bg-[var(--paper-raised)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="font-display font-bold text-3xl mb-7">Why Ntangiversity</h2>
          <div className="grid sm:grid-cols-2 gap-5">
            {VALUE_PROPS.map((v) => (
              <div
                key={v.title}
                className="flex items-start gap-4 rounded-lg border border-[var(--line-strong)] bg-[var(--paper)] p-5"
              >
                <div className="shrink-0 w-11 h-11 rounded-xl bg-[var(--copper-soft)] flex items-center justify-center text-xl">
                  {v.icon}
                </div>
                <div>
                  <div className="font-display font-bold text-lg mb-1">{v.title}</div>
                  <p className="text-sm text-[var(--ink-soft)]">{v.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-wash-pine">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="font-display font-bold text-3xl mb-7">How It Works</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map(([title, body], i) => (
              <div key={title} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded-lg p-6">
                <div className="w-9 h-9 rounded-full bg-[var(--pine)] text-white font-display font-bold flex items-center justify-center mb-3">
                  {i + 1}
                </div>
                <div className="font-display font-bold mb-1.5">{title}</div>
                <p className="text-sm text-[var(--ink-soft)]">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Regional ambition */}
      <section className="relative overflow-hidden border-t border-[var(--line)] bg-[var(--deep)] text-[#F5EFE6]">
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[280px] rounded-full bg-[var(--pine)] opacity-[0.15] blur-[110px]" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-14 text-center">
          <h2 className="font-display font-bold text-2xl sm:text-3xl mb-3">
            Launching in Zambia. Built for Southern Africa.
          </h2>
          <p className="text-[#D8CFC3] max-w-2xl mx-auto">
            Ntangiversity starts in Zambia and is expanding across Zimbabwe and Namibia — built to become Africa's
            leading AI and digital skills platform.
          </p>
        </div>
      </section>

      {/* Instructor CTA */}
      <section className="border-t border-[var(--line)] bg-[var(--pine-soft)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display font-bold text-2xl mb-2">Teach the Skills That Matter</h2>
            <p className="text-[var(--ink-soft)] max-w-prose">
              We're building a faculty of practitioners, not lecturers. If you have real expertise in AI, digital
              skills, or entrepreneurship, help shape the curriculum.
            </p>
          </div>
          <Link
            href="/instructor/apply"
            className="bg-[var(--pine)] hover:opacity-90 text-white font-display font-bold rounded px-6 py-3.5 whitespace-nowrap"
          >
            Apply to Teach
          </Link>
        </div>
      </section>

      {/* Community + newsletter */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t border-[var(--line)]">
        <div className="grid sm:grid-cols-2 gap-10">
          <div className="text-center sm:text-left">
            <h2 className="font-display font-bold text-2xl mb-2">Join the Community</h2>
            <p className="text-[var(--ink-soft)] mb-5 max-w-prose">
              Connect with other learners right where you already check messages.
            </p>
            <a
              href="https://wa.me/260964490577"
              className="inline-block border border-[var(--line-strong)] font-display font-semibold rounded px-6 py-3 hover:bg-[var(--paper-sunk)]"
            >
              Join on WhatsApp
            </a>
          </div>
          <div className="text-center sm:text-left">
            <h2 className="font-display font-bold text-2xl mb-2">Not Ready to Sign Up?</h2>
            <p className="text-[var(--ink-soft)] mb-5 max-w-prose">
              Get an email when new courses launch — no account needed.
            </p>
            {searchParams?.newsletterSubscribed ? (
              <p className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm inline-block">
                You're on the list — thank you.
              </p>
            ) : (
              <form action={submitNewsletterSignupAction} className="flex flex-wrap gap-2 justify-center sm:justify-start">
                <input type="hidden" name="redirectTo" value="/" />
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-4 py-3 flex-1 min-w-[200px]"
                />
                <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-display font-bold rounded px-6 py-3 whitespace-nowrap">
                  Notify Me
                </button>
              </form>
            )}
            {searchParams?.newsletterError && (
              <p className="text-sm text-[var(--crit)] mt-2">That doesn't look like a valid email — try again.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
