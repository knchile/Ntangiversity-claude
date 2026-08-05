import Link from "next/link";
import { prisma } from "@/lib/db";
import { CourseCard } from "@/components/CourseCard";
import { toCourseCards } from "@/lib/courses";
import { CATEGORY_LABELS } from "@/lib/format";
import { PromoBanners } from "@/components/PromoBanners";
import { Reveal } from "@/components/Reveal";
import { ProgressRing } from "@/components/ProgressRing";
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

const LEARNING_PATHS = [
  {
    value: "ai_skills",
    icon: "🤖",
    outcome: "Become the person in the room who knows how to use AI.",
    accent: "copper",
  },
  {
    value: "digital_skills",
    icon: "💻",
    outcome: "The everyday digital fluency every modern job now expects.",
    accent: "pine",
  },
  {
    value: "entrepreneurship",
    icon: "🚀",
    outcome: "Turn an idea into a real, running business.",
    accent: "copper",
  },
  {
    value: "technology",
    icon: "⚙️",
    outcome: "Practical technical skills employers pay for.",
    accent: "pine",
  },
  {
    value: "income_generation",
    icon: "💸",
    outcome: "Build income streams that don't depend on a single job.",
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
    body: "Mobile-first and priced for real life, launched in Zambia and expanding across Southern Africa.",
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

  const categoryCourseCounts = await prisma.course.groupBy({
    by: ["category"],
    where: { status: "published", isInternal: false },
    _count: { _all: true },
  });
  const countByCategory = new Map(categoryCourseCounts.map((c) => [c.category, c._count._all]));

  // A real course name for the hero mockup, so the illustrative widget isn't
  // showing a made-up title — falls back to a generic label if the catalog
  // is still empty (brand-new deploy, nothing published yet).
  const heroMockCourseTitle = featured[0]?.title ?? "AI Fundamentals";

  return (
    <div>
      {/* Hero — two-column: message on the left, a floating "product in
          action" composition on the right instead of empty space. */}
      <section className="relative overflow-hidden bg-[var(--deep)] text-[#F5EFE6]">
        <div className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-[var(--copper)] opacity-30 blur-[90px]" />
        <div className="pointer-events-none absolute top-1/2 -left-32 w-[360px] h-[360px] rounded-full bg-[var(--pine)] opacity-25 blur-[100px]" />
        <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-40" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="text-xs font-display font-semibold uppercase tracking-[0.18em] text-[var(--copper)] mb-5">
              Africa's AI &amp; Digital Skills Platform
            </div>
            <h1 className="font-display font-bold text-4xl sm:text-6xl leading-[1.05] text-balance max-w-xl">
              Where Africa's Next <span className="text-gradient-copper animate-gradient-pan">Innovators</span> Are
              Built.
            </h1>
            <p className="mt-5 text-lg sm:text-xl text-[#D8CFC3] max-w-xl">
              Practical AI and digital skills that help you get hired, grow a business, or create new income —
              designed for Africa, launched in Zambia.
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

          {/* Floating dashboard-widget composition — illustrative, built
              from real product concepts (progress rings, certificates, the
              AI assistant, streaks) rather than a static photo. */}
          <div className="relative hidden lg:block h-[420px]">
            <div className="absolute top-0 right-6 w-60 rounded-xl bg-[var(--deep-raised)]/90 backdrop-blur-md border border-[var(--deep-line)] p-4 shadow-xl animate-float">
              <div className="flex items-center gap-2 mb-2.5">
                <div className="w-6 h-6 rounded-full bg-[var(--copper)] flex items-center justify-center text-xs shrink-0">
                  ✨
                </div>
                <span className="text-xs font-display font-semibold">AI Learning Assistant</span>
              </div>
              <p className="text-xs text-[#D8CFC3] leading-relaxed">
                "Explain prompt engineering like I'm new to this — with an example."
              </p>
            </div>

            <div className="absolute top-36 right-32 w-52 rounded-xl bg-[var(--deep-raised)]/90 backdrop-blur-md border border-[var(--deep-line)] p-4 shadow-xl flex items-center gap-3 animate-float-delayed">
              <ProgressRing percent={72} size={52} strokeWidth={5} trackColor="rgba(245,239,230,0.14)">
                <span className="text-xs font-display font-bold">72%</span>
              </ProgressRing>
              <div className="min-w-0">
                <div className="text-xs font-display font-semibold truncate">{heroMockCourseTitle}</div>
                <div className="text-[0.65rem] text-[#B7AA9C] font-mono">In progress</div>
              </div>
            </div>

            <div className="absolute bottom-16 right-2 w-52 rounded-xl bg-[var(--deep-raised)]/90 backdrop-blur-md border border-[var(--deep-line)] p-4 shadow-xl animate-float-slow">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[var(--pine-soft)] flex items-center justify-center text-base shrink-0">
                  🎓
                </div>
                <div>
                  <div className="text-xs font-display font-semibold">Certificate Earned</div>
                  <div className="text-[0.65rem] text-[#B7AA9C] font-mono">Verifiable · shareable</div>
                </div>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 rounded-full bg-[var(--deep-raised)]/90 backdrop-blur-md border border-[var(--deep-line)] pl-2.5 pr-4 py-2 shadow-xl flex items-center gap-2 animate-float">
              <span className="text-lg">🔥</span>
              <span className="text-xs font-display font-bold">7-day streak</span>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <PromoBanners />
      </div>

      {/* Outcomes strip */}
      <section className="border-b border-[var(--line)] bg-[var(--paper-raised)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid sm:grid-cols-3 gap-6">
          {OUTCOMES.map((o, i) => (
            <Reveal key={o.title} delayMs={i * 90}>
              <div className="flex items-start gap-4">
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
            </Reveal>
          ))}
        </div>
      </section>

      {/* Learning paths — outcome-led, not just topic names */}
      <section className="bg-wash-copper">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <Reveal>
            <h2 className="font-display font-bold text-3xl mb-2">Choose Your Path</h2>
            <p className="text-[var(--ink-soft)] mb-8 max-w-prose">
              Five tracks built around what Africa's job market and economy need next — each one built around a
              real outcome, not just a topic.
            </p>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {LEARNING_PATHS.map((path, i) => {
              const count = countByCategory.get(path.value) ?? 0;
              return (
                <Reveal key={path.value} delayMs={i * 70}>
                  <Link
                    href={`/courses?category=${path.value}`}
                    className="group block h-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-raised)] p-5"
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl mb-4 ${
                        path.accent === "pine" ? "bg-[var(--pine-soft)]" : "bg-[var(--copper-soft)]"
                      }`}
                    >
                      {path.icon}
                    </div>
                    <div className="font-display font-bold text-lg mb-1.5">{CATEGORY_LABELS[path.value]}</div>
                    <p className="text-sm text-[var(--ink-soft)] mb-4">{path.outcome}</p>
                    <div className="flex items-center justify-between text-xs font-mono text-[var(--slate)]">
                      <span>
                        {count} course{count === 1 ? "" : "s"}
                      </span>
                      <span className="text-[var(--copper-strong)] font-semibold group-hover:translate-x-0.5 transition-transform">
                        Explore →
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured courses, or a launching-soon placeholder if the catalog is still empty */}
      {featuredCards.length > 0 ? (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t border-[var(--line)]">
          <Reveal>
            <div className="flex items-center justify-between mb-7">
              <h2 className="font-display font-bold text-3xl">Featured Courses</h2>
              <Link href="/courses" className="text-sm text-[var(--copper-strong)] font-semibold">
                See all →
              </Link>
            </div>
          </Reveal>
          <div className="flex sm:grid sm:grid-cols-3 gap-4 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            {featuredCards.map((c, i) => (
              <Reveal key={c.slug} delayMs={i * 70} className="shrink-0 sm:shrink w-[260px] sm:w-auto">
                <CourseCard course={c} />
              </Reveal>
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

      {/* Why Ntangiversity — asymmetric layout instead of 4 identical cards */}
      <section className="border-t border-[var(--line)] bg-[var(--paper-raised)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid lg:grid-cols-5 gap-10">
          <Reveal className="lg:col-span-2">
            <h2 className="font-display font-bold text-3xl mb-4">Why Ntangiversity</h2>
            <p className="text-[var(--ink-soft)] mb-6 max-w-prose">
              We're not building another video library. Every decision — pricing, curriculum, format — is built
              around one question: does this actually move someone toward a job, a business, or new income.
            </p>
            <div className="rounded-xl bg-[var(--deep)] text-[#F5EFE6] p-6 grid grid-cols-2 gap-5">
              <div>
                <div className="font-display font-bold text-2xl text-[var(--copper)]">5</div>
                <div className="text-xs text-[#B7AA9C] mt-0.5">Skill tracks</div>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-[var(--copper)]">100%</div>
                <div className="text-xs text-[#B7AA9C] mt-0.5">Mobile-first</div>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-[var(--copper)]">MoMo</div>
                <div className="text-xs text-[#B7AA9C] mt-0.5">No card needed</div>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-[var(--copper)]">✓</div>
                <div className="text-xs text-[#B7AA9C] mt-0.5">Verifiable certificates</div>
              </div>
            </div>
          </Reveal>

          <div className="lg:col-span-3 flex flex-col divide-y divide-[var(--line)]">
            {VALUE_PROPS.map((v, i) => (
              <Reveal key={v.title} delayMs={i * 80}>
                <div className="flex items-start gap-5 py-5 first:pt-0 last:pb-0">
                  <div className="shrink-0 w-11 h-11 rounded-xl bg-[var(--copper-soft)] flex items-center justify-center text-xl">
                    {v.icon}
                  </div>
                  <div>
                    <div className="font-display font-bold text-lg mb-1">{v.title}</div>
                    <p className="text-sm text-[var(--ink-soft)]">{v.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How it works — a connected timeline instead of 3 identical boxes */}
      <section className="bg-wash-pine">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <Reveal>
            <h2 className="font-display font-bold text-3xl mb-10">How It Works</h2>
          </Reveal>
          <div className="relative grid sm:grid-cols-3 gap-8 sm:gap-6">
            <div className="hidden sm:block absolute top-[22px] left-[16.5%] right-[16.5%] h-px bg-[var(--line-strong)]" />
            {HOW_IT_WORKS.map(([title, body], i) => (
              <Reveal key={title} delayMs={i * 100}>
                <div className="relative">
                  <div className="relative z-10 w-11 h-11 rounded-full bg-[var(--pine)] text-white font-display font-bold flex items-center justify-center mb-4 shadow-md">
                    {i + 1}
                  </div>
                  <div className="font-display font-bold text-lg mb-1.5">{title}</div>
                  <p className="text-sm text-[var(--ink-soft)]">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Regional ambition */}
      <section className="relative overflow-hidden border-t border-[var(--line)] bg-[var(--deep)] text-[#F5EFE6]">
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[280px] rounded-full bg-[var(--pine)] opacity-[0.15] blur-[110px]" />
        <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-30" />
        <Reveal className="relative">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 text-center">
            <h2 className="font-display font-bold text-2xl sm:text-3xl mb-3">
              Launched in Zambia. Built for Southern Africa.
            </h2>
            <p className="text-[#D8CFC3] max-w-2xl mx-auto">
              Ntangiversity launched in Zambia and is expanding across Zimbabwe and Namibia — built to become Africa's
              leading AI and digital skills platform.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Instructor CTA */}
      <section className="border-t border-[var(--line)] bg-[var(--pine-soft)]">
        <Reveal>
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
        </Reveal>
      </section>

      {/* Community + newsletter */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t border-[var(--line)]">
        <Reveal>
          <div className="grid sm:grid-cols-2 gap-10">
            <div className="text-center sm:text-left">
              <h2 className="font-display font-bold text-2xl mb-2">Join the Community</h2>
              <p className="text-[var(--ink-soft)] mb-5 max-w-prose">
                Connect with other learners right where you already check messages.
              </p>
              <a
                href="https://chat.whatsapp.com/Kw8gJHzWAp521pTfmxcjft"
                target="_blank"
                rel="noopener noreferrer"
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
                <form
                  action={submitNewsletterSignupAction}
                  className="flex flex-wrap gap-2 justify-center sm:justify-start"
                >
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
        </Reveal>
      </section>
    </div>
  );
}
