# Ntangiversity

An online learning academy for AI, digital skills, entrepreneurship, and
income generation, built mobile-first for Zambia and Africa.

This is the MVP implementation of the product architecture blueprint —
features, roles, journeys, database schema, and dashboards — built as a
real, self-hosted Next.js application rather than inside Hostinger Horizons
(a third-party website builder that can't be driven programmatically). The
data model and flows are a direct, faithful build of that blueprint, so the
same schema and product decisions carry over regardless of where it's
eventually hosted.

## Stack

- **Next.js 14** (App Router, Server Actions) — server-rendered by default,
  which keeps client-side JavaScript minimal. That matters for the "low
  bandwidth" principle in the blueprint: most pages ship almost no JS.
- **Prisma + Postgres** stands in for Hostinger Horizons' built-in database.
  It's a plain relational schema (see `prisma/schema.prisma`), so this is the
  same argument the blueprint's scalability section makes — the data model
  itself doesn't change as the app moves between hosts, only the
  `DATABASE_URL` it points at.
- **Tailwind CSS** for styling, using the palette/type tokens from the
  original architecture document (`globals.css`).

## Getting started

Requires a Postgres database — either local or a free hosted one (e.g.
[Neon](https://neon.tech)).

```bash
npm install
cp .env.example .env   # then fill in DATABASE_URL and SESSION_SECRET
npm run db:reset       # runs migrations and loads realistic seed data
npm run dev            # http://localhost:3000
```

Seed logins (password `password123` for all):

| Role       | Phone           | Name          |
|------------|-----------------|---------------|
| Admin      | +260971000001   | Chileshe Mwape |
| Instructor | +260971000002   | Mwansa Banda   |
| Instructor | +260971000004   | Natasha Phiri  |
| Student    | +260971000003   | Chanda Zulu    |

## Deploying (e.g. to Vercel)

The app is fully deploy-ready and self-migrating: `postinstall` runs `prisma
generate`, and the `build` script runs `prisma migrate deploy` before `next
build` — so every deploy applies any pending migrations automatically using
whatever `DATABASE_URL` is set in that environment. There's a real migration
history in `prisma/migrations/` (not just `db push`) backing this.

1. **Get a Postgres database.** [Neon](https://neon.tech) or [Vercel
   Postgres](https://vercel.com/storage/postgres) both have a free tier —
   either gives you a `DATABASE_URL` connection string.
2. **Create a Vercel project** from the `knchile/Ntangiversity-claude` repo,
   branch `claude/ntangiversity-mvp-architecture-p9d5tu` (Vercel auto-detects
   Next.js — no build config needed).
3. **Set environment variables** on the Vercel project: `DATABASE_URL` (from
   step 1) and `SESSION_SECRET` (any long random string, e.g. `openssl rand
   -base64 32`).
4. Deploy. Vercel's build runs the migration for you — the database ends up
   schema-complete with no separate manual step. Every push to the branch
   redeploys automatically once the project is connected.
5. **Optional: load the demo data.** From a machine that can reach your
   database (your own computer — not this sandbox, see below), run
   `DATABASE_URL="<your prod url>" npx tsx prisma/seed.ts` to get the same
   sample courses/accounts live.

That's the part that needs your own accounts/credentials rather than
something achievable from inside this sandbox — everything else (schema,
migrations, build config) is already committed and verified against a real
Postgres instance.

**Why seeding can't happen from this session:** this sandbox's network
policy only allows a small allowlist of outbound destinations (npm, GitHub,
Anthropic's API, etc.) — it can't reach an arbitrary Postgres host like a
Neon database, by design. That's exactly why migrations run inside Vercel's
build instead of from here: Vercel's build environment has normal internet
access, this sandbox deliberately doesn't.

## What's real vs. mocked

Everything in the schema, business logic, and UI is fully functional and
backed by real database writes — enrollments, progress tracking, quiz
grading, certificate issuance, payouts, coupons, etc. all work end-to-end.
Two categories of third-party integration are deliberately stubbed, because
they require real accounts with an external provider that this build can't
create on your behalf:

- **Mobile money (MTN/Airtel).** Checkout creates a real `payments` row and
  walks through the real "waiting for approval" UI, but there's no live
  aggregator wired up, so approval is a "Simulate approval on phone" button
  standing in for the provider's webhook. Swap that button for a real
  webhook handler once you have a Flutterwave/DPO/aggregator account — the
  finalize logic it calls (`simulateApprovalAction` in
  `src/actions/checkout.ts`) is exactly what a real webhook would invoke.
- **WhatsApp/SMS delivery.** Every notification trigger point (enrollment,
  payment receipt, certificate issued, course approved, etc.) writes a real
  row to `notifications_log` and is visible in the in-app notification
  center (`/notifications`), but no message is actually sent over WhatsApp
  or SMS yet. See `src/lib/notify.ts` and `src/lib/otp.ts` — both are built
  so that connecting a real WhatsApp Business API or SMS gateway account is
  a one-line change at the send call, not a redesign.
- **Video hosting.** Lesson videos render as a labeled placeholder frame
  rather than a real player, since there's no CDN video host connected yet
  (that's a Phase 2 item in the scalability plan, not an MVP blocker). The
  Data Saver toggle, progress tracking, and "mark complete" flow all work
  against this placeholder exactly as they would against real video.

## Verifying it works

```bash
npm run db:reset && npm run dev   # in one terminal
npm run smoke                     # in another, once the server is up
```

`scripts/smoke-test.mjs` drives the real app with Playwright through the
golden path end to end: signup → OTP → interests → dashboard, course
discovery and filtering, full mobile-money checkout, lesson progress and
quiz auto-grading, certificate issuance and public verification, the
instructor studio, and the admin approval queue. All 24 checks pass against
a fresh seed.

## Project structure

```
prisma/schema.prisma       Full data model (see blueprint Section 4)
prisma/migrations/         Version-controlled migration history
prisma/seed.ts             Realistic Zambia-grounded demo data
src/app/                   Pages (App Router) — one folder per route
src/actions/                Server Actions — all mutations live here
src/lib/                    Shared logic: auth, payments, progress, certificates,
                            referrals, notifications
src/components/             Shared UI (Nav, CourseCard, AdminNav)
scripts/smoke-test.mjs      End-to-end Playwright smoke test
```

## Next steps toward production

1. Connect a real mobile money aggregator and replace the simulated
   approval with a signed webhook handler.
2. Connect the WhatsApp Business API (or an SMS gateway as fallback) and
   swap the `logged_only` status in `notify()` for a real send.
3. Move video to a CDN-backed host (Bunny Stream, Cloudflare Stream, or
   similar) once course catalog size and viewership justify it.
4. Deploy (see above) — the only remaining step is supplying your own
   Postgres and Vercel credentials.
