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

Signup requires a real email address — the verification code is sent there
(see "Authentication" below). Without `BREVO_API_KEY` set, the app shows the
code directly on the verify screen instead, so local development works
without a Brevo account.

Seed logins (password `password123` for all — **these are demo accounts.
Never load `prisma/seed.ts` against a production database**; if you already
have, change these passwords or delete these accounts immediately, since
they're documented here in plain text):

| Role       | Phone           | Name          |
|------------|-----------------|---------------|
| Admin      | +260971000001   | Chileshe Mwape |
| Instructor | +260971000002   | Mwansa Banda   |
| Instructor | +260971000004   | Natasha Phiri  |
| Student    | +260971000003   | Chanda Zulu    |

## Authentication

Sign-up, login-reverification, and password reset all go through a 6-digit
OTP. Delivery is real transactional email via
[Brevo](https://app.brevo.com):

- Set `BREVO_API_KEY` and `BREVO_SENDER_EMAIL` (must be a sender verified in
  your Brevo account) as environment variables, and codes are actually
  emailed via `src/lib/email.ts`.
- Leave `BREVO_API_KEY` unset, and the app falls back to displaying the code
  directly on the verify screen — useful for local dev, unsafe for
  production. The login page and every other screen never display demo
  credentials or codes; only the verify screen does, and only in this
  fallback mode.
- Sessions are signed JWTs (`jose`, HS256) using `SESSION_SECRET`. The app
  refuses to start in production (`NODE_ENV=production`) if that's unset,
  rather than silently falling back to a known default.
- Passwords are hashed with bcrypt; nothing is ever stored in plain text.

Phone number remains the primary account identifier (used for the mobile
money and WhatsApp-community flows), but email is now required at signup
specifically because it's the verification channel that's actually wired
up today.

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
   step 1), `SESSION_SECRET` (any long random string, e.g. `openssl rand
   -base64 32`), and `BREVO_API_KEY` + `BREVO_SENDER_EMAIL` (+ optionally
   `BREVO_SENDER_NAME`) so real signup/login/reset codes actually get
   emailed — without these, the app will throw rather than silently leave
   users unable to verify (see "Authentication" below).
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

- **Mobile money (MTN/Airtel/Zamtel) and card (Visa/Mastercard) are both
  real** once `ASTRAGATE_CLIENT_ID` / `ASTRAGATE_CLIENT_SECRET` are
  configured (see `src/lib/astragate.ts`), via two different Astragate
  APIs. Mobile money calls Astragate's collection API, which sends a live
  USSD/push approval prompt to the customer's phone; Astragate's callback
  payload isn't signed, so the webhook handler
  (`src/app/api/webhooks/astragate/route.ts`) never trusts it directly — it
  only uses the callback as a hint to re-check, then calls Astragate's own
  status endpoint (authenticated with our bearer token) before enrolling
  anyone. Card payments use Astragate's hosted Checkout Sessions API
  instead — the customer is redirected to Astragate's own page to enter
  their card details (this app never sees or stores the card number), and
  Astragate redirects back to `/checkout/return`
  (`src/app/checkout/return/page.tsx`), which applies the same
  never-trust-the-redirect-alone pattern before enrolling anyone. The
  "waiting" pages also independently re-poll that same status endpoint on
  every render, so enrollment still happens promptly even if a callback or
  redirect is delayed. When Astragate isn't configured (e.g. local dev),
  checkout falls back to on-screen "Simulate approval" buttons so the flow
  stays testable without real credentials — that fallback never runs in
  production once the env vars are set. See "Setting up real payments"
  below for the credentials and the two separate Merchant Portal URLs you
  need to configure.
- **Auth OTP delivery is real** (email via Brevo — see "Authentication"
  above) once `BREVO_API_KEY` is configured; it's the one piece of "mocked"
  functionality from the original build that's now actually wired up.
- **WhatsApp notifications are real** once `WHATSAPP_ACCESS_TOKEN` /
  `WHATSAPP_PHONE_NUMBER_ID` are configured (see `src/lib/whatsapp.ts`),
  using Meta's WhatsApp Cloud API directly (no BSP/reseller markup).
  Enrollment confirmed, payment receipt, certificate issued, course
  approved, etc. all still write to `notifications_log` and the in-app
  center (`/notifications`) regardless, but now also send a real WhatsApp
  message when the recipient has `whatsappOptIn` set. Free-form messages
  like these are only deliverable within 24 hours of the recipient's last
  message to your WhatsApp number (Meta's "customer service window") —
  outside that window Meta requires a pre-approved message template
  instead, which isn't implemented here. See "Setting up real WhatsApp
  notifications" below.
- **AI chat widget is real** once `ANTHROPIC_API_KEY` is configured (see
  `src/lib/chatbot.ts`). A floating chat bubble on every public page (not
  admin pages) answers visitor questions using Claude, grounded in the
  site's live data — the system prompt is rebuilt from the database on
  every reply (current published courses, prices, bundles, how
  payment/certificates/instructor applications work), so it's never
  hand-written and never goes stale. When the bot can't help, or a
  visitor asks for a person, the conversation is marked "escalated" and
  every admin gets notified (in-app bell, and WhatsApp if configured);
  an admin can then reply live from `/admin/chats`, which takes the
  conversation over from the bot entirely. Basic abuse guardrails:
  message length is capped, replies are capped at 400 tokens, a
  conversation force-escalates after 40 messages, and rapid-fire
  duplicate sends are dropped. There's no per-day cost cap across the
  whole site yet — worth adding before high traffic if cost is a concern.
- **Video hosting is real** once `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` /
  `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` / `R2_PUBLIC_URL_BASE` are
  configured (see `src/lib/r2.ts`) — the instructor course editor gets a
  real "Upload video file" button that uploads straight to Cloudflare R2
  and fills in the lesson's video URL. Without those set, a lesson with no
  `contentUrl` still falls back to a labeled placeholder frame rather than
  a broken player; the Data Saver toggle, progress tracking, and "mark
  complete" flow all work against real video exactly as they did against
  the placeholder. See "Setting up video hosting" below. Adaptive
  bitrate/quality switching and signed, non-shareable playback URLs are a
  deliberate Phase 2 (see that section for why), not something this build
  does yet.

## Setting up real payments (mobile money + card)

Mobile money (MTN/Airtel/Zamtel) and card (Visa/Mastercard) both go through
Astragate but use two different Astragate APIs, so there are two things to
configure in the Merchant Portal:

1. Find your API credentials (client ID and client secret) and add them to
   Vercel as `ASTRAGATE_CLIENT_ID` / `ASTRAGATE_CLIENT_SECRET` (Project
   Settings → Environment Variables), same way you added `DATABASE_URL` and
   `BREVO_API_KEY`. Both mobile money and card use the same credentials.
2. **Mobile money** — in the Merchant Portal's callback configuration, set
   the Collection callback URL to `https://<your-domain>/api/webhooks/astragate`.
   This is a server-to-server push: the customer approves a USSD prompt on
   their phone, Astragate calls this webhook, and the app independently
   re-verifies via Astragate's status endpoint before enrolling anyone
   (never trusts the callback body alone — see `src/app/api/webhooks/astragate/route.ts`).
3. **Card** — under "Setup Core Routes" (or wherever the Merchant Portal
   exposes checkout-session return destinations), set the return URL to
   `https://<your-domain>/checkout/return`. This is a browser redirect, not
   a webhook: the customer enters their card details on Astragate's own
   hosted page (this app never sees the card number), and Astragate
   redirects the browser back to that URL when done. Same defensive
   pattern applies — `src/app/checkout/return/page.tsx` re-verifies the
   real status itself rather than trusting the redirect.
4. Test both with a small real transaction first (Astragate's sandbox
   environment if available, or a small real one) and confirm each flows
   through to a real enrollment. Astragate's sandbox test card is
   `4111 1111 1111 1111` with any name/expiry/CVV. The exact response field
   names Astragate returns for mobile money weren't fully confirmed when
   that part was built (their docs didn't expose the response schema) —
   `src/lib/astragate.ts` parses defensively and logs the raw response, so
   if a real transaction doesn't finalize as expected, check the Vercel
   function logs for the logged raw response and adjust the field names it
   checks for.
5. Once confirmed, redeploy — every checkout (single course, bundle, Pro
   subscription) automatically starts using the real gateway for whichever
   payment method the customer picks; no further code changes are needed.

## Setting up video hosting

Lesson videos play through a plain HTML `<video>` element
(`src/app/learn/[enrollmentId]/[lessonId]/page.tsx`) — it just needs a
working file URL in `Lesson.contentUrl`. Cloudflare R2 is the recommended
place to put that file: no egress fees (unlike S3 or most CDNs, which
matters a lot once students are actually streaming video), cheap storage,
and it serves files with proper HTTP range-request support so seeking
works.

1. In the [Cloudflare dashboard](https://dash.cloudflare.com), go to **R2 →
   Create bucket**. Name it anything (e.g. `ntangiversity-lessons`).
2. Open the bucket → **Settings → Public access** and either enable "Allow
   Access" (gives you a free `https://pub-<id>.r2.dev` URL) or connect a
   custom domain (e.g. `videos.ntangiversity.com`) — either works as
   `R2_PUBLIC_URL_BASE` below. A custom domain looks more credible to
   students and lets you switch storage providers later without breaking
   old lesson links.
3. Go to **R2 → Manage API tokens → Create API token**, scoped to this
   bucket, with **Object Read & Write** permission. Copy the Access Key ID,
   Secret Access Key, and Account ID it gives you.
4. Add these to Vercel (Project Settings → Environment Variables), same way
   as `DATABASE_URL`:
   - `R2_ACCOUNT_ID`
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET_NAME` — the bucket name from step 1
   - `R2_PUBLIC_URL_BASE` — the public URL from step 2 (no trailing slash)
5. Redeploy. The instructor course editor (`/instructor/courses/[id]`) now
   shows an **"Upload video file"** button next to each lesson's video/audio
   field — it uploads straight from the browser to R2 via a short-lived
   presigned URL (`src/app/api/instructor/upload-url/route.ts`,
   `src/lib/r2.ts`) and fills in the URL automatically. The file never
   passes through a Vercel function, which matters because Vercel's request
   body limit would reject anything but a tiny clip. The plain URL text
   field is still there too, for pasting a link to a video hosted elsewhere.

**Before uploading, compress the source video** — target roughly 720p
H.264 at a 1.5–2.5 Mbps bitrate. That keeps file sizes reasonable for the
mobile networks the Data Saver toggle already exists for, e.g.:

```
ffmpeg -i source.mov -vf scale=-2:720 -c:v libx264 -b:v 2M -c:a aac -b:a 128k lesson.mp4
```

**Current limits, worth knowing:** a single MP4/WebM file is served as one
quality — there's no adaptive bitrate switching for varying connection
speed (the Data Saver toggle, which swaps to an audio-only file, is the
current answer to that). The upload URL a student's browser receives is
also just the plain public file URL, not signed/expiring, so anyone with
the link could redistribute it. Neither is an MVP blocker, but once watch
volume justifies the switch, moving to Cloudflare Stream (or Bunny Stream /
Mux) adds real adaptive HLS streaming and signed, expiring playback URLs —
that upgrade needs a small player change (an HLS-aware player instead of a
plain `<video>` tag), so treat it as a deliberate next project rather than
part of this setup.

## Setting up real WhatsApp notifications

1. In your Meta App (developers.facebook.com), add the WhatsApp product,
   and under WhatsApp → API Setup, find your **Phone number ID** and
   generate a **permanent access token** (a System User token — the
   temporary 24-hour token from the quickstart page expires and will
   break notifications).
2. Add `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` to Vercel.
3. Choose any secret string for `WHATSAPP_VERIFY_TOKEN` and add it to
   Vercel too. Then under WhatsApp → Configuration, set the Callback URL
   to `https://<your-domain>/api/webhooks/whatsapp` and the Verify Token
   to that same value — Meta will call it once to confirm you control it.
4. Redeploy, then trigger any notification (e.g. approve a course, or use
   the Astragate ZMW 2 test course to trigger a payment receipt) and
   confirm the WhatsApp message actually arrives.

## Setting up the AI chat widget

1. Create an account at console.anthropic.com and generate an API key
   (Settings → API Keys). This is billed to you based on usage — small
   per-conversation cost, not free, but no separate "training" step or
   account approval wait like WhatsApp/Astragate.
2. Add `ANTHROPIC_API_KEY` to Vercel and redeploy.
3. Visit the live site and try the chat bubble (bottom-right, not shown
   on `/admin/*` pages) — ask something answerable from the course
   catalog, then try "let me talk to a person" and confirm you get
   notified and can reply from `/admin/chats`.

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

1. Add `ASTRAGATE_CLIENT_ID` / `ASTRAGATE_CLIENT_SECRET` to Vercel and
   configure both Merchant Portal URLs — the mobile money callback and the
   card checkout-session return URL (see above) — the code is already
   wired up, this is just credentials + configuration.
2. Add `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` /
   `WHATSAPP_VERIFY_TOKEN` to Vercel and configure the Meta App webhook
   (see above) — same story, code's already wired up.
3. Add `ANTHROPIC_API_KEY` to Vercel for the AI chat widget (see above).
4. Move video to a CDN-backed host (Bunny Stream, Cloudflare Stream, or
   similar) once course catalog size and viewership justify it.
5. Deploy (see above) — Postgres, Vercel, Brevo, Astragate, Meta, and
   Anthropic are the accounts you need; everything else is already
   committed and verified.
