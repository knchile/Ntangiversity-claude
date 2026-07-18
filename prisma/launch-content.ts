/**
 * Real launch content for Ntangiversity's first three courses.
 *
 * Unlike seed.ts (fictional demo data, local dev only, NEVER run against
 * production), this script is meant to be run against production. It's
 * idempotent — safe to re-run — and additive: it never touches existing
 * users, courses, or enrollments.
 *
 * Usage:
 *   DATABASE_URL="<your production url>" npx tsx prisma/launch-content.ts
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function randomReferralCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function randomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%";
  let out = "";
  for (let i = 0; i < 20; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

async function ensureTeamInstructor() {
  const email = "team@ntangiversity.com";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Using existing instructor account: ${existing.fullName} (${existing.email})`);
    return existing;
  }

  const password = randomPassword();
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      fullName: "Ntangiversity Team",
      phone: "+260970000001",
      email,
      passwordHash,
      role: "instructor",
      status: "active",
      referralCode: randomReferralCode(),
    },
  });
  console.log(`Created instructor account: ${email}`);
  console.log(`  Temporary password: ${password}`);
  console.log(`  (Log in once and change this, or reassign these courses to a named instructor later.)`);
  return user;
}

type LessonInput = {
  title: string;
  lessonType: "text" | "quiz" | "assignment";
  contentBody?: string;
  isPreviewable?: boolean;
  quiz?: { questionText: string; questionType: "multiple_choice" | "true_false"; options: string[]; correctAnswer: string }[];
};

type ModuleInput = { title: string; lessons: LessonInput[] };

type CourseInput = {
  title: string;
  slug: string;
  category: string;
  level: string;
  description: string;
  shortPitch: string;
  learningOutcomes: string[];
  requirements: string;
  thumbnailUrl: string;
  priceZmw: number;
  totalDurationMinutes: number;
  modules: ModuleInput[];
};

const COURSES: CourseInput[] = [
  {
    title: "AI Fundamentals for the Modern Workplace",
    slug: "ai-fundamentals-for-the-modern-workplace",
    category: "ai_skills",
    level: "beginner",
    description:
      "A practical, no-jargon introduction to using AI tools confidently at work — for students, recent graduates, and young professionals who want to be the candidate employers are actively looking for in the AI era.",
    shortPitch: "Practical AI skills that make you the candidate employers want to hire.",
    learningOutcomes: [
      "Use AI tools like ChatGPT confidently in real work tasks",
      "Write prompts that get useful, accurate results",
      "Talk about your AI skills credibly in interviews and on your CV",
      "Avoid the most common mistakes people make when starting with AI",
    ],
    requirements: "A smartphone or computer with internet access. No prior AI or technical experience needed.",
    thumbnailUrl: "/thumbnails/ai-fundamentals-workplace.svg",
    priceZmw: 149,
    totalDurationMinutes: 135,
    modules: [
      {
        title: "Understanding AI in the Workplace",
        lessons: [
          {
            title: "What AI Actually Means for Your Career",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## Why this matters now

Every job posting is starting to look different. Where employers once listed "proficient in Microsoft Office" as a baseline skill, they're now listing "comfortable using AI tools" — and that shift is happening faster in some industries than others, but it is happening everywhere.

This isn't about becoming a programmer or a data scientist. Being "good at AI" in a workplace sense means something much more practical: knowing how to use tools like ChatGPT, Copilot, or Gemini to get real work done faster and better than someone who doesn't.

## What AI is actually good at (and not good at)

AI tools are excellent at:
1. Drafting first versions of writing — emails, reports, social posts, proposals
2. Summarizing long documents into key points
3. Explaining unfamiliar topics in plain language
4. Brainstorming ideas when you're stuck
5. Reformatting and restructuring information

AI tools are still weak at:
1. Knowing facts specific to your business or local context
2. Being right 100% of the time — always check important details
3. Understanding nuance and tone the way a human colleague would
4. Making final decisions that carry real consequences

## The real career opportunity

Employers aren't looking for people who can build AI — they're looking for people who can use it well to do their actual job faster. A marketing assistant who can draft a week of social content in 20 minutes with AI, then polish it, is more valuable than one who spends 3 hours writing it from scratch. That's the skill this course builds.

By the end of this course, you'll be able to walk into an interview and describe specific, concrete ways you use AI tools in your work — not vague claims, but real examples.`,
          },
          {
            title: "The AI Tools Employers Actually Use Today",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## The tools worth knowing

You don't need to learn every AI tool that exists — you need to be fluent in the handful that show up in real workplaces across Africa and globally right now.

**General-purpose AI assistants** (ChatGPT, Microsoft Copilot, Google Gemini). These are the ones you'll use most. They handle writing, research, brainstorming, and analysis through plain conversation. Most have a free tier that's more than enough to build real skill.

**Writing and communication tools.** Tools built into email and document platforms (like Copilot in Outlook/Word, or Gemini in Gmail/Docs) that help you draft and edit directly where you already work.

**Design tools with AI built in** (Canva's Magic tools, for example). Useful if your work touches marketing, social media, or basic visual design — AI can generate first-draft graphics, resize designs, or suggest layouts.

**Spreadsheet and data tools.** AI features now built into spreadsheet tools that can explain formulas, clean up data, or summarize trends — handy for anyone in operations, finance, or admin roles.

## What "AI-ready" actually looks like on a CV

It's not a certificate that matters most — it's being able to say, specifically:

> "I use ChatGPT daily to draft first versions of client emails and reports, which cuts my writing time by half, and I always review and edit before sending."

That single sentence tells an employer more than "AI skills" as a bullet point ever could. The rest of this course is about earning the right to say something just as specific.`,
          },
          {
            title: "Module Check: AI in the Workplace",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What is the biggest risk of trusting AI-generated facts without checking them?",
                questionType: "multiple_choice",
                options: ["AI can sound confident while being wrong", "AI is too slow", "AI only works in English", "AI cannot write emails"],
                correctAnswer: "AI can sound confident while being wrong",
              },
              {
                questionText: "A strong prompt usually includes a role, a task, context, and a format.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "Practical AI Tools You Can Use Today",
        lessons: [
          {
            title: "Getting Started with an AI Assistant",
            lessonType: "text",
            contentBody: `## Setting up your first AI assistant

For this course, we'll use ChatGPT as the primary example — the skills transfer directly to Copilot, Gemini, or any similar tool, since they all work the same basic way.

**Getting access**
1. Go to the tool's website on your phone or computer browser.
2. Sign up with your phone number or email — the free tier is enough for everything in this course.
3. You'll land on a simple chat screen. That's it — no installation needed.

## Your first conversation

AI assistants work through plain conversation — you type what you want, and it responds. There's no special syntax to learn. Try starting with something simple and real to your life:

> "I'm applying for a customer service job. Help me write a short, confident introduction paragraph for my cover letter. I have 1 year of experience in retail."

Notice what happens: you'll get a draft back immediately. It won't be perfect — but it will be a real starting point that's faster than a blank page.

## The habit that matters most

The single most useful habit you can build in this course is this: whenever you're facing a blank page — an email, a report, a plan — open your AI assistant first. Not to replace your thinking, but to get past the hardest part of any task: starting.

Practice this today with one real task from your own life or work.`,
          },
          {
            title: "Writing Better Prompts: A Practical Framework",
            lessonType: "text",
            contentBody: `## Why some prompts get better answers

The difference between a mediocre AI response and a genuinely useful one is almost always in how the question was asked. Here's a simple framework that works for nearly everything: Role, Task, Context, Format.

**Role** — Tell the AI what perspective to take. "Act as an experienced small business accountant..."

**Task** — Say exactly what you want done. "...help me write a short explanation of cash flow..."

**Context** — Give it the specific details it needs. "...for a first-time business owner in Lusaka who just opened a small shop."

**Format** — Say how you want the answer shaped. "Keep it under 150 words, and use simple language, no jargon."

## Before and after

**Weak prompt:** "Write about marketing." You'll get something generic and useless.

**Strong prompt:** "Act as a marketing consultant for small businesses. Write 3 short social media post ideas for a hair salon in Ndola trying to attract new customers this month. Keep each post under 40 words and make them sound friendly, not corporate." You'll get something you could actually post today.

## Practice makes this automatic

This framework feels slow at first and becomes instant with practice. Try rewriting three "weak" requests from your own work or studies using Role, Task, Context, Format before moving to the next lesson.`,
          },
          {
            title: "Using AI for Research, Writing, and Summarizing",
            lessonType: "text",
            contentBody: `## Three tasks AI is genuinely great at

**1. Summarizing long documents.** Paste in a long report, article, or policy document and ask: "Summarize this in 5 bullet points, focused on what a small business owner needs to know." You'll save real time on anything you'd otherwise have to read cover to cover.

**2. First drafts of writing.** Reports, proposals, emails, social captions — anything you need to write starts faster with an AI first draft you then edit into your own voice. Never send an AI draft unedited; always make it sound like you.

**3. Explaining things you don't understand.** Ask AI to explain a confusing topic "like I'm new to this" or "in simple terms with an example." This works for anything from a legal term in a contract to a technical concept at work.

## The one rule that protects you

AI tools can sound confident while being wrong — this is called "hallucination." Never trust a specific fact, number, date, or quote from an AI without checking it against a real source, especially for anything that matters: legal information, medical information, financial figures, or anything you'll present to someone else as true.

Use AI to move faster. Use your own judgment to make sure you're right.`,
          },
          {
            title: "Practice: Write Job-Ready Prompts",
            lessonType: "assignment",
            contentBody:
              "Using the Role, Task, Context, Format framework from this module, write two prompts you could actually use in a job you want:\n\n1. A prompt to help you draft something specific to your target role (an email, a report section, a plan, a post — your choice).\n2. A prompt to help you prepare for an interview question you're nervous about.\n\nPaste both prompts below, along with a short note on what response you got and whether it was useful.",
          },
        ],
      },
      {
        title: "Making AI Skills Work For Your Career",
        lessons: [
          {
            title: "How to Talk About AI Skills in Interviews",
            lessonType: "text",
            contentBody: `## Don't say "I know AI" — show it

The weakest possible answer to "do you have AI skills?" is "yes, I use ChatGPT sometimes." The strongest answer is specific, and follows a simple pattern: tool + task + result.

> "I use ChatGPT to draft first versions of reports and client emails, which usually cuts my writing time in half. I always review and personalize before sending, so the final version is still genuinely mine."

## Questions you should be ready for

**"How do you make sure AI output is accurate?"** Talk about your habit of fact-checking anything specific — numbers, claims, names — before using it.

**"Give an example of a time AI saved you time."** Have one real, specific story ready from your own practice in this course.

**"What are the limits of AI, in your view?"** Show judgment: AI drafts, humans decide. AI doesn't know your specific business or local context unless you tell it.

## Practice out loud

Before your next interview, say your "tool + task + result" answer out loud at least three times. It should sound natural, not memorized.`,
          },
          {
            title: "Building an AI-Ready CV and Portfolio",
            lessonType: "text",
            contentBody: `## Where AI skills belong on your CV

Don't create a vague "AI Skills" section with no detail. Instead, weave specific examples into your actual experience bullets.

**Before:** "Handled customer inquiries."

**After:** "Handled customer inquiries, using AI tools to draft consistent, fast responses to common questions — reducing average reply time."

## A simple portfolio piece that works

Even without a "real" job yet, you can build proof: pick one task (a report, a marketing plan, a business idea) and complete it using AI tools the way you learned in this course. Save it. When someone asks about your AI skills, you have something real to show, not just tell.

## One last thing

The goal was never to make you "an AI expert." It was to make you someone who gets more done, faster, with better judgment about when to trust the tool and when not to. That's the actual skill employers are paying for.`,
          },
          {
            title: "Final Assessment",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's the strongest way to describe your AI skills in an interview?",
                questionType: "multiple_choice",
                options: ["Just say 'I use ChatGPT'", "Describe a specific tool, task, and result", "Avoid the question", "List every AI tool you've heard of"],
                correctAnswer: "Describe a specific tool, task, and result",
              },
              {
                questionText: "You should always personalize and review AI-drafted writing before sending it.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "AI & Digital Tools for Entrepreneurs",
    slug: "ai-and-digital-tools-for-entrepreneurs",
    category: "entrepreneurship",
    level: "beginner",
    description:
      "A practical course for small business owners and entrepreneurs who want to use AI and digital tools to save time, market smarter, and make better decisions — without hiring a team or buying expensive software.",
    shortPitch: "Run a smarter, faster business using AI and digital tools that don't cost a fortune.",
    learningOutcomes: [
      "Identify where AI can save your business real time and money",
      "Use AI to create marketing content and understand your customers",
      "Automate repetitive admin work so you can focus on growth",
      "Make better business decisions using simple data tools",
    ],
    requirements: "You're running or planning to run a small business. A smartphone or computer with internet access.",
    thumbnailUrl: "/thumbnails/ai-tools-entrepreneurs.svg",
    priceZmw: 199,
    totalDurationMinutes: 110,
    modules: [
      {
        title: "Running a Smarter Business with AI",
        lessons: [
          {
            title: "Where AI Actually Saves Small Businesses Time and Money",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## The real problem AI solves for small business owners

Running a small business means being the marketer, accountant, customer service rep, and manager all at once — usually with no budget to hire help for any of it. That's exactly the gap AI tools are good at filling.

This isn't about expensive software. Most of what's in this course is free or nearly free, and works from a phone.

## Four places AI pays for itself immediately

**1. Marketing content** — Instead of paying a designer or writer for every social post, you can draft solid first versions yourself in minutes.

**2. Customer communication** — Draft consistent, professional replies to common customer questions in seconds instead of typing the same answer for the tenth time.

**3. Admin and paperwork** — Emails, basic contracts, product descriptions, invoices — all faster with an AI-assisted first draft.

**4. Business planning** — Use AI as a thinking partner to pressure-test an idea, draft a simple plan, or think through a decision before committing money to it.

## What this course will not do

It won't run your business for you, and it won't replace knowing your customers and your market better than any tool ever could. What it will do is remove hours of repetitive work each week so you can spend more time on the parts of the business only you can do.`,
          },
          {
            title: "Common AI Tools for Business Owners",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## The starter toolkit

You don't need ten different tools. Here's what actually covers most small business needs:

**A general AI assistant** (ChatGPT, Gemini, Copilot) — for writing, planning, and answering "how do I..." questions about running your business.

**Canva with its AI features** — for social posts, flyers, and basic marketing designs, even with no design skill.

**WhatsApp Business** — not AI itself, but paired with AI-drafted quick replies, it becomes a fast, professional customer service channel.

**Your phone's voice-to-text** — combined with an AI assistant, this lets you dictate a rough idea while busy and get a clean written version back later.

## A simple way to start

Pick the one task in your business that eats the most time each week — writing posts, replying to customers, drafting descriptions — and commit to doing just that one task with AI for the next 7 days. Notice how much time you get back before adding anything else.`,
          },
          {
            title: "Module Check: AI for Business Owners",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What is the main benefit of AI tools for small business owners covered in this module?",
                questionType: "multiple_choice",
                options: [
                  "Replacing the need to understand your customers",
                  "Saving time on repetitive tasks like content and admin",
                  "Automatically growing your revenue",
                  "Eliminating the need for a business plan",
                ],
                correctAnswer: "Saving time on repetitive tasks like content and admin",
              },
              {
                questionText: "You need expensive software to start using AI in a small business.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "False",
              },
            ],
          },
        ],
      },
      {
        title: "Marketing and Sales with AI",
        lessons: [
          {
            title: "Writing Marketing Content with AI",
            lessonType: "text",
            contentBody: `## Marketing content is where AI saves the most time

If you're writing your own captions, product descriptions, or promotional messages, you already know how much time a "quick post" can eat up. Here's how to fix that.

## A repeatable formula

Give your AI assistant this pattern and adjust the details each time:

> "Act as a marketing assistant for a [type of business] in [your city]. Write [number] short social media posts about [product/offer/topic]. Keep each one under [word count] words, in a [friendly/professional/bold] tone, and include a clear call to action."

**Example:** "Act as a marketing assistant for a small catering business in Lusaka. Write 3 short WhatsApp status posts about our weekend party platters. Keep each one under 30 words, friendly tone, with a clear call to action to message us to order."

## Editing is not optional

AI-generated marketing content almost always needs a pass to sound like your business, not a generic template. Read every draft out loud — if it doesn't sound like something you'd actually say to a customer, rewrite that part.

## Beyond social posts

The same approach works for: product descriptions, WhatsApp broadcast messages, email newsletters, and even the text on a flyer. One well-written prompt can produce a week of content in minutes.`,
          },
          {
            title: "Using AI to Understand Your Customers",
            lessonType: "text",
            contentBody: `## Turning scattered feedback into decisions

Most small business owners have customer feedback scattered across WhatsApp messages, reviews, and conversations — but rarely time to make sense of it all. AI is good at exactly this kind of summarizing.

## A practical exercise

Collect the last 15–20 customer messages or comments you've received (complaints, questions, compliments — anything). Paste them into your AI assistant and ask:

> "Here is a list of customer messages for my business. Summarize the main themes — what are customers asking for most, what are they complaining about, and what are they praising? Keep it to 5 bullet points."

You'll often spot a pattern in minutes that would have taken hours to notice on your own — a product people keep asking for, a delivery complaint that keeps coming up, a feature customers love that you should be marketing more.

## Turning insight into action

Once you have the pattern, use it. If three customers this month asked "do you deliver on weekends?" — that's not random, that's a signal. Decide what you'll do about it, and use what you learned in the previous lesson to write the announcement.`,
          },
          {
            title: "Draft a Week of Marketing Content",
            lessonType: "assignment",
            contentBody:
              "Using the formula from this module, write 5 pieces of marketing content for your business (or a business idea you're planning) covering one week. Mix it up: a couple of social posts, a WhatsApp broadcast message, and a product description. Paste your prompts and the results below, along with any edits you made to make them sound like you.",
          },
        ],
      },
      {
        title: "Operations and Growth",
        lessons: [
          {
            title: "Automating the Busywork",
            lessonType: "text",
            contentBody: `## The tasks worth automating first

Not everything needs automating — but a few repetitive tasks are worth fixing immediately because they steal time every single day.

**Answering the same questions repeatedly** — Draft a set of AI-assisted quick-reply templates for your 5 most common customer questions (hours, location, pricing, delivery, availability) and keep them ready to paste into WhatsApp.

**Basic scheduling** — Use your phone calendar paired with simple reminders instead of holding every appointment in your head.

**Invoicing and simple bookkeeping** — Ask your AI assistant to help you create a simple invoice template, or explain how to set up a basic income/expense tracker in a spreadsheet app.

## What "automation" really means at this stage

For most small businesses, automation isn't complicated software — it's removing the need to retype the same thing or remember every detail manually. Templates, checklists, and AI-assisted first drafts are 90% of what most businesses actually need.

## This week's habit

Pick your single most repeated task this week — the thing you do or type almost every day — and build one template or shortcut for it before moving on.`,
          },
          {
            title: "Using Data to Make Better Business Decisions",
            lessonType: "text",
            contentBody: `## You have more data than you think

Sales records, expense notes, customer messages — even a simple notebook of daily sales is data. The goal isn't complicated analytics, it's asking better questions of what you already track.

## Simple questions worth asking monthly

1. Which product or service made the most money this month?
2. Which days or times are actually busiest?
3. What's one expense that's grown without a clear reason?

## Using AI as a thinking partner

You can describe your numbers in plain language and ask AI to help you make sense of them:

> "My shop made ZMW 12,000 in sales this month, up from ZMW 9,000 last month. My biggest expense category was stock at ZMW 5,000. Based on this, what questions should I be asking about my business?"

You won't get magic answers — but you will get useful questions that sharpen your own thinking, faster than staring at the numbers alone.

## The habit that compounds

Set a recurring 15-minute slot at the end of each month to look at your numbers and ask one question like the ones above. Small, regular reflection beats an annual deep dive you never get around to.`,
          },
          {
            title: "Final Assessment",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's the best first step for automating repetitive business tasks?",
                questionType: "multiple_choice",
                options: [
                  "Buy expensive software",
                  "Identify your most repeated task and build one template for it",
                  "Hire a full-time assistant",
                  "Stop doing the task altogether",
                ],
                correctAnswer: "Identify your most repeated task and build one template for it",
              },
              {
                questionText: "Reviewing your business numbers regularly, even informally, helps you make better decisions.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Freelancing & Remote Work: Building an Income Online",
    slug: "freelancing-and-remote-work",
    category: "income_generation",
    level: "beginner",
    description:
      "A practical, honest guide to landing your first paying freelance client — for students, recent graduates, and anyone who wants to turn a skill they already have into real income, working remotely from anywhere in Africa.",
    shortPitch: "Turn a skill you already have into real income — without needing a job offer.",
    learningOutcomes: [
      "Identify a skill you can realistically sell online today",
      "Build a portfolio that gets you hired without prior experience",
      "Price your work and land your first client",
      "Get paid reliably as a freelancer based in Africa",
    ],
    requirements: "A smartphone or computer with internet access. No prior freelancing experience needed.",
    thumbnailUrl: "/thumbnails/freelancing-remote-work.svg",
    priceZmw: 129,
    totalDurationMinutes: 110,
    modules: [
      {
        title: "Understanding the Freelance & Remote Economy",
        lessons: [
          {
            title: "Real Ways People Are Earning Online From Africa",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## This is already happening — you're just deciding to join

Across Zambia, Zimbabwe, Namibia, and the rest of the continent, people are earning real income doing work that lives entirely online: graphic design, writing, virtual assistance, social media management, data entry, customer support, and increasingly, AI-assisted services. None of this requires a work visa, a fancy laptop, or years of experience — it requires a sellable skill and knowing how to find and keep clients.

## What "freelancing" actually means day to day

You're not necessarily quitting a job or starting a registered company. Most people start freelancing alongside school, a job, or other income — a few hours a week, one client at a time, building slowly. The goal of this course is your first client, not your entire career plan.

## Where the real opportunities are right now

**Local businesses** who need social media help, a logo, or a website but can't afford a full agency.

**International clients** on freelance platforms who pay in USD for design, writing, admin, or AI-assisted work.

**Your own network** — often the fastest first client is someone who already knows and trusts you.

## Setting honest expectations

Your first client rarely pays a lot. The realistic goal for month one is proof: one paying client, one finished piece of work, one testimonial. That proof is what makes client two and three easier to find.`,
          },
          {
            title: "Choosing a Skill Worth Selling",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## Start with what you can already do

You don't need to learn something entirely new to start freelancing. Look first at what you already do well.

Do you write clearly? → Content writing, copywriting, proofreading.

Are you good with design tools like Canva? → Social media graphics, flyers, basic branding.

Are you organized and detail-oriented? → Virtual assistance, data entry, scheduling.

Do you understand social media? → Social media management for small businesses.

Are you comfortable with AI tools? → AI-assisted content, research, and admin services.

## The "good enough to start" test

You don't need to be the best in the world — you need to be good enough to deliver real value to someone who doesn't have the time or skill to do it themselves. A small business owner who can't design their own flyer doesn't need a world-class designer; they need someone reliable who can do it better and faster than they can.

## Narrowing down

Pick one skill from the list above (or your own) to focus on for this course. You can always add more later, but a focused first offer is much easier to sell than "I can do anything."`,
          },
          {
            title: "Module Check",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's a realistic goal for your first month of freelancing?",
                questionType: "multiple_choice",
                options: [
                  "Replace your full income immediately",
                  "Land one paying client and one testimonial",
                  "Master five different skills at once",
                  "Only work with international clients",
                ],
                correctAnswer: "Land one paying client and one testimonial",
              },
              {
                questionText: "You need to be the best in the world at a skill to start freelancing with it.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "False",
              },
            ],
          },
        ],
      },
      {
        title: "Building Your Freelance Foundation",
        lessons: [
          {
            title: "Creating a Portfolio That Gets You Hired",
            lessonType: "text",
            contentBody: `## Why a portfolio matters more than a CV here

Freelance clients don't hire based on where you studied — they hire based on proof you can do the specific thing they need. A portfolio is that proof.

## Building a portfolio with zero clients yet

This is the part that stops most people before they start — "I have no clients, so I have nothing to show." Here's how to solve it.

**Create sample work.** Pick 2–3 realistic examples of the work you'd do for a client, even without being asked. A social media graphic for a fictional (but realistic) local business. A sample blog post. A mock client email response.

**Use real problems you can see.** Look at a real small business's current social media or website and create an improved version as a sample — never present it as work you did for them, but as "here's an example of what I'd create."

## What makes a portfolio piece strong

Each piece should show: what the "client" needed, what you created, and why the choices you made would help them. Even 3 strong, explained examples beat 10 random ones with no context.

## Where to keep it

You don't need a fancy website to start. A simple, organized set of images and links — even in a WhatsApp catalog, a Google Drive folder, or a free portfolio site — is enough for your first clients.`,
          },
          {
            title: "Pricing Your Work and Getting Your First Client",
            lessonType: "text",
            contentBody: `## Pricing when you have no track record yet

Price lower than your long-term goal for your first few projects — not free, but accessible enough that saying yes to you is an easy decision for a first-time client. Once you have testimonials and results, your price goes up.

A simple starting approach: research what similar freelancers charge, then price at the lower end of that range for your first 2–3 projects specifically in exchange for a testimonial and permission to use the work in your portfolio.

## Where to find your first client

**Your existing network** — Message people you know who run a business or know someone who does. A direct, specific offer beats a vague social media post.

**Local businesses directly** — Walk in, message, or email small businesses that clearly need what you offer (an outdated Facebook page, no proper flyers, slow customer replies).

**Freelance platforms** — International platforms where clients post work and you apply, useful for USD-paying clients once you have a portfolio built.

## A direct outreach message that works

> "Hi [Name], I noticed [specific, real observation about their business]. I help small businesses with [your skill] — I'd love to create [a specific small example] for you, free, just to show you what I can do. If you like it, we can talk about ongoing work."

Specific and low-risk beats generic every time.`,
          },
          {
            title: "Draft Your Freelance Profile",
            lessonType: "assignment",
            contentBody:
              "Write your freelance profile/pitch, including:\n\n1. The one skill you're focusing on selling.\n2. Three portfolio pieces you'll create or already have (even sample work counts).\n3. Your starting price for a first-time client.\n4. One specific outreach message you could send this week, to someone real.\n\nPaste your draft below.",
          },
        ],
      },
      {
        title: "Getting Paid and Growing",
        lessons: [
          {
            title: "Getting Paid as a Freelancer in Africa",
            lessonType: "text",
            contentBody: `## Local clients

For local clients across Zambia, Zimbabwe, and Namibia, mobile money is usually the fastest, simplest way to get paid — MTN Mobile Money, Airtel Money, and similar services are widely trusted and instant. Always agree on price and payment timing (upfront, on delivery, or split) in writing — even a WhatsApp message — before starting work.

## International clients

For clients paying in USD or other foreign currency, common options include international freelance platforms (which handle payment and currency conversion for you), or direct bank transfer for larger, ongoing clients. Always understand any fees involved before agreeing on a price, so you know what you'll actually receive.

## Protecting yourself

1. Get at least partial payment upfront for new clients, especially larger projects.
2. Put the scope of work in writing, even briefly — what's included, what isn't, and the deadline.
3. Don't deliver final files until payment is received, for new client relationships.

## A simple payment habit

Keep a basic record of every project: client name, agreed price, payment method, and date paid. This becomes useful for tracking your income, following up on late payments, and eventually — as your income grows — for any tax or business registration requirements.`,
          },
          {
            title: "Turning One Client Into a Sustainable Income",
            lessonType: "text",
            contentBody: `## The client you already have is your best lead

It's far easier to get more work from a happy client, or a referral from them, than to find a brand new client from scratch. After finishing a project well:

> "I'm really glad you're happy with this! If you know anyone else who could use similar help, I'd really appreciate the introduction."

This single habit, done consistently, is how most freelancers actually grow — not through constant cold outreach.

## Raising your price over time

As your portfolio and testimonials grow, your price should too. A simple rule: once you're consistently busy and turning down work at your current price, that's your signal to raise it for new clients.

## Building toward stability

Sustainable freelance income usually comes from a small number of repeat or ongoing clients, not a constant hunt for new one-off gigs. As you grow, prioritize turning good clients into ongoing relationships — a monthly retainer for social media management, for example, is far more stable than one-off projects.

## Where this goes next

Freelancing can stay a side income, grow into your main income, or eventually become the foundation of a small agency or business as you take on more work than you can handle alone. Wherever you're headed, the skills in this course — a focused offer, real proof of work, honest pricing, and reliable delivery — are the foundation for all of it.`,
          },
          {
            title: "Final Assessment",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What usually leads to the most sustainable freelance growth?",
                questionType: "multiple_choice",
                options: [
                  "Constantly finding brand new clients",
                  "Turning good clients into repeat or ongoing work",
                  "Lowering your price over time",
                  "Avoiding written agreements to move faster",
                ],
                correctAnswer: "Turning good clients into repeat or ongoing work",
              },
              {
                questionText: "It's a good idea to get at least partial payment upfront from new clients.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
    ],
  },
];

async function main() {
  const instructor = await ensureTeamInstructor();

  for (const courseInput of COURSES) {
    const existing = await prisma.course.findUnique({ where: { slug: courseInput.slug } });
    if (existing) {
      console.log(`Skipping "${courseInput.title}" — already exists (slug: ${courseInput.slug}).`);
      continue;
    }

    const course = await prisma.course.create({
      data: {
        instructorId: instructor.id,
        title: courseInput.title,
        slug: courseInput.slug,
        category: courseInput.category,
        level: courseInput.level,
        description: courseInput.description,
        shortPitch: courseInput.shortPitch,
        learningOutcomes: JSON.stringify(courseInput.learningOutcomes),
        requirements: courseInput.requirements,
        thumbnailUrl: courseInput.thumbnailUrl,
        priceZmw: courseInput.priceZmw,
        isFree: false,
        status: "published",
        dataSaverAvailable: true,
        totalDurationMinutes: courseInput.totalDurationMinutes,
        isFeatured: true,
      },
    });

    for (let mi = 0; mi < courseInput.modules.length; mi++) {
      const moduleInput = courseInput.modules[mi];
      const module = await prisma.module.create({
        data: { courseId: course.id, title: moduleInput.title, orderIndex: mi },
      });

      for (let li = 0; li < moduleInput.lessons.length; li++) {
        const lessonInput = moduleInput.lessons[li];
        const lesson = await prisma.lesson.create({
          data: {
            moduleId: module.id,
            title: lessonInput.title,
            lessonType: lessonInput.lessonType,
            contentBody: lessonInput.contentBody,
            isPreviewable: lessonInput.isPreviewable ?? false,
            orderIndex: li,
          },
        });

        if (lessonInput.quiz) {
          for (let qi = 0; qi < lessonInput.quiz.length; qi++) {
            const q = lessonInput.quiz[qi];
            await prisma.quizQuestion.create({
              data: {
                lessonId: lesson.id,
                questionText: q.questionText,
                questionType: q.questionType,
                options: JSON.stringify(q.options),
                correctAnswer: q.correctAnswer,
                orderIndex: qi,
              },
            });
          }
        }
      }
    }

    console.log(`Published "${courseInput.title}" (${courseInput.priceZmw === 0 ? "free" : `ZMW ${courseInput.priceZmw}`})`);
  }

  console.log("\nDone. These courses are now live in the catalog.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
