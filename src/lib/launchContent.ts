/**
 * Real launch content for Ntangiversity's first three courses.
 *
 * Unlike seed.ts (fictional demo data, local dev only, NEVER run against
 * production), this is real, production-safe content — idempotent (safe to
 * run more than once) and additive (never touches existing users, courses,
 * or enrollments). Triggered from /admin/settings by an admin, so it runs
 * on the server that already has production database access — no terminal
 * or local setup needed.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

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

export const LAUNCH_COURSES: CourseInput[] = [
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
    totalDurationMinutes: 255,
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
      {
        title: "Using AI Across Common Office Tasks",
        lessons: [
          {
            title: "AI for Meetings: Notes, Summaries, and Follow-Ups",
            lessonType: "text",
            contentBody: `## The meeting problem AI quietly fixes

Most workplaces run on meetings, and most meetings produce the same three problems: nobody wrote clean notes, nobody's sure what was actually decided, and follow-up emails take forever to write. AI tools now handle all three, if you use them deliberately.

## A simple workflow that works today

1. During or right after a meeting, jot down rough, messy notes — bullet points are fine, full sentences aren't needed.
2. Paste them into your AI assistant with a prompt like: "Turn these rough meeting notes into a clean summary with three sections: Decisions Made, Action Items (with who's responsible), and Open Questions."
3. Review the output against your own memory of the meeting — AI can miss context it wasn't in the room for, so treat it as a first draft, not a transcript.

## Writing the follow-up in seconds

Once you have a clean summary, ask your AI assistant to turn it into a short follow-up email: "Turn this into a brief, friendly follow-up email to the team, listing the action items clearly." What used to take 15 minutes of careful writing now takes two minutes of editing.

## Where this becomes a real skill

Being the person whose meeting notes are always clear, organized, and sent out the same day is a small thing that builds a real reputation for reliability — and it now takes a fraction of the effort it used to.`,
          },
          {
            title: "AI for Data and Spreadsheets: Getting Started",
            lessonType: "text",
            contentBody: `## You don't need to be "good at Excel" anymore

For years, being useful with spreadsheets meant memorizing formulas. AI has changed that — you can now describe what you want in plain language and get a formula, explanation, or approach back.

## Things you can now just ask for

**"I have a column of dates and a column of sale amounts. What formula would show me total sales per month?"** — you'll get a working formula and a plain-language explanation of how it works.

**"This spreadsheet has duplicate customer entries — how do I find and remove them?"** — AI can walk you through the exact steps for your specific tool.

**"Explain what a pivot table is and when I'd use one, in simple terms."** — genuinely useful for building real understanding, not just copying steps blindly.

## A caution worth repeating

AI can describe the *right* formula convincingly while getting a small detail wrong — always test it on a small, real example before trusting it on an entire spreadsheet, especially one that affects real numbers like payroll or invoicing.

## Building the habit

Next time a spreadsheet task feels intimidating, describe the problem to your AI assistant in plain English before assuming you need someone else to do it for you. Most of the time, you don't.`,
          },
          {
            title: "Working with Images and Presentations Using AI",
            lessonType: "text",
            contentBody: `## Looking professional without a design background

Presentations and visual materials used to require either design skill or paying someone who had it. AI-assisted tools have closed most of that gap.

## What's realistic to do yourself now

**Presentation drafts.** Describe your topic and key points, and AI tools (including AI features built into presentation software) can generate a structured first draft — slide titles, key points, even suggested layouts — that you then refine.

**Basic image generation.** Simple illustrative images, icons, or background graphics for internal presentations can now be generated from a text description, useful when you don't have (or need) a real photo.

**Cleaning up and resizing.** Tools like Canva's AI features can resize a design for different platforms, remove a background, or suggest a cleaner layout automatically.

## Where judgment still matters most

AI-generated visuals and slides are a starting point, not a finished product — always check that generated content is appropriate, accurate, and actually fits your audience before presenting it. A confident first draft still needs a human's final look.

## A quick exercise

Pick one upcoming presentation or document you need to create, and draft its structure using an AI assistant before you open the design tool. Notice how much of the "blank page" problem disappears.`,
          },
          {
            title: "Module Check: AI in Daily Office Work",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's the safest way to use an AI-suggested spreadsheet formula?",
                questionType: "multiple_choice",
                options: [
                  "Apply it directly to your full, real dataset",
                  "Test it on a small example first, then apply it",
                  "Never use AI for spreadsheets",
                  "Only use it for payroll data",
                ],
                correctAnswer: "Test it on a small example first, then apply it",
              },
              {
                questionText: "AI-generated meeting notes should be reviewed against your own memory of the meeting before sending.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "AI Ethics, Privacy, and Using It Responsibly at Work",
        lessons: [
          {
            title: "What Not to Put Into an AI Tool",
            lessonType: "text",
            contentBody: `## The mistake that gets people in real trouble

The single biggest risk with AI tools at work isn't a wrong answer — it's pasting something confidential into a public AI tool without thinking about where that information goes. Many free AI tools may use what you type to improve their systems, and once you've pasted something in, you generally can't take it back.

## What to never paste into a public AI tool

1. Customer personal information — names, phone numbers, ID numbers, addresses
2. Passwords, login details, or API keys
3. Confidential company documents, contracts, or financial figures not meant to be public
4. Anything your employer has explicitly told you is confidential

## A simple rule that keeps you safe

Before pasting anything into an AI tool, ask yourself: "Would I be comfortable if this text became public?" If the honest answer is no, don't paste it — describe the situation in general terms instead, without the specific sensitive details.

## What to do instead

You can usually still get useful help by removing the sensitive specifics: instead of pasting a real customer complaint with their name and phone number, describe it generically — "A customer is upset about a late delivery — help me draft a professional response." You get the same help, without the risk.`,
          },
          {
            title: "Bias, Fairness, and Why AI Isn't Neutral",
            lessonType: "text",
            contentBody: `## AI reflects the data it learned from

AI tools aren't neutral — they're trained on huge amounts of existing text and information, which means they can reflect the same biases and blind spots present in that data. This matters more in some tasks than others.

## Where this shows up in real work

**Hiring and evaluation.** If you ever use AI to help screen CVs or write performance feedback, be alert to language that unfairly favors one group over another — always apply your own judgment, not just the AI's output.

**Local and cultural context.** AI tools trained mostly on data from elsewhere in the world can miss or misrepresent African, and specifically Zambian, context — always sense-check anything locally specific.

**Assumptions in generated content.** Watch for AI-generated examples that default to unfamiliar names, currencies, or scenarios — you're allowed, and encouraged, to correct these to fit your real audience.

## Your role as the human in the loop

You are always the final check. AI can draft, suggest, and summarize — but responsibility for what goes out under your name, or your company's name, is still entirely yours. Treat every AI output as a draft from a fast but sometimes-wrong assistant, not a finished, trustworthy answer.`,
          },
          {
            title: "Your Company's AI Policy (and What to Do Without One)",
            lessonType: "text",
            contentBody: `## Many workplaces don't have a policy yet — that's normal

AI adoption has moved faster than most companies' internal policies. If your workplace doesn't have clear rules yet about what AI tools you can use and how, you're not alone — and it doesn't mean you should avoid AI, it means you should use good judgment until formal guidance exists.

## Sensible defaults if there's no policy yet

1. Never share confidential company or customer information with a public AI tool (see the earlier lesson on this).
2. Always disclose, if asked, that you used AI assistance on a piece of work — this builds trust rather than risking it.
3. Treat AI output as a draft that you're responsible for, not a finished deliverable.
4. If in doubt about a specific use case, ask your manager rather than assuming.

## A conversation worth starting

If your workplace genuinely has no guidance, you can be the person who raises it constructively: "I've been finding AI tools useful for [specific task] — should we set some guidelines on what's okay to use them for?" This positions you as thoughtful and forward-thinking, not as someone doing something risky.

## The bigger picture

Being seen as someone who uses AI capably *and* responsibly is a stronger position than being seen as either reckless with it or afraid of it. This course has given you both halves of that skill.`,
          },
          {
            title: "Final Capstone: Your 30-Day AI Skill-Building Plan",
            lessonType: "assignment",
            contentBody:
              "Write a simple 30-day plan for building your AI skills further after this course, including:\n\n1. Three specific real tasks at work or in your job search where you'll apply what you learned in the next 30 days.\n2. One AI tool from this course you'll get more comfortable with, and how you'll practice it.\n3. One habit from this course (the Role/Task/Context/Format framework, fact-checking, or protecting confidential information) you'll commit to using every time.\n4. How you'll describe your AI skills in your next interview or performance review — write the actual sentence you'd say.\n\nPaste your plan below.",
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
    totalDurationMinutes: 215,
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
      {
        title: "Getting Paid and Managing Money with Digital Tools",
        lessons: [
          {
            title: "Digital Payments and Mobile Money for Your Business",
            lessonType: "text",
            contentBody: `## Cash is no longer the default

Across Zambia and the region, mobile money has become many customers' preferred way to pay — and businesses that make it easy to pay digitally tend to close sales that businesses which only accept cash lose.

## Setting up to accept digital payments

Most mobile money providers offer a business or merchant option that lets you receive payments directly, keep a digital record of transactions, and avoid the risks of handling large amounts of cash. If you're not registered as a merchant yet, this is worth doing before you need it, not after a customer asks and you're not ready.

## Making it easy for customers

Display your payment details clearly wherever you sell — on your WhatsApp Business profile, at your physical stall or shop, and in any invoice you send. The fewer steps between "I want to buy" and "I've paid," the fewer customers you lose to hesitation.

## A simple habit that prevents disputes

Always send a quick payment confirmation message once you've received money — "Received ZMW 250, thank you! Your order will be ready by [time/date]." This small habit builds trust and avoids the awkward "did you get my payment?" back-and-forth.`,
          },
          {
            title: "Simple Digital Bookkeeping That Actually Gets Used",
            lessonType: "text",
            contentBody: `## Why most bookkeeping systems fail

The best bookkeeping system isn't the most sophisticated one — it's the one you'll actually keep updating. Many small business owners abandon complicated accounting software within weeks because it takes too long to use daily.

## A system simple enough to stick with

A basic spreadsheet with four columns — date, description, money in, money out — captured on your phone right after each transaction, beats a "proper" system you update once a month from memory. Ask your AI assistant to help you set this up: "Help me create a simple income and expense tracker template for a small business, with columns for date, description, money in, and money out."

## Building the daily habit

Record each transaction the moment it happens, not at the end of the day from memory — memory is unreliable, especially on a busy day. If pen and paper is more realistic for your situation right now, that's fine too; you can always transfer it to digital weekly.

## What this unlocks later

A few months of consistent records lets you answer real questions — is this month better than last month, which expenses are actually necessary, is the business genuinely profitable — and becomes essential if you ever need to register formally, apply for a loan, or bring in a business partner.`,
          },
          {
            title: "Pricing Confidently Using AI as a Sounding Board",
            lessonType: "text",
            contentBody: `## Underpricing is one of the most common small business mistakes

Many small business owners price based on what feels comfortable to charge rather than what the work is actually worth — and end up working hard for very little profit. AI can't tell you the "right" price, but it can help you think through it properly.

## A useful pricing conversation

Describe your situation and ask your AI assistant to help you think it through:

> "I run a small catering business in Lusaka. My ingredients and time for a 20-person order cost about ZMW 800. I currently charge ZMW 1,000. Help me think through whether this pricing makes sense, and what factors I might be missing."

You'll often get useful prompts back — did you account for your own time, transport, wear on equipment, or the risk of a customer cancelling — questions worth answering honestly.

## The confidence problem, not just the math problem

Often the real issue isn't the math, it's the fear of losing a customer by charging what the work is worth. Practice saying your price out loud, calmly, without over-explaining or apologizing for it — customers read hesitation and it invites negotiation you didn't want.

## Revisiting your prices regularly

Set a reminder to review your pricing every few months as costs change — many small businesses lose money slowly simply by never adjusting prices as their own costs rise.`,
          },
          {
            title: "Module Check: Money and Digital Tools",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What makes a bookkeeping system most likely to actually be used?",
                questionType: "multiple_choice",
                options: [
                  "The most advanced software available",
                  "Simplicity — something quick enough to update immediately after each transaction",
                  "Only updating it once a year",
                  "Keeping everything in your memory",
                ],
                correctAnswer: "Simplicity — something quick enough to update immediately after each transaction",
              },
              {
                questionText: "Reviewing and adjusting your prices periodically as costs change is good practice.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "Growing Beyond Yourself: Hiring, Systems, and Scaling",
        lessons: [
          {
            title: "Building Simple Systems Before You Hire",
            lessonType: "text",
            contentBody: `## Why hiring too early (without systems) backfires

Bringing on your first employee or assistant before you have any written process usually means you end up training them entirely from scratch, verbally, over and over — and anything you forget to mention becomes a mistake they make.

## Writing your first simple process

Pick one task you do repeatedly and would eventually hand off — opening the shop, handling a common customer request, packing an order. Ask your AI assistant to help: "Help me turn this rough description of how I do [task] into a clear, numbered step-by-step process someone else could follow." Then walk through it yourself once to check nothing's missing.

## Start with your highest-repeat task

You don't need to document your entire business at once — start with whichever task happens most often, since that's where a written process saves the most time and prevents the most repeated mistakes.

## The payoff

A business that only runs because you personally remember everything is fragile — one that runs on a few clear, written processes can grow, survive you being unavailable for a few days, and be handed to someone else with far less stress.`,
          },
          {
            title: "Using AI to Onboard and Train Your First Employee",
            lessonType: "text",
            contentBody: `## Turning your knowledge into training material

Once you have a written process (from the previous lesson), AI can help you turn it into proper onboarding material without hours of extra writing.

> "Turn this step-by-step process into a simple one-page training guide for a new employee, including a short introduction explaining why each step matters."

You can also generate a short quiz to check understanding: "Write 3 simple questions to check whether a new employee understood this training guide."

## Don't skip the human part

AI-assisted training material saves you writing time, but it doesn't replace actually watching your new hire do the task once and giving real feedback. Use the written guide to save the repetitive verbal explanation, and spend your saved time on the parts that need a real person — feedback, encouragement, context about your specific customers.

## Building toward a real team

Each process and training guide you write becomes reusable for every future hire, not just this one — the effort compounds instead of resetting to zero every time you bring someone new on board.`,
          },
          {
            title: "Knowing When (and When Not) to Scale",
            lessonType: "text",
            contentBody: `## The pressure to "grow" isn't always right for now

Not every business should hire, expand, or take on more customers immediately — sometimes the right move is strengthening what you have before adding more weight to it.

## Signals it might be time to grow

1. You're consistently turning away work or customers because you're at capacity.
2. Your systems (from earlier in this module) are solid enough that a new person could actually follow them.
3. You have a financial cushion — from consistent bookkeeping, per the earlier lesson — to survive a slower month while a new hire gets up to speed.

## Signals it's not time yet

1. You're still figuring out your own process for the core task.
2. Cash flow is inconsistent month to month.
3. You'd be hiring out of panic to keep up, not out of a clear plan.

## A grounded way to decide

Rather than guessing, use your own numbers: if handling the extra work yourself for one more month costs you less than a new hire would, wait. If turning away business is now costing you more than a hire would, that's your answer.`,
          },
          {
            title: "Final Capstone: Your 90-Day Business Digital Upgrade Plan",
            lessonType: "assignment",
            contentBody:
              "Write a simple 90-day plan for applying what you learned in this course to your business (or a business idea you're planning), including:\n\n1. One AI-assisted marketing habit you'll start using weekly (from Module 2).\n2. One digital payment or bookkeeping change you'll make this month (from this module).\n3. One task you'll turn into a written, repeatable process, even if you're not hiring yet.\n4. What \"ready to grow\" would actually look like for your business, based on the signals from this lesson.\n\nPaste your plan below.",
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
    totalDurationMinutes: 215,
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
      {
        title: "Working With International Clients With Confidence",
        lessons: [
          {
            title: "Understanding Time Zones, Communication, and Professionalism",
            lessonType: "text",
            contentBody: `## Working across time zones without losing your mind

Once you start working with international clients, time zones stop being trivia and start being a real part of doing business. A client in the US, UK, or Europe won't be online at the same hours you are — and that's completely manageable once you set expectations early.

## Setting expectations from the start

State your working hours and typical response time clearly when you start a client relationship: "I'm based in Zambia (CAT, UTC+2) and typically reply within 12–24 hours on weekdays." This one sentence prevents most time-zone frustration before it starts.

## Communication that reads as professional anywhere

International clients often judge professionalism heavily by written communication, since it may be the only contact you ever have. A few habits go a long way: reply within your stated window even if just to acknowledge you've seen the message, proofread messages before sending (an AI assistant is useful here too), and confirm details in writing rather than relying on a verbal understanding.

## Building trust without meeting in person

Trust with a remote client is built through consistency — delivering what you said, when you said you would, update by update — more than through any single impressive piece of work. Being reliably on time and clearly communicative is often what turns a one-off client into a repeat one.`,
          },
          {
            title: "Contracts, Scope Creep, and Protecting Your Time",
            lessonType: "text",
            contentBody: `## Why "just a quick favor" adds up

Scope creep — small extra requests added onto a project without adjusting the price or timeline — is one of the most common ways freelancers end up overworked and underpaid. It rarely looks dramatic; it's usually just "oh, and could you also..." repeated several times.

## Writing a simple scope agreement

Before starting any paid project, even a short written message covering the following protects both you and your client: what exactly is included, how many rounds of revisions are included, the price, and the deadline. Ask your AI assistant to help: "Help me write a short, friendly scope-of-work message for a client, covering what's included, revisions, price, and deadline, for [describe the project]."

## Handling extra requests gracefully

When a client asks for something beyond what was agreed, you don't need to refuse — just name it clearly and calmly: "Happy to add that — since it's outside what we originally scoped, it'll add [price/time] to the project. Want me to go ahead?" Most reasonable clients respect this; it also signals you run your freelance work like a real business.

## The habit that protects your time long-term

Get comfortable saying what's included and what isn't, every single time, even with clients you like and trust — this is what keeps freelancing sustainable rather than becoming an endless, underpriced favor.`,
          },
          {
            title: "Handling Difficult Clients and Feedback Gracefully",
            lessonType: "text",
            contentBody: `## Not every client interaction will be smooth

At some point, you'll deal with a client who's slow to pay, unclear about what they want, or overly critical of your work. This is normal, not a sign you're doing something wrong — how you handle it is what separates freelancers who last from those who burn out.

## Responding to harsh or vague feedback

Take a breath before replying to feedback that stings — resist responding defensively in the moment. Ask clarifying questions rather than assuming the worst: "Thanks for the feedback — could you point to a specific example so I can make sure I address exactly what you mean?" This usually turns a vague complaint into something you can actually fix.

## When a client is genuinely difficult

If a client is consistently disrespectful, changes the agreement after the fact, or delays payment repeatedly, you're allowed to finish the current agreement professionally and choose not to work with them again. Not every client relationship needs to be saved — protecting your time and wellbeing is part of running a sustainable freelance business.

## Turning conflict into a stronger reputation

Handling a difficult situation calmly and professionally, even when it doesn't work out, often leaves the client with a better impression of you than if nothing had ever gone wrong — professionalism under pressure is memorable.`,
          },
          {
            title: "Module Check: Working Internationally",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's the best way to prevent scope creep on a project?",
                questionType: "multiple_choice",
                options: [
                  "Avoid discussing scope at all to keep things flexible",
                  "Agree on what's included, revisions, price, and deadline in writing upfront",
                  "Only accept clients you already know well",
                  "Always say yes to extra requests for free",
                ],
                correctAnswer: "Agree on what's included, revisions, price, and deadline in writing upfront",
              },
              {
                questionText: "Stating your working hours and expected response time upfront helps prevent time-zone frustration.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "Building Toward a Full-Time Freelance Career",
        lessons: [
          {
            title: "Diversifying: Multiple Income Streams as a Freelancer",
            lessonType: "text",
            contentBody: `## Why relying on one client is risky

A single client, no matter how good, can pause work, cut budgets, or disappear with little warning — and if they're your only income, that's a real problem. Sustainable freelancers usually build toward a small mix of income sources rather than one big client.

## Realistic ways to diversify

**A few smaller ongoing clients** rather than one large one — losing one out of four hurts far less than losing your only client.

**A mix of project types** — some one-off projects for variety and higher rates, some retainer work for predictable monthly income.

**Passive or semi-passive add-ons over time** — templates, guides, or digital products related to your skill, built once and sold repeatedly, once you have enough experience to know what's genuinely useful.

## Don't diversify too early

In your first few months, focus on delivering excellent work for your first client or two — diversifying too early, before you have any track record, usually spreads your limited time too thin to do anything well. Build one solid relationship first, then expand deliberately.`,
          },
          {
            title: "Taxes, Registration, and Formalizing Your Freelance Income",
            lessonType: "text",
            contentBody: `## When freelance income becomes something to formalize

Occasional freelance income on the side is different from freelancing as a real, ongoing income source — once it becomes the latter, it's worth understanding your obligations rather than hoping nobody asks.

## What's worth knowing early

In Zambia, individuals earning income — including freelance and consulting income — may need a Taxpayer Identification Number (TPIN) from ZRA, and depending on your income level, may have tax obligations. Requirements and thresholds change, so always confirm current rules directly with ZRA or a qualified accountant rather than relying on outdated information — including from this course.

## Keeping yourself ready either way

Whether or not you're required to register right now, the payment-tracking habit from earlier in this course — client, amount, date, method — puts you in a strong position the moment you do need to formalize things, instead of trying to reconstruct a year of income from memory.

## Not something to fear

Formalizing your income isn't a punishment — it's often a sign your freelancing has become real, sustainable income, and it can open doors to things like business bank accounts, loans, or larger corporate clients who require it before hiring you.`,
          },
          {
            title: "Avoiding Burnout While Building Your Income",
            lessonType: "text",
            contentBody: `## The freelancer trap: never turning off

Without a boss setting your hours, it's easy to slide into working constantly — always available, always saying yes, always afraid that turning down a project means it won't come again. This is exactly what leads freelancers to quit, not lack of clients.

## Protecting your capacity

Decide, honestly, how many hours a week you can sustainably do good work — and treat that as a real limit, not a suggestion. Turning down or delaying a project when you're already at capacity protects the quality of the work you do take on, which protects your reputation.

## Saying no without losing the client

You don't have to say a flat "no" — you can say "I'm fully booked until [date], but I'd love to help after that" or "I can't take this on, but here's someone I trust who might." Both preserve the relationship for later.

## The long game

The freelancers who build a real, lasting income are rarely the ones who said yes to everything early on — they're the ones who protected their quality and their energy long enough to keep going for years, not just months.`,
          },
          {
            title: "Final Capstone: Your 6-Month Freelance Growth Plan",
            lessonType: "assignment",
            contentBody:
              "Write a simple 6-month plan for growing your freelance income, including:\n\n1. Your current client situation, and one step you'll take toward diversifying (from this module).\n2. One habit you'll use to prevent scope creep on your next project.\n3. Whether formalizing your income (TPIN/registration) applies to you yet, and what you'll do about it either way.\n4. Your personal weekly capacity limit, and one boundary you'll set to protect it.\n\nPaste your plan below.",
          },
        ],
      },
    ],
  },
  {
    title: "Register Your Business in Zambia: PACRA & ZRA Basics",
    slug: "register-your-business-in-zambia",
    category: "entrepreneurship",
    level: "beginner",
    description:
      "A clear, step-by-step guide to formally registering a small business in Zambia — what PACRA registration actually involves, what ZRA requires of you, and how to stay compliant without a lawyer or accountant on speed dial.",
    shortPitch: "Register your business the right way — explained in plain language, step by step.",
    learningOutcomes: [
      "Know whether and when your business actually needs to be registered",
      "Understand the difference between a business name and a registered company",
      "Complete PACRA registration with confidence",
      "Get your TPIN and understand which taxes apply to a small business",
    ],
    requirements: "You're running or planning to start a small business in Zambia. No legal or accounting background needed.",
    thumbnailUrl: "/thumbnails/register-business.svg",
    priceZmw: 99,
    totalDurationMinutes: 100,
    modules: [
      {
        title: "Why and When to Formalize Your Business",
        lessons: [
          {
            title: "Do You Actually Need to Register? (And When)",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## The question most people ask too late

Many small businesses in Zambia operate informally for months or years before anyone asks whether they should be registered — often only when a bigger opportunity requires it: a corporate client, a loan application, a supplier who needs an invoice with a business name on it.

## Signs it's time to register

**A client or supplier is asking for it.** Larger businesses, government contracts, and many corporate clients require you to be registered before they'll pay you or sign an agreement.

**You're growing beyond casual, occasional income.** If your business has become a real, ongoing source of income rather than occasional side money, formalizing protects you and opens doors.

**You want to open a business bank account or apply for a loan or grant.** Most banks and lending programs require proof of registration.

**You want legal protection.** A registered company creates some separation between your personal assets and the business — worth understanding even if it's not your main reason yet.

## It's okay not to be registered yet

If you're testing an idea, working with a handful of people who know you personally, and not yet dealing with formal clients or contracts, there's no urgency to register immediately. This course is here for when you're ready, so you can move confidently instead of guessing.`,
          },
          {
            title: "The Real Benefits of Being Registered",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## Beyond "it's the rules" — what registration actually gets you

Registration isn't just a formality — it changes what your business can actually do.

**Access to bigger clients.** Corporate and government clients frequently require a registered business with a TPIN before they'll work with you at all — registration opens doors that stay closed to informal businesses.

**Business banking.** A dedicated business account (rather than mixing business and personal money in one account) makes bookkeeping dramatically easier and looks more credible to clients and lenders.

**Credibility with customers.** A registered business name on an invoice, receipt, or storefront signals seriousness and permanence — customers notice, even if they can't articulate why.

**Protection and clarity.** Depending on how you register (see the next lesson), you may gain legal separation between your personal and business finances, and clearer rules for how the business is owned if you ever bring in a partner.

## What it costs you

Registration involves fees, a TPIN means potential tax obligations, and there's a small amount of ongoing admin. This course won't pretend those costs don't exist — but for most growing businesses, the benefits outweigh them well before the point most owners actually register.

## Module Check next

The next lesson checks your understanding before we move into the actual PACRA registration steps.`,
          },
          {
            title: "Module Check",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "Which of these is a common sign it might be time to register your business?",
                questionType: "multiple_choice",
                options: [
                  "A client or supplier is requiring it",
                  "You've had the idea for less than a week",
                  "You only ever sell to close family",
                  "You have no plans to grow",
                ],
                correctAnswer: "A client or supplier is requiring it",
              },
              {
                questionText: "Registering a business can make it easier to open a business bank account.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "Registering With PACRA",
        lessons: [
          {
            title: "Choosing and Reserving a Business Name",
            lessonType: "text",
            contentBody: `## Your name is your first real registration step

Before anything else, you need a name that's actually available — PACRA (the Patents and Companies Registration Agency) won't register a name that's identical or confusingly similar to one already registered.

## Choosing a name that works

Pick something that's clear about what you do or easy to remember, isn't too close to an existing well-known business, and that you're genuinely happy to put on invoices, signage, and contracts for years to come — changing it later is possible but adds cost and hassle.

## Checking and reserving it

PACRA provides a name search and reservation process (available online through their e-services portal) — search your preferred name, and if it's available, reserve it for a short period while you complete the rest of your registration. Have 2–3 backup names ready in case your first choice is taken.

## A common mistake to avoid

Don't start printing signage, business cards, or packaging with your business name before your name reservation is confirmed — a rejected or already-taken name means reprinting everything.`,
          },
          {
            title: "Business Name vs Company: Which One Do You Need",
            lessonType: "text",
            contentBody: `## Two different things people often confuse

**A registered business name** is the simpler option — it registers you (as an individual or partnership) trading under a specific name. It's faster and cheaper, but doesn't create a separate legal entity — legally, you and the business are the same, which means personal liability for business debts.

**A registered company** (most commonly a private limited company) creates a separate legal entity from you personally. It costs more and involves more ongoing requirements (like annual returns), but offers real separation between your personal assets and the business's obligations, and is often what's required for larger contracts, investment, or bringing on formal business partners.

## A simple way to decide

If you're a solo operator or small team, want the fastest and cheapest path to being "official," and aren't yet dealing with major contracts or investors, a business name registration is often the practical starting point. If you're planning to raise money, bring in partners with real ownership stakes, or work with clients that specifically require a limited company, register a company from the start.

## You can change your mind later

Many businesses start as a registered business name and convert to a registered company once they've grown enough to need it — you don't have to get this perfectly right on day one, but understanding the difference now helps you choose deliberately rather than by accident.`,
          },
          {
            title: "Step-by-Step: Completing PACRA Registration",
            lessonType: "text",
            contentBody: `## The general process

Requirements and exact steps can change, so always confirm the current process on PACRA's official portal before you begin — but the general shape of registering a business name or company looks like this:

1. **Reserve your business name** (covered in the previous lesson).
2. **Gather your documents** — typically includes your National Registration Card (NRC) or passport, and for a company, details of directors/shareholders.
3. **Complete the registration application** — PACRA's online e-services portal allows most of this to be done without visiting an office in person.
4. **Pay the applicable fee** — fees differ for a business name versus a registered company, and are published on PACRA's official channels.
5. **Receive your certificate of registration** — this is your proof of registration, and you'll need it for opening a business bank account, applying for a TPIN, and working with clients who require it.

## Getting help if you're stuck

If the online process is confusing, PACRA offices can assist directly, and many people successfully use a lawyer or business consultant for a fee if they'd rather not navigate it themselves — that's a completely reasonable choice, not a sign you're doing something wrong.

## What comes right after

Once you're registered with PACRA, the next step is ZRA — covered in the next module — since most registered businesses need a TPIN regardless of how small they are.`,
          },
        ],
      },
      {
        title: "Taxes and ZRA Basics",
        lessons: [
          {
            title: "Getting Your TPIN and What It's For",
            lessonType: "text",
            contentBody: `## What a TPIN actually is

A Taxpayer Identification Number (TPIN) from the Zambia Revenue Authority (ZRA) is a unique number that identifies you or your business for tax purposes. It's required for most formal business activity — from issuing proper invoices to opening some business bank accounts to working with clients who require tax compliance.

## Who needs one

Both individuals and registered businesses can have a TPIN. Once you register a business name or company with PACRA, getting a TPIN is generally the next expected step — many banks and corporate clients will ask for it directly.

## How to get one

ZRA offers TPIN registration through its online portal (TaxOnline), which generally requires your PACRA registration details (for a business) or your NRC (for an individual), along with basic contact information. As with PACRA, always check ZRA's official channels for the current process, since procedures are updated periodically.

## Having a TPIN doesn't automatically mean owing more tax

A common fear is that getting a TPIN immediately triggers a large tax bill — that's not automatically true. What taxes actually apply depends on your business type, structure, and income level, which is exactly what the next lesson covers.`,
          },
          {
            title: "Which Taxes Actually Apply to a Small Business",
            lessonType: "text",
            contentBody: `## Every business is different — this is a starting map, not final advice

Zambian tax obligations depend on factors like your business structure, turnover, and industry, and rules do change over time — always confirm your specific obligations with ZRA directly or a qualified accountant. That said, here's a plain-language map of the taxes small business owners most commonly encounter.

**Income tax / turnover tax.** Depending on your business's annual turnover, you may fall under a simplified turnover tax (a flat percentage of revenue, common for many small businesses) or standard income tax on profits.

**Value Added Tax (VAT).** Generally applies once your turnover crosses a certain threshold — many small businesses starting out fall below this threshold and aren't yet required to register for VAT.

**PAYE (Pay As You Earn).** If you have employees, you're generally responsible for deducting and remitting income tax from their salaries.

## The habit that makes all of this manageable

Whatever specifically applies to you, the bookkeeping habit from earlier in this course — recording every transaction as it happens — is what makes any of this manageable. Trying to reconstruct a year of income and expenses from memory at tax time is the single biggest source of small business tax stress, and it's entirely avoidable.

## When to bring in help

Once your business is generating real, consistent revenue, a qualified accountant's fee is usually well worth it — they'll typically save you more in avoided mistakes and missed deductions than they cost.`,
          },
          {
            title: "Staying Compliant Without Overwhelming Yourself",
            lessonType: "text",
            contentBody: `## Compliance is a habit, not a one-time event

Registering your business and getting a TPIN isn't the finish line — staying compliant means ongoing, generally simple, recurring tasks. The good news: once you build the habit, it's far less overwhelming than it sounds at first.

## A realistic compliance rhythm

**Keep your bookkeeping current** — the habit from earlier in this course, updated regularly rather than in a yearly panic.

**Know your filing deadlines** — whatever tax obligations apply to you will have specific filing and payment deadlines; put them in your phone calendar with a reminder well ahead of time.

**Keep your registration details current** — if your business address, ownership, or structure changes, update it with PACRA and ZRA rather than letting your official records go stale.

**Ask when you're unsure** — ZRA and PACRA both have official channels for questions, and a qualified accountant is a reasonable investment once your business can support the cost.

## The bigger picture

Formalizing your business isn't a single event you complete and forget — it's a small set of ongoing habits that, once built, protect the business you've worked hard to build and open doors that stay closed to businesses that never take this step.`,
          },
          {
            title: "Final Assessment",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's the key difference between a registered business name and a registered company?",
                questionType: "multiple_choice",
                options: [
                  "There is no real difference",
                  "A registered company creates a separate legal entity from you personally; a business name does not",
                  "A business name is only for companies with employees",
                  "A registered company is always free",
                ],
                correctAnswer: "A registered company creates a separate legal entity from you personally; a business name does not",
              },
              {
                questionText: "Getting a TPIN automatically means you owe a large amount of tax immediately.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "False",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Digital Skills Starter: Email, Spreadsheets & Online Tools for Work",
    slug: "digital-skills-starter",
    category: "digital_skills",
    level: "beginner",
    description:
      "The digital literacy foundation every modern job now expects — professional email, spreadsheets without the fear, cloud file sharing, and basic online security — taught from zero assumed experience.",
    shortPitch: "The everyday digital skills every job now expects — from zero, at your own pace.",
    learningOutcomes: [
      "Write professional emails and handle video calls confidently",
      "Use spreadsheets for basic, real tasks without prior experience",
      "Store, organize, and share files using cloud tools",
      "Follow basic digital security habits that protect you and your work",
    ],
    requirements: "A smartphone or computer with internet access. No prior computer or office experience needed.",
    thumbnailUrl: "/thumbnails/digital-skills-starter.svg",
    priceZmw: 99,
    totalDurationMinutes: 100,
    modules: [
      {
        title: "Professional Email and Online Communication",
        lessons: [
          {
            title: "Writing Emails That Get Read and Answered",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## Email is still how most work gets decided

Despite WhatsApp and other messaging apps, email remains the default for formal work communication — job applications, client agreements, official requests. Writing it well is a genuine advantage, especially early in your career.

## The structure that works almost every time

**A clear subject line.** "Follow-up on invoice #204" gets read faster than "Hello" or no subject at all — say what the email is about before it's even opened.

**A short, direct opening.** State why you're writing in the first sentence or two — don't bury the actual point three paragraphs in.

**One clear ask.** End with exactly what you need from the reader — a reply, a decision, an action — stated plainly, not implied.

**A professional sign-off.** Your name, and if relevant, how to reach you another way.

## An example

> Subject: Quick question about the delivery timeline
>
> Hi Mwansa,
>
> I wanted to confirm the delivery date for the order we discussed last week — is Thursday still on track?
>
> Thanks,
> Chanda

## The habit worth building

Read your email once before sending, out loud if possible — you'll catch confusing sentences and missing information far more easily than reading silently.`,
          },
          {
            title: "Video Calls and Virtual Meetings Done Right",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## Video calls are now a normal part of most jobs

Whether it's a job interview, a client meeting, or a remote team check-in, video calls are increasingly how first impressions get made — a few simple habits make a real difference in how you come across.

## Before the call

Test your camera, microphone, and internet connection a few minutes early, not the moment the call starts. Choose a quiet, reasonably tidy space with decent lighting facing you rather than behind you — a window in front of you works better than a window behind you, which turns you into a silhouette.

## During the call

Look at the camera (not the screen) when speaking, to approximate eye contact. Mute yourself when you're not speaking, especially in group calls, to avoid background noise. If your connection is unstable, turning off your video while keeping audio on is a completely acceptable way to save data and keep the call working.

## If something goes wrong

Connection issues happen to everyone — if you drop off or your video freezes, simply rejoin and briefly say so: "Sorry, I lost connection for a moment — could you repeat the last point?" No need to over-apologize; it's a normal, expected part of remote work everywhere.

## After the call

A short follow-up message confirming what was agreed — even one line — shows professionalism and avoids later misunderstandings about what was actually decided.`,
          },
          {
            title: "Module Check",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's the most important thing to include in a professional email?",
                questionType: "multiple_choice",
                options: [
                  "As much detail as possible in every paragraph",
                  "A clear subject line and one clear ask",
                  "A long, formal greeting",
                  "No subject line, to keep it casual",
                ],
                correctAnswer: "A clear subject line and one clear ask",
              },
              {
                questionText: "It's fine to turn off your video and keep audio on if your connection is unstable during a call.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "Spreadsheets Without the Fear",
        lessons: [
          {
            title: "Spreadsheets 101: Rows, Columns, and Simple Formulas",
            lessonType: "text",
            contentBody: `## Spreadsheets are just organized information

At its core, a spreadsheet is a grid — rows going across, columns going down, and each box (a "cell") holding one piece of information. Once that clicks, spreadsheets stop being intimidating.

## The formulas worth knowing first

You don't need to memorize dozens of formulas — a handful cover most real tasks:

**SUM** — adds up a range of numbers, useful for totals like sales or expenses.

**AVERAGE** — finds the average of a range of numbers.

**COUNT** — counts how many entries are in a range, useful for things like "how many orders this week."

## How formulas actually work

A formula starts with an equals sign, then names what you want and which cells to use — for example, =SUM(A1:A10) adds up everything from cell A1 to A10. You don't need to type this from memory; you can describe what you want in plain language to an AI assistant and ask it to give you the exact formula for your situation.

## Practice removes the fear

Open any spreadsheet tool and try entering 5 fake numbers in a column, then use SUM to total them. That one small success is usually enough to break the intimidation most people feel toward spreadsheets.`,
          },
          {
            title: "Organizing Information So You Can Actually Use It",
            lessonType: "text",
            contentBody: `## A messy spreadsheet is almost as useless as no spreadsheet

The value of a spreadsheet comes from being able to actually find and use the information in it later — a few habits make the difference between a spreadsheet you rely on and one you abandon.

## Habits that keep a spreadsheet usable

**One type of information per column.** Don't mix a customer's name and phone number in the same cell — separate columns make it possible to sort, filter, or search later.

**Consistent formatting.** Write dates the same way every time, and use the same category names consistently (not "Marketing" in one row and "marketing " with a trailing space in another) — small inconsistencies quietly break formulas and searches.

**A header row.** Label every column clearly at the top, so anyone opening the sheet (including future you) understands it immediately.

## Sorting and filtering

Once your data is organized consistently, most spreadsheet tools let you sort (e.g., by date, or highest to lowest) and filter (show only rows matching a condition) with a few clicks — this turns a long list into quick, specific answers.

## A five-minute habit that pays off

Spend five minutes cleaning up a spreadsheet's formatting the moment you notice it's getting messy, rather than waiting until it's unusable — small fixes are much faster than a full cleanup later.`,
          },
          {
            title: "Getting AI to Help You With Spreadsheets",
            lessonType: "text",
            contentBody: `## You can describe what you want instead of knowing the exact steps

One of the most useful digital skills now is knowing you don't need to memorize spreadsheet functions — you can describe your goal in plain language to an AI assistant and get exact guidance back.

## Things you can just ask for

**"I have a list of expenses in column B and want the total — what formula do I use?"**

**"How do I sort this list of names alphabetically?"**

**"I have duplicate entries in this column — how do I find and remove them?"**

**"Explain what a pivot table is, in simple terms, with an example."**

## Always double-check on a small example

Test any AI-suggested formula or method on a small, low-stakes portion of your data first — AI can describe the wrong approach confidently, so verifying against a small, known example before applying it to everything protects you from a bigger mistake.

## Building real confidence over time

Every time you solve a spreadsheet problem this way, you learn a little more of the underlying skill — over time you'll find yourself needing to ask less and less, because the patterns start to stick.`,
          },
          {
            title: "Module Check",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "Why is a consistent header row important in a spreadsheet?",
                questionType: "multiple_choice",
                options: [
                  "It makes the file larger",
                  "It labels each column clearly so the data stays understandable later",
                  "It's required by law",
                  "It has no real purpose",
                ],
                correctAnswer: "It labels each column clearly so the data stays understandable later",
              },
              {
                questionText: "You should test an AI-suggested spreadsheet formula on a small example before applying it to all your data.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "Working in the Cloud",
        lessons: [
          {
            title: "Cloud Storage and Sharing Files the Right Way",
            lessonType: "text",
            contentBody: `## Why cloud storage matters

Storing files only on one phone or laptop means one lost device, spilled drink, or broken screen can wipe out important work. Cloud storage (like Google Drive or similar services) keeps a copy safely online, accessible from any device.

## Getting started

Most cloud storage services offer a free tier that's more than enough to start — sign up, and you'll get a personal storage space you can upload files to and access from your phone or any computer by logging in.

## Sharing files properly

Instead of sending large files repeatedly over WhatsApp or email (which can compress images, lose quality, or fail for large files), upload the file to your cloud storage and share a link instead. Most tools let you control exactly who can view versus who can edit — get in the habit of checking this before sharing, especially for anything sensitive.

## Organizing as you go

Create a simple folder structure early — by client, by project, or by year, whatever fits how you work — rather than dumping everything into one folder and sorting it out later. A few minutes of organizing now saves real time searching later.`,
          },
          {
            title: "Staying Organized Across Devices",
            lessonType: "text",
            contentBody: `## The problem with working across a phone and a laptop

Many people now do real work on both a phone and a computer, at different times — the challenge is keeping things consistent so you're not hunting for which device has the latest version of a file.

## A simple system that works

Store your working files in cloud storage (from the previous lesson) rather than saved locally on just one device — this way, whichever device you're on, you're always looking at the same, current version.

## Naming files so you can find them later

Use clear, consistent file names that include what the file is and, where relevant, a date — "Invoice_ABCShop_2026-08" is far easier to find later than "Document1" or "final final v2." A small habit, but one that saves real frustration months later.

## A weekly check-in habit

Once a week, spend a few minutes making sure anything important you created that week is safely in your cloud storage, not stranded only on one device — this small habit prevents the much bigger problem of lost work.`,
          },
          {
            title: "Basic Digital Security Habits Everyone Should Have",
            lessonType: "text",
            contentBody: `## Security doesn't require technical expertise

Most digital security problems people actually run into come from a handful of avoidable habits, not sophisticated hacking — fixing these is realistic for anyone, regardless of technical background.

## The habits that matter most

**Use different passwords for important accounts.** Reusing one password everywhere means one leaked account can expose all of them — a password manager (many are free) makes this manageable without memorizing dozens of passwords.

**Turn on two-factor authentication where offered.** This adds a second check (often a code sent to your phone) beyond just your password, and blocks most unauthorized access attempts even if your password is somehow exposed.

**Be cautious with links and attachments**, especially from unexpected messages asking you to "verify your account" or "claim a prize" — when in doubt, go directly to the official website or app rather than clicking a link in a message.

**Keep your phone and apps updated.** Updates frequently include security fixes, not just new features — don't ignore them indefinitely.

## What to do if something feels wrong

If you suspect an account has been compromised, change that password immediately and check for any unfamiliar activity — most services also offer a way to report and secure a compromised account. Acting quickly limits the damage far more than waiting to be sure.

## Final Assessment next

You've now covered the core digital skills this course set out to build — email, spreadsheets, cloud files, and basic security. The final assessment checks your understanding across all of it.`,
          },
          {
            title: "Final Assessment",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's a key benefit of storing your working files in cloud storage rather than only on one device?",
                questionType: "multiple_choice",
                options: [
                  "It makes files load slower",
                  "You can access the same, current version from any device",
                  "It removes the need for file names",
                  "It automatically fixes spreadsheet formulas",
                ],
                correctAnswer: "You can access the same, current version from any device",
              },
              {
                questionText: "Using the same password across all your important accounts is a safe habit.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "False",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Practical Mandarin for Work & Trade",
    slug: "practical-mandarin-for-work-and-trade",
    category: "income_generation",
    level: "beginner",
    description:
      "A practical, spoken-first introduction to Mandarin Chinese for the real opportunities in front of Zambians today — working with Chinese-owned businesses, trading partners, and employers, not classroom grammar drills.",
    shortPitch: "The Mandarin you actually need for real jobs, trade, and business — not a language degree.",
    learningOutcomes: [
      "Hold a basic everyday conversation in Mandarin — greetings, introductions, numbers, and directions",
      "Use practical workplace Mandarin for meetings, customer service, and simple negotiation",
      "Read pinyin confidently and recognize the most essential everyday characters",
      "Understand the cultural context that helps you work well with Chinese colleagues, clients, or partners",
    ],
    requirements: "A smartphone or computer with internet access. No prior Mandarin or language-learning experience needed.",
    thumbnailUrl: "/thumbnails/practical-mandarin.svg",
    priceZmw: 179,
    totalDurationMinutes: 220,
    modules: [
      {
        title: "Getting Started: Sounds, Tones, and Pinyin",
        lessons: [
          {
            title: "Why Mandarin Is Worth Learning in Zambia Today",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## A real, practical opportunity — not just a language hobby

Chinese-owned businesses, investment, and trade have become a real and growing part of Zambia's economy — in mining, construction, manufacturing, and retail. That means real, everyday opportunities for Zambians who can communicate even a little in Mandarin: better jobs, smoother business relationships, and doors that stay closed to everyone else.

This course isn't about becoming fluent overnight, and it isn't a university language degree. It's built around one question: what's the smallest set of real, usable Mandarin that gets you taken seriously in a work or business setting, as fast as possible.

## Who this is actually for

**Job seekers** applying to Chinese-owned companies, where even basic spoken Mandarin is a genuine differentiator on a CV or in an interview.

**Small business owners and traders** who deal with Chinese suppliers, wholesalers, or partners and want to build trust and communicate more directly.

**Anyone curious** who wants a real, practical skill that's rare enough in the local job market to actually stand out.

## What "practical" means in this course

Every lesson is built around phrases and situations you'd actually use — introducing yourself, negotiating a price, greeting a colleague — not abstract grammar rules you'll never use in a real conversation. You'll be able to use small pieces of what you learn from the very first module.

## Setting an honest expectation

By the end of this course, you won't be fluent — nobody becomes fluent in any language from one course. But you'll be able to hold a basic real conversation, read essential characters, and — most importantly — you'll have built the habit and confidence to keep going. That combination is what actually opens doors.`,
          },
          {
            title: "Understanding Tones: The Key to Being Understood",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## The single most important idea in this course

Mandarin is a tonal language — the same syllable said with a different pitch pattern is a genuinely different word with a different meaning. This is the single biggest thing that trips up beginners, and understanding it early saves you months of confusion later.

## The four tones, in plain terms

**1st tone (flat, high):** held steady and high, like humming one note.

**2nd tone (rising):** starts middle, rises like you're asking a question — "huh?"

**3rd tone (dipping):** starts middle, dips low, then rises slightly — like a short "oh really" of mild surprise.

**4th tone (falling, sharp):** starts high and drops fast and firm, like a confident command — "stop!"

The classic example: "ma" said in each of the four tones means four completely different things — mother, hemp, horse, and to scold. Getting the tone wrong doesn't just sound "off" — it can genuinely change what you're saying.

## How to actually practice this

Don't try to master tones by reading about them — say them out loud, exaggerating the pitch changes more than feels natural at first. Record yourself on your phone and listen back; most people are surprised by how flat their tones sound compared to what they intended.

## You don't need to be perfect to be understood

Native speakers are used to hearing accented, imperfect tones from learners and will usually understand you from context, especially in a real conversation with facial expressions and gestures helping along. Don't let fear of getting a tone wrong stop you from speaking — speaking imperfectly and being corrected is how you actually improve.`,
          },
          {
            title: "Reading Pinyin: Your Bridge Into Mandarin",
            lessonType: "text",
            contentBody: `## What pinyin actually is

Pinyin is the official system for writing Mandarin sounds using the Latin alphabet you already know — it's not a simplified or "fake" version of Chinese, it's the standard tool every learner (and most Chinese schoolchildren) uses to learn pronunciation before tackling characters.

## Reading pinyin correctly

Most letters sound close to what you'd expect, with a few important exceptions worth learning early:

**x** sounds like a soft "sh," further forward in the mouth than English "sh."

**q** sounds like "ch," also further forward — think of it as a lighter, sharper "ch."

**c** sounds like "ts," as in "cats" — not like an English "c."

**zh** sounds like a harder English "j."

Tone marks appear directly above the vowel — nǐ hǎo (你好, "hello") shows a 3rd tone on both syllables, which is why "hello" often sounds like it dips twice when said correctly.

## Why this matters before anything else

Every phrase in this course is written with pinyin and tone marks, and being able to read them correctly is what lets you practice pronunciation accurately on your own, without needing someone else to say every phrase out loud for you first.

## A five-minute daily habit

Spend five minutes today reading the pinyin for 10 random words or phrases out loud, focusing only on getting the tones right, not on understanding the meaning yet. This single habit, repeated daily, is what makes pronunciation start to feel natural instead of effortful.`,
          },
          {
            title: "Module Check: Sounds and Tones",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "Why does getting a tone wrong in Mandarin matter more than in English?",
                questionType: "multiple_choice",
                options: [
                  "It doesn't really matter, tones are just for emphasis",
                  "The same syllable with a different tone can be a completely different word",
                  "Tones only matter in written Chinese, not spoken",
                  "Tones are only used by formal speakers",
                ],
                correctAnswer: "The same syllable with a different tone can be a completely different word",
              },
              {
                questionText: "Pinyin uses the Latin alphabet to represent Mandarin sounds.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "Everyday Conversations",
        lessons: [
          {
            title: "Greetings and Introductions",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## Your first real Mandarin conversation

Every conversation starts somewhere, and greetings are the most-used phrases in any language — worth over-practicing until they feel automatic.

## Core phrases to learn first

**你好 (nǐ hǎo)** — "hello," the most basic and universally understood greeting.

**你好吗？(nǐ hǎo ma?)** — "how are you?" — a natural, common follow-up.

**我很好，谢谢 (wǒ hěn hǎo, xièxiè)** — "I'm well, thank you" — a simple, complete response.

**我叫... (wǒ jiào...)** — "my name is..." — followed by your name.

**很高兴认识你 (hěn gāoxìng rènshi nǐ)** — "nice to meet you" — a phrase that consistently lands well in a first real conversation.

## Putting it together

> "你好，我叫Chanda。很高兴认识你。"
> (Nǐ hǎo, wǒ jiào Chanda. Hěn gāoxìng rènshi nǐ.)
> "Hello, my name is Chanda. Nice to meet you."

That's a genuinely complete, natural introduction — and it's entirely within reach after this one lesson.

## Practice today

Say this exact introduction out loud five times, using your own name, until it feels automatic rather than something you're reading. This is the sentence you'll use the most in real situations, so it's worth the extra repetition now.`,
          },
          {
            title: "Numbers, Time, and Money",
            lessonType: "text",
            contentBody: `## Why numbers come early in this course

Numbers show up constantly in real, practical Mandarin — prices, phone numbers, quantities, time — which makes them one of the highest-value things to learn early, especially for trade and business use.

## Counting from one to ten

一 (yī) one, 二 (èr) two, 三 (sān) three, 四 (sì) four, 五 (wǔ) five, 六 (liù) six, 七 (qī) seven, 八 (bā) eight, 九 (jiǔ) nine, 十 (shí) ten.

Mandarin numbers beyond ten follow a simple, logical pattern — eleven is "ten-one" (十一, shí yī), twenty is "two-ten" (二十, èr shí), and this pattern continues predictably, making bigger numbers far easier to learn than in many languages.

## Talking about money

Asking a price is one of the single most useful phrases for trade and business: **多少钱？(duōshǎo qián?)** — "how much money?" or simply "how much?"

A simple, real exchange:

> "多少钱？" — "How much?"
> "一百块。" (yìbǎi kuài) — "One hundred kwacha/yuan." (块, kuài, is the everyday spoken word for the base currency unit.)

## Practice this week

Practice counting from one to twenty out loud daily until it's automatic, then practice asking "多少钱？" about five random objects around you, imagining a real answer each time.`,
          },
          {
            title: "Asking and Answering Simple Questions",
            lessonType: "text",
            contentBody: `## The questions that unlock real conversation

Once you can greet someone and introduce yourself, the next real skill is asking simple questions — this is what turns a memorized greeting into an actual two-way conversation.

## Essential question patterns

**你是哪里人？(nǐ shì nǎlǐ rén?)** — "where are you from?" — a natural, common question in any first conversation.

**你会说英语吗？(nǐ huì shuō yīngyǔ ma?)** — "do you speak English?" — genuinely useful when you reach the limit of your Mandarin.

**这个多少钱？(zhège duōshǎo qián?)** — "how much is this?" — combining what you learned in the last lesson with "this" (这个, zhège).

**洗手间在哪里？(xǐshǒujiān zài nǎlǐ?)** — "where is the bathroom?" — a small phrase that solves a real, common problem.

## The 吗 (ma) pattern worth remembering

Adding 吗 (ma) to the end of a simple statement turns it into a yes/no question — 你好吗 you already know ("are you well?"), and this same pattern applies broadly: 你忙吗？(nǐ máng ma?) — "are you busy?"

## Responding simply

You don't need complex answers — 是 (shì, "yes/is") and 不是 (bú shì, "no/is not") cover a huge number of real situations, alongside 会 (huì, "can/know how to") and 不会 (bú huì, "cannot/don't know how to") for ability-based questions like the English-speaking one above.

## This week's practice

Pick three questions from this lesson and practice asking them out loud, then practice answering as if someone asked you the same questions — both directions matter for a real conversation.`,
          },
          {
            title: "Practice: Introduce Yourself in Mandarin",
            lessonType: "assignment",
            contentBody:
              "Write out a short, complete self-introduction in Mandarin (using pinyin), including:\n\n1. A greeting.\n2. Your name.\n3. Where you're from (using the pattern from this module).\n4. One simple question you'd ask the other person back.\n\nPaste your introduction below, then record yourself saying it out loud at least three times and note how it felt — smoother each time, or still shaky? Both are a completely normal part of learning.",
          },
        ],
      },
      {
        title: "Mandarin for Work and Business",
        lessons: [
          {
            title: "Meeting and Greeting Colleagues and Clients Professionally",
            lessonType: "text",
            contentBody: `## Professional Mandarin is a small step up from casual Mandarin

Once you're comfortable with basic greetings, professional situations mostly need a slightly more formal register and a few specific workplace phrases — not an entirely new vocabulary.

## Formal greetings worth knowing

**您好 (nín hǎo)** — the formal version of "hello," using 您 (nín) instead of 你 (nǐ) — appropriate for a boss, client, or anyone you'd address respectfully.

**久仰 (jiǔyǎng)** — a formal, slightly flattering "I've heard a lot about you" — useful when meeting someone more senior for the first time.

**这是我的名片 (zhè shì wǒ de míngpiàn)** — "this is my business card" — exchanging cards is a genuinely important business custom worth being ready for.

## Handling business cards respectfully

In many Chinese business contexts, business cards are exchanged and received with both hands, and it's respectful to take a moment to actually look at the card you receive rather than pocketing it immediately — a small cultural detail that's noticed and appreciated.

## A simple professional exchange

> "您好，久仰。这是我的名片。"
> (Nín hǎo, jiǔyǎng. Zhè shì wǒ de míngpiàn.)
> "Hello, I've heard a lot about you. Here's my card."

## Practice for this lesson

Practice this exchange out loud, and if you have real business cards, physically practice presenting one with both hands — small physical habits like this build real confidence for an actual meeting.`,
          },
          {
            title: "Common Business Phrases for Meetings and Negotiations",
            lessonType: "text",
            contentBody: `## Phrases that carry real weight in a business setting

A small set of business-specific phrases can make you sound far more prepared and professional than your actual fluency level — worth learning even before broader conversational Mandarin.

## Meeting essentials

**我们可以开始吗？(wǒmen kěyǐ kāishǐ ma?)** — "shall we begin?" — a natural way to open a meeting.

**我需要考虑一下 (wǒ xūyào kǎolǜ yíxià)** — "I need to think about it" — a genuinely useful, non-committal phrase for negotiation, buying yourself time without saying no outright.

**可以便宜一点吗？(kěyǐ piányi yìdiǎn ma?)** — "can it be a little cheaper?" — a direct, commonly used negotiation phrase in trade and retail contexts.

**谢谢你的时间 (xièxiè nǐ de shíjiān)** — "thank you for your time" — a respectful, professional close to any meeting.

## Why these specific phrases matter

These aren't random vocabulary — they're the exact moments in a real business interaction where saying even a little Mandarin, correctly, makes the strongest impression: opening a meeting, negotiating respectfully, and closing professionally.

## Practice exercise

Imagine a simple negotiation over a price — practice saying "可以便宜一点吗？", then "我需要考虑一下" as if you were actually buying time to think, then close with "谢谢你的时间." Run through this sequence out loud three times.`,
          },
          {
            title: "Customer Service and Everyday Workplace Mandarin",
            lessonType: "text",
            contentBody: `## Mandarin for the moments that happen every single day at work

Beyond meetings and negotiations, most real workplace Mandarin is small, repeated, everyday exchanges — worth having ready without thinking.

## Common workplace phrases

**请稍等 (qǐng shāo děng)** — "please wait a moment" — genuinely useful anytime you need a second to help, check something, or find someone.

**我马上回来 (wǒ mǎshàng huílái)** — "I'll be right back" — a small, natural phrase used constantly in customer-facing roles.

**有什么可以帮您的吗？(yǒu shénme kěyǐ bāng nín de ma?)** — "how can I help you?" — the core phrase of any customer-service interaction.

**不好意思 (bù hǎoyìsi)** — literally "embarrassing," used constantly and casually the way English speakers use "sorry" or "excuse me" — for a small mistake, to get someone's attention, or for a minor inconvenience.

## Why 不好意思 deserves special attention

This phrase is used far more often in everyday Mandarin than a direct translation like 对不起 (duìbùqǐ, a more serious "I'm sorry") — using 不好意思 naturally in small everyday moments is one of the fastest ways to sound genuinely comfortable in the language, not just accurate.

## This week's practice

Pick one of these four phrases and use it (even just spoken to yourself) at least once a day this week in a moment where it would genuinely fit — waiting for something, needing to leave briefly, or a small mistake.`,
          },
          {
            title: "Module Check: Mandarin for Work",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's a respectful way to receive a business card in many Chinese business contexts?",
                questionType: "multiple_choice",
                options: [
                  "Pocket it immediately without looking at it",
                  "Receive it with both hands and take a moment to look at it",
                  "Hand your own card back immediately without looking",
                  "Avoid exchanging cards altogether",
                ],
                correctAnswer: "Receive it with both hands and take a moment to look at it",
              },
              {
                questionText: "不好意思 (bù hǎoyìsi) is commonly used the way English speakers use \"sorry\" or \"excuse me\" in everyday moments.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "Reading, Writing, and Characters",
        lessons: [
          {
            title: "Understanding How Chinese Characters Work",
            lessonType: "text",
            contentBody: `## Characters look intimidating — the logic behind them isn't

Chinese characters can look overwhelming to a complete beginner, but understanding a few core ideas makes them far less mysterious, even if mastering thousands of them is a long-term project well beyond this course.

## A few key ideas

**Characters represent meaning, not just sound.** Unlike English letters, a character carries meaning on its own — 人 (rén) means "person," and that meaning stays attached to it wherever it appears.

**Many characters combine simpler pieces.** 好 (hǎo, "good") is literally made of 女 (woman) and 子 (child) placed together — many characters build meaning this way, which makes them easier to remember once you notice the pattern, not harder.

**Radicals are recurring building blocks.** A "radical" is a component that appears across many characters and often hints at meaning or category — recognizing common radicals is one of the fastest ways to make new characters feel familiar instead of random.

## You don't need thousands of characters to start being useful

Realistic research on reading fluency suggests a few hundred of the most common characters cover a large majority of everyday written Mandarin — this course focuses on a small, high-value set rather than trying to cover everything.

## A mindset shift worth adopting

Treat characters less like abstract symbols to memorize by brute force, and more like small pictures and stories with an internal logic — this genuinely makes them stick better and feel less like rote memorization.`,
          },
          {
            title: "30 Essential Characters to Recognize Immediately",
            lessonType: "text",
            contentBody: `## A focused, high-value starting set

Rather than trying to learn characters randomly, here's a focused set of some of the most useful, frequently seen characters — worth being able to recognize on sight before anything else.

## People and basics

人 (rén) person · 我 (wǒ) I/me · 你 (nǐ) you · 他/她 (tā) he/she · 好 (hǎo) good · 大 (dà) big · 小 (xiǎo) small

## Numbers you already know from pinyin

一二三四五六七八九十 (yī èr sān sì wǔ liù qī bā jiǔ shí) — one through ten, worth being able to recognize as characters, not just say aloud.

## Everyday essentials

钱 (qián) money · 谢 (xiè, as in 谢谢 "thank you") · 是 (shì) is/yes · 不 (bù) not/no · 请 (qǐng) please · 水 (shuǐ) water · 中国 (zhōngguó) China · 公司 (gōngsī) company

## A practical recognition exercise

Cover the pinyin and English above with your hand, then look only at the characters and try to recall the meaning of each — this "recognition" direction (character → meaning) is generally more useful early on than the reverse (writing from memory), since reading comes before writing for most real-world Mandarin use.

## Building this into a habit

Review this list for five minutes daily this week — recognition improves quickly with short, frequent repetition, far more than one long study session.`,
          },
          {
            title: "Practice: Writing and Recognizing Your First Characters",
            lessonType: "assignment",
            contentBody:
              "Using the 30 characters from this module:\n\n1. Pick 10 characters and write each one by hand at least 5 times, saying the pronunciation out loud as you write.\n2. Cover the pinyin/English and test yourself on all 30 — note which ones you recognized instantly and which you struggled with.\n3. Pick your 5 hardest characters and write one sentence (in English is fine) describing a small visual story or memory trick to help you remember each one.\n\nPaste your notes and your 5 memory tricks below.",
          },
        ],
      },
      {
        title: "Culture, Confidence, and Next Steps",
        lessons: [
          {
            title: "Cultural Context That Helps You Work Well With Chinese Partners",
            lessonType: "text",
            contentBody: `## Language is only part of communicating well

Speaking some Mandarin gets you in the door — understanding a few cultural expectations is what actually builds trust and makes working relationships genuinely smooth.

## A few things worth knowing

**Relationships (关系, guānxi) matter deeply.** Business in many Chinese contexts is built on ongoing relationships and trust, not just a single transaction — a little patience and consistency goes further than rushing straight to business.

**"Saving face" is a real, everyday consideration.** Avoiding direct public criticism or embarrassment — for yourself or the other person — is genuinely valued; if there's a problem, raising it privately and respectfully is usually better received than addressing it directly in front of others.

**Hospitality is often part of doing business.** Being offered tea, a meal, or a small gift is common and is usually a genuine gesture of goodwill worth accepting graciously, not something to be suspicious of.

**Modesty is generally well received.** Downplaying your own achievements slightly, rather than promoting them assertively, often lands better in these contexts than it might in other business cultures.

## The bigger picture

None of this replaces genuine respect and normal good judgment — but knowing these patterns in advance means you're less likely to misread a normal cultural moment as something it isn't, and more likely to build the kind of trust that leads to real, lasting opportunities.`,
          },
          {
            title: "Building a Habit: How to Keep Improving After This Course",
            lessonType: "text",
            contentBody: `## This course is a foundation, not a finish line

What you've built so far — tones, pinyin, everyday and workplace phrases, a starting set of characters, and cultural context — is a genuinely solid foundation. The real skill now is turning this into a habit that keeps compounding after the course ends.

## A realistic weekly practice rhythm

**Speak out loud daily, even briefly.** Five minutes of speaking practice, even alone, keeps pronunciation and recall sharp far better than passive listening alone.

**Revisit this course's phrases regularly.** Spaced repetition — reviewing the same material a few times over several weeks — is far more effective for real retention than reviewing something once and moving on.

**Look for real opportunities to use it.** A Chinese-owned shop, a colleague, an online language exchange partner — even a single short real exchange is worth more than an hour of solo study.

## Where to go from here

If this course sparked real interest, continuing with more structured vocabulary, more characters, and more complex sentence patterns is a natural next step — but the single most important thing is not letting the habit drop to zero after finishing this course.

## Final assessment next

The final assessment checks your understanding across everything in this course — a good moment to see how much has genuinely stuck.`,
          },
          {
            title: "Final Assessment",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What does 关系 (guānxi) refer to in a Chinese business context?",
                questionType: "multiple_choice",
                options: [
                  "A type of business contract",
                  "Ongoing relationships and trust built over time",
                  "A formal greeting phrase",
                  "A government trade regulation",
                ],
                correctAnswer: "Ongoing relationships and trust built over time",
              },
              {
                questionText: "Reviewing the same material a few times over several weeks (spaced repetition) is more effective for retention than one long study session.",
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
    title: "Building Websites & Apps with AI",
    slug: "building-websites-and-apps-with-ai",
    category: "technology",
    level: "beginner",
    description:
      "A practical, no-prior-coding-required course on using AI tools to actually build and publish real websites and simple apps — for anyone who's wanted to build something online but assumed it required a computer science degree.",
    shortPitch: "Build and publish a real website or app — no coding background needed.",
    learningOutcomes: [
      "Use AI tools to generate, edit, and understand working website and app code",
      "Plan a project properly before writing a single prompt",
      "Publish a real website or app online that anyone can visit",
      "Know how to turn this skill into freelance income or a small business",
    ],
    requirements: "A smartphone or computer with internet access. No prior coding or technical experience needed.",
    thumbnailUrl: "/thumbnails/building-with-ai.svg",
    priceZmw: 199,
    totalDurationMinutes: 220,
    modules: [
      {
        title: "Getting Started: How AI Changes Building Software",
        lessons: [
          {
            title: "Why You Don't Need to Be a \"Programmer\" Anymore",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## The barrier just moved

Until recently, building a website or app meant years of learning programming languages before you could build anything real. That barrier hasn't disappeared, but it has genuinely moved — AI tools can now write working code from a plain description of what you want, which means the skill that matters most today is knowing what to build and how to guide the AI toward it, not memorizing syntax.

This course is built around that shift. You won't come out of it as a professional software engineer, and that's not the goal — the goal is that by the end, you can plan, build, and actually publish a real, working website or simple app, using AI to handle the code.

## What "AI-assisted building" actually looks like

You describe what you want in plain language — "a landing page for a hair salon in Lusaka, with a booking button and a gallery of photos" — and an AI tool generates real, working code for it. You then look at what it built, ask for changes in plain language when something's wrong or missing, and repeat until it matches what you had in mind. This back-and-forth, sometimes called "vibe coding," is a genuinely different way of building software than the traditional path, and it's now good enough to produce real, usable results.

## Who this is realistically for

**Small business owners** who want a real website without paying a developer thousands of kwacha.

**Freelancers and side-hustlers** who want to offer "I can build you a website" as a real service.

**Anyone curious** who's always wanted to build something online and assumed it was out of reach.

## An honest expectation

You'll be able to build genuinely real, functional websites and simple apps by the end of this course — but complex, large-scale software (banking systems, large e-commerce platforms) still benefits from real engineering expertise. This course focuses on the huge, realistic middle ground: the kind of website or simple app a small business, a personal brand, or a small project genuinely needs.`,
          },
          {
            title: "The Tools That Make This Possible",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## The tools worth knowing

You don't need every AI coding tool that exists — a small set covers almost everything in this course.

**General AI assistants (ChatGPT, Claude, Gemini).** These can write, explain, and fix code through plain conversation — useful for smaller pieces, explanations, and planning.

**AI app-building tools (like Replit, bolt.new, or v0).** These are built specifically for generating and running full working websites or apps from a description, often letting you see and interact with what you built immediately in the browser — no separate setup required.

**AI-assisted code editors (like Cursor, or GitHub Copilot).** These work alongside more traditional coding, suggesting and writing code as you go — more relevant once you're comfortable and want more control, less essential for your very first project.

## Which one to start with

For this course, we'll primarily use an AI app-building tool (the "describe it, see it built, refine it" style) since it gives you a real, visible result fastest, with the least setup — the same core skills transfer directly to the other tools once you're comfortable.

## Setting up

Most of these tools offer a free tier that's genuinely enough to complete this entire course. Go to your chosen tool's website, sign up with an email or phone number, and you're ready — no software to install, no development environment to configure.

## This week's step

Before the next lesson, sign up for one AI app-building tool and simply describe something small — "a simple page that says hello and has a button" — just to see the process work once, start to finish.`,
          },
          {
            title: "How a Website and an App Are Actually Built",
            lessonType: "text",
            contentBody: `## A simple mental model, not a technical deep-dive

You don't need to master web development theory to build real things with AI — but a simple, accurate mental model makes every later lesson easier to follow.

## The three layers of a website

**Structure (HTML)** — the actual content and layout: text, images, buttons, sections. Think of this as the skeleton.

**Style (CSS)** — colors, fonts, spacing, how things look. Think of this as the appearance layered on top of the skeleton.

**Behavior (JavaScript)** — what happens when you click, type, or interact with something. Think of this as what makes a page actually respond to you, not just sit there.

You'll never need to memorize these languages — AI writes them for you — but understanding that a website is these three things working together helps you describe what you want more precisely, and understand what the AI shows you.

## What makes something an "app" instead of just a "website"

There's no strict line, but generally: a website mostly displays information, while an app lets you do something — save data, log in, interact with your own personal content. Module 3 covers this distinction in more depth once you've built your first simple website.

## Where it all lives: hosting

A finished website or app needs to live somewhere so other people can visit it — this is called hosting, and it's covered in detail in Module 4. For now, just know that "building" and "publishing so others can see it" are two separate, both-necessary steps.

## Module check next

The next lesson checks your understanding of these basics before you start building.`,
          },
          {
            title: "Module Check: How Building Works",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What does CSS control on a website?",
                questionType: "multiple_choice",
                options: [
                  "The actual content and layout",
                  "Colors, fonts, spacing, and appearance",
                  "What happens when you click something",
                  "Where the website is hosted",
                ],
                correctAnswer: "Colors, fonts, spacing, and appearance",
              },
              {
                questionText: "AI app-building tools require you to install special software before you can start.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "False",
              },
            ],
          },
        ],
      },
      {
        title: "Building Your First Website with AI",
        lessons: [
          {
            title: "Planning What You're Building Before You Prompt",
            lessonType: "text",
            isPreviewable: true,
            contentBody: `## The mistake that wastes the most time

The single biggest reason beginners get frustrated with AI-built websites isn't the AI failing — it's starting to prompt before having a clear picture of what they actually want. A few minutes of planning saves far more time than it costs.

## A simple planning framework

**Who is this for?** A customer, an employer, a friend — knowing your real audience shapes everything else.

**What's the one thing a visitor should do?** Book something, buy something, contact you, learn something — pick one main action, even if the page does more.

**What sections does it actually need?** A header, an introduction, maybe a gallery or list of services, a way to get in touch — sketch this as a simple list before you touch the AI tool.

**What's the tone?** Professional, friendly, bold, minimal — this shapes colors, wording, and layout choices.

## A real example

> Who: small business owners looking to hire a graphic designer.
> Main action: message on WhatsApp to get a quote.
> Sections: header with name and tagline, a few portfolio images, a short "about me," a WhatsApp contact button.
> Tone: friendly but professional.

This plan takes five minutes and turns into a prompt that produces something close to what you actually wanted on the first try, instead of several frustrating rounds of guessing.

## This week's exercise

Before the next lesson, write this exact plan (who, main action, sections, tone) for a real website you'd genuinely like to build — your own business, a friend's, or a practice idea.`,
          },
          {
            title: "Writing Prompts That Generate Working Code",
            lessonType: "text",
            contentBody: `## Turning your plan into a prompt

Once you have a plan (from the previous lesson), writing a strong prompt is mostly just describing it clearly and specifically — AI app-building tools are good at filling in reasonable details you don't specify, but the more specific you are about what matters to you, the closer the first result lands.

## A prompt structure that works

> "Build a [type of site] for [who it's for]. It should have [list your sections]. The main action should be [your main action]. Keep the tone [your tone] with [any color/style preferences]."

**Example:** "Build a one-page website for a small graphic design freelancer in Lusaka. It should have a header with my name and tagline, a gallery of 4 portfolio images, a short about-me section, and a WhatsApp contact button. Keep the tone friendly but professional, using warm orange and dark brown colors."

## What happens next

The tool will generate a real, working first version — often surprisingly close to what you described. This is a genuine starting point, not a finished product, and that's completely expected and normal.

## The habit that matters most

Don't aim for a perfect prompt on the first try — aim for a reasonable starting point, then refine it through conversation (covered in the next lesson). Trying to write one "perfect" giant prompt usually produces worse results than a good starting prompt followed by a few rounds of specific refinement.

## Practice today

Take the plan you wrote in the last lesson and turn it into one prompt using this structure. Run it in your chosen AI tool and see what comes back.`,
          },
          {
            title: "Editing and Improving AI-Generated Code Without Coding Skills",
            lessonType: "text",
            contentBody: `## Your first result won't be perfect — that's normal

Almost nobody gets exactly what they wanted on the first prompt, and that's completely fine — the real skill in this course is refining, not getting it perfect immediately.

## How to give useful feedback to the AI

Be specific about what's wrong and what you want instead, the same way you'd give feedback to a person:

**Weak feedback:** "Make it better."

**Strong feedback:** "Make the header text bigger and change the button color to green. Also, the gallery images are too small — make them fill more of the section."

## Common first-round fixes

**Layout feels cramped or empty** — ask for more or less spacing between sections.

**Wrong tone** — ask to make the wording more casual, more professional, shorter, or more detailed.

**Missing something** — simply ask for it to be added, referencing where: "add a footer at the bottom with my phone number."

**Colors feel off** — describe the feeling you want ("warmer," "more premium," "brighter") or give exact colors if you have brand colors already.

## You're allowed to iterate a lot

Five or ten rounds of small, specific feedback is completely normal and expected — this is genuinely how AI-assisted building works, not a sign you're doing something wrong. Professional results usually come from iteration, not a single perfect prompt.

## Practice for this lesson

Take the result from your previous prompt and give it at least three rounds of specific feedback, noticing how each round moves it closer to your original plan.`,
          },
          {
            title: "Practice: Build a Simple Landing Page",
            lessonType: "assignment",
            contentBody:
              "Using everything from this module:\n\n1. Write your plan (who, main action, sections, tone) for a real landing page — your own business, a friend's, or a practice idea.\n2. Turn it into a first prompt and generate a first version.\n3. Give it at least three rounds of specific feedback to improve it.\n4. Paste your final plan, your prompts, and a short note on what changed between your first and final version.",
          },
        ],
      },
      {
        title: "From Website to Web App: Adding Real Functionality",
        lessons: [
          {
            title: "What Makes an \"App\" Different From a Website",
            lessonType: "text",
            contentBody: `## Moving from displaying to doing

A basic website mostly shows information — text, images, a contact button. An app lets someone actually do something and have the app remember or respond to it — sign up, save an entry, see personalized results. This module is about that step up.

## Common app-like features worth knowing

**Forms** — collecting information from a visitor (a name, email, or message) instead of just displaying information to them.

**Buttons that do something beyond linking** — like adding an item to a list, submitting a request, or showing/hiding content.

**Simple data storage** — remembering what a user entered, even just for that session, rather than everything resetting on refresh.

## You don't need to jump straight to "complex app"

Most real, useful projects sit on a spectrum between "simple website" and "complex app" — a booking form, a simple sign-up list, a basic feedback form are all genuinely useful, genuinely achievable "small app" features worth adding to an otherwise simple website, without needing to build something as complex as a full mobile banking app.

## Setting expectations for this module

By the end of this module, you'll understand how to describe and add these kinds of features using AI, and you'll have a working example with at least one real interactive feature — not a complete, complex application, but a genuine, working step beyond a static page.`,
          },
          {
            title: "Adding Forms, Buttons, and Interactivity with AI's Help",
            lessonType: "text",
            contentBody: `## Describing interactivity to AI

Interactive features are described the same way as everything else in this course — plain language, specific about what should happen.

## Example prompts that work

**A contact form:** "Add a contact form with fields for name, email, and message, with a submit button that shows a 'thank you, I'll get back to you soon' message after submitting."

**A show/hide section:** "Add a button that shows more details about each service when clicked, and hides them again when clicked a second time."

**A simple counter or list:** "Add a way for visitors to see how many people have signed up so far, and add their name to a visible list when they submit the form."

## What to check after adding a feature

Test it yourself immediately — click the button, submit the form, try to break it a little (submit it empty, click it twice fast) — and describe exactly what happened if something's wrong: "when I submit the form with an empty name field, nothing happens and there's no message telling me why."

## A realistic expectation about data

Simple, AI-built interactive features are genuinely great for basic use cases, but for anything storing important, permanent data (real customer orders, payments, sensitive information), that's a signal to bring in more serious technical help before relying on it fully — this course gives you the foundation to build and understand a real prototype, not necessarily a production payment system on day one.

## Practice for this lesson

Add one interactive feature (a form, a button that does something, or a simple counter) to the project you've been building, and test it thoroughly.`,
          },
          {
            title: "Working with Data: Forms, Sign-ups, and Simple Databases",
            lessonType: "text",
            contentBody: `## Where the information actually goes

When someone fills out a form on your site, that information has to go somewhere — this lesson covers the basic, realistic options for a beginner project.

## Simple options worth knowing

**Email notifications.** The simplest option — a form submission sends you an email or WhatsApp-style notification directly, with no separate storage needed. Good enough for many small business use cases like inquiries or bookings.

**A simple connected spreadsheet.** Some AI app-building tools can connect a form directly to a spreadsheet, so every submission becomes a new row you can review later — genuinely useful and easy to understand.

**A built-in simple database.** More advanced AI app-building tools include a basic database feature, letting your app remember information properly between visits — worth exploring once you're comfortable with the basics from this course.

## Asking AI to set this up

You can describe the outcome you want without needing to understand the technical implementation: "when someone submits this form, save their name and message somewhere I can review later" — the AI tool will typically suggest or set up a reasonable approach, which you can then ask it to explain in plain language if you want to understand it better.

## A healthy habit: always ask what happened

After setting up any data feature, ask the AI directly: "where exactly is this information being saved, and how do I see it?" — understanding this, even at a basic level, matters more than the specific technical method used.

## Module check next

The next check covers this module's core ideas before you move into publishing your project in Module 4.`,
          },
          {
            title: "Module Check: Building Real Functionality",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's a realistic, simple way to handle a contact form's submissions on a beginner project?",
                questionType: "multiple_choice",
                options: [
                  "It's impossible without advanced coding skills",
                  "Email notifications or a connected spreadsheet are simple, realistic options",
                  "You must build a full custom database from scratch",
                  "Forms can't be added to AI-built websites",
                ],
                correctAnswer: "Email notifications or a connected spreadsheet are simple, realistic options",
              },
              {
                questionText: "For anything storing sensitive or important permanent data, it's wise to get more serious technical help beyond a basic AI-built prototype.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "True",
              },
            ],
          },
        ],
      },
      {
        title: "Publishing, Hosting, and Making It Real",
        lessons: [
          {
            title: "Getting Your Site Online: Domains and Hosting Explained Simply",
            lessonType: "text",
            contentBody: `## The difference between "built" and "live"

A website that only exists inside your AI tool isn't truly finished until it's published somewhere anyone with a link can visit — this is what "hosting" means, and it's a genuinely simple step once you understand it.

## Two things you'll deal with

**Hosting** — the actual place your website's files live and get served from when someone visits. Many AI app-building tools include one-click publishing to their own hosting, which is the simplest starting point.

**A domain name** — the actual web address (like yourbusiness.com) people type to visit your site. You can start with a free address the hosting tool provides, and add a custom domain later once you're ready to invest in one.

## What "publishing" actually looks like

Most AI app-building tools have a clear "publish" or "deploy" button — clicking it takes your project from something only you can see to something anyone with the link can visit, usually within seconds to a couple of minutes.

## A realistic first step

For your first project, use the free hosting and free address your tool provides — there's no need to buy a custom domain until you're confident the project is worth that investment, and it costs you nothing to test with real visitors first.

## What's next

The next lesson covers specific free and low-cost hosting options, since not every AI tool includes hosting the same way.`,
          },
          {
            title: "Free and Low-Cost Hosting Options for Beginners",
            lessonType: "text",
            contentBody: `## You genuinely don't need to spend money to start

For a beginner project, real, reliable hosting is available for free or very cheaply — worth knowing so cost never becomes the reason a project doesn't get published.

## Realistic starting options

**Built-in hosting from your AI app-building tool.** The simplest path — many tools that generate your site can also publish it with one click, often free for basic projects.

**Free static hosting services.** Several reputable hosting providers offer genuinely free hosting for simple websites, with paid upgrades only needed once you have real, significant traffic or need advanced features.

**A custom domain, when you're ready.** Domain names are usually a small yearly cost (often well under a year's worth of a single client payment once you're freelancing) — a reasonable investment once you've validated a project is worth it, not a required first step.

## What to watch out for

Be cautious of any hosting option that asks for a large upfront payment before you've even confirmed your project works and is worth publishing — start free, prove the idea works, then invest.

## This week's step

Publish your current project using free hosting, even if it's not fully finished — seeing something live, with a real shareable link, is a genuine milestone worth reaching early rather than waiting for perfection.`,
          },
          {
            title: "Testing on Real Phones and Fixing Common Problems",
            lessonType: "text",
            contentBody: `## Why this matters especially here

Most visitors to a real website in Zambia and across Africa will view it on a phone, often on a slower connection — testing specifically for this, not just how it looks on your own computer screen, is essential, not optional.

## A simple testing checklist

**Open it on an actual phone**, not just a resized browser window on a computer — real phone behavior (touch, screen size, keyboards) can reveal problems a computer preview won't show.

**Check loading speed on mobile data**, not just fast wifi — a page that loads instantly on wifi can feel painfully slow on a mobile connection, which matters enormously for real usage.

**Try every button and form** on the actual phone — tap targets that are too small, or forms that are hard to fill on a small screen, are common, fixable problems.

**Ask a friend to try it** without explaining anything first — watching someone else get genuinely confused reveals problems you've become blind to from building it yourself.

## Common problems and how to describe them to AI

**"Text is too small on mobile"** — ask AI to make text sizes responsive or increase mobile font sizes specifically.

**"Images load slowly"** — ask AI to optimize or compress images for faster loading.

**"Buttons are hard to tap on a phone"** — ask AI to increase button size and spacing specifically for mobile screens.

## The habit that separates good projects from great ones

Testing on a real phone, with real (even slow) internet, before considering anything "done" is the single habit that most separates amateur-feeling projects from genuinely professional-feeling ones.`,
          },
          {
            title: "Practice: Publish Your Project Live",
            lessonType: "assignment",
            contentBody:
              "Using this module:\n\n1. Publish your project using a free hosting option, and get a real, shareable link.\n2. Open it on an actual phone and test every button, form, and section.\n3. Ask at least one other person to try it without explaining anything first, and note what confused them.\n4. Paste your live link, your testing notes, and at least one fix you made based on real testing.",
          },
        ],
      },
      {
        title: "Turning This Into Income and What's Next",
        lessons: [
          {
            title: "Freelancing as an AI-Assisted Builder",
            lessonType: "text",
            contentBody: `## A real, realistic income opportunity

Small businesses across Zambia and the region need websites and simple apps constantly, and most can't afford a traditional developer's full rate — this is exactly the gap AI-assisted building fills, and it's a genuinely realistic freelance offer today, not a distant future skill.

## Your first offer, kept simple

Don't try to offer "I can build anything" — offer something specific and achievable: "I build simple, professional one-page websites for small businesses, with a contact form and gallery, published and live within a few days."

## Building proof before your first paid client

Use everything from this course to build 2-3 sample projects — even for a fictional business — that you can show a potential client as proof of what you can do, exactly the same portfolio approach used in Ntangiversity's freelancing course, applied here to website building specifically.

## Pricing honestly as a beginner

Price your first few real projects lower than your long-term goal, in exchange for a genuine testimonial and permission to use the finished project in your portfolio — the same honest-pricing approach that applies to any freelance skill.

## Where to find your first client

Your own network is usually fastest — a local business you already know that clearly needs a better online presence is a much easier first conversation than a cold stranger.`,
          },
          {
            title: "Common Mistakes Beginners Make (and How to Avoid Them)",
            lessonType: "text",
            contentBody: `## Mistakes worth knowing about in advance

Learning from common beginner mistakes now saves real frustration later.

## Trying to build everything in one giant prompt

Describing an entire complex project in one massive prompt usually produces a confusing, hard-to-fix result. Build in smaller, specific pieces instead — get one section working well before moving to the next.

## Skipping the planning step

Jumping straight into prompting without a clear plan (from Module 2) is the single most common cause of frustrating, directionless building sessions. The five minutes of planning genuinely pays for itself.

## Never testing on a real phone

A project that only gets tested on a computer screen frequently has real, embarrassing problems on mobile — where most real visitors will actually be.

## Not understanding what was built, even roughly

You don't need to become a programmer, but never asking "explain what this does, in simple terms" leaves you unable to describe your own project confidently to a client, or troubleshoot even small issues yourself.

## Giving up after the first rough result

The first version from any prompt is a starting point, not a verdict on whether AI-assisted building "works" — the real skill, and the real results, come from the iteration covered in Module 2.

## Turning this into a habit

Keep this list nearby for your first few real projects — most beginner frustration traces back to one of these five patterns, and simply knowing them in advance helps you catch and avoid them.`,
          },
          {
            title: "Where to Go From Here: Leveling Up Your Skills",
            lessonType: "text",
            contentBody: `## What you've built by finishing this course

You can now plan a real project properly, generate and refine working code using AI, add real interactive functionality, publish something live, and test it properly on mobile. That's a genuinely complete, real foundation — not a token introduction.

## Realistic next steps

**Build more projects.** Each new project teaches you patterns and prompting instincts that compound — your fifth project will go noticeably faster and smoother than your first.

**Get comfortable reading the code, even a little.** You don't need to become a professional developer, but recognizing basic patterns in the code AI generates makes you faster at describing fixes and changes precisely.

**Explore AI-assisted code editors** (like Cursor) once you're comfortable with the basics — these give you more control for more complex projects, once you're ready for it.

**Keep building for real people**, not just practice projects — a real client or a real friend's business gives you real feedback and real stakes that accelerate learning faster than solo practice alone.

## The bigger picture

Building software used to be a skill locked behind years of specialized training. It genuinely isn't anymore, at least not for the wide range of real, useful projects this course focused on — and that's a real, practical opportunity for anyone willing to put in the practice this course has given you the foundation for.

## Final assessment next

The final assessment checks your understanding across the whole course.`,
          },
          {
            title: "Final Assessment",
            lessonType: "quiz",
            quiz: [
              {
                questionText: "What's the recommended approach to prompting for a complex project?",
                questionType: "multiple_choice",
                options: [
                  "Describe the entire project in one giant prompt",
                  "Build in smaller, specific pieces and refine each one",
                  "Avoid planning and start prompting immediately",
                  "Only test on a computer screen, never a phone",
                ],
                correctAnswer: "Build in smaller, specific pieces and refine each one",
              },
              {
                questionText: "Testing a project on an actual phone before considering it finished is an optional, minor step.",
                questionType: "true_false",
                options: ["True", "False"],
                correctAnswer: "False",
              },
            ],
          },
        ],
      },
    ],
  },
];

export type PublishResult = {
  instructorEmail: string;
  instructorCreated: boolean;
  instructorTemporaryPassword: string | null;
  published: string[];
  deepened: string[];
  skipped: string[];
};

/** Creates one lesson (and its quiz questions, if any) under an existing module. */
async function createLesson(prisma: PrismaClient, moduleId: string, lessonInput: LessonInput, orderIndex: number) {
  const lesson = await prisma.lesson.create({
    data: {
      moduleId,
      title: lessonInput.title,
      lessonType: lessonInput.lessonType,
      contentBody: lessonInput.contentBody,
      isPreviewable: lessonInput.isPreviewable ?? false,
      orderIndex,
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

/**
 * Publishes every course in LAUNCH_COURSES, safe to run repeatedly:
 *
 * - A course that doesn't exist yet (matched by slug) is created in full.
 * - A course that already exists is left alone at the course level (title,
 *   price, description aren't touched — those may have been edited by an
 *   admin since launch) but is checked module-by-module and lesson-by-lesson:
 *   any module whose title isn't yet in the database is added, and within an
 *   existing module, any lesson whose title isn't yet there is added too.
 *   This is what makes it possible to deepen an already-published course —
 *   add new modules/lessons to its entry in LAUNCH_COURSES above and re-run
 *   this from /admin/settings — without ever duplicating what's already live.
 *   When anything is actually added to an existing course, its
 *   totalDurationMinutes is updated to match the new total in LAUNCH_COURSES.
 */
export async function publishLaunchContent(prisma: PrismaClient): Promise<PublishResult> {
  const email = "team@ntangiversity.com";
  let instructor = await prisma.user.findUnique({ where: { email } });
  let instructorCreated = false;
  let instructorTemporaryPassword: string | null = null;

  if (!instructor) {
    const password = randomPassword();
    instructorTemporaryPassword = password;
    const passwordHash = await bcrypt.hash(password, 10);
    instructor = await prisma.user.create({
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
    instructorCreated = true;
  }

  const published: string[] = [];
  const deepened: string[] = [];
  const skipped: string[] = [];

  for (const courseInput of LAUNCH_COURSES) {
    const existing = await prisma.course.findUnique({ where: { slug: courseInput.slug } });

    if (!existing) {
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
          await createLesson(prisma, module.id, moduleInput.lessons[li], li);
        }
      }

      published.push(courseInput.title);
      continue;
    }

    // Course already exists — only add modules/lessons that aren't there
    // yet, matched by title. Nothing about the course row itself (price,
    // description, etc.) is touched here.
    const existingModules = await prisma.module.findMany({
      where: { courseId: existing.id },
      include: { lessons: true },
      orderBy: { orderIndex: "asc" },
    });
    const existingModuleByTitle = new Map(existingModules.map((m) => [m.title, m]));
    let nextModuleOrderIndex = existingModules.length;
    let addedAnything = false;

    for (const moduleInput of courseInput.modules) {
      const existingModule = existingModuleByTitle.get(moduleInput.title);

      if (!existingModule) {
        const module = await prisma.module.create({
          data: { courseId: existing.id, title: moduleInput.title, orderIndex: nextModuleOrderIndex++ },
        });
        for (let li = 0; li < moduleInput.lessons.length; li++) {
          await createLesson(prisma, module.id, moduleInput.lessons[li], li);
        }
        addedAnything = true;
        continue;
      }

      const existingLessonTitles = new Set(existingModule.lessons.map((l) => l.title));
      const newLessons = moduleInput.lessons.filter((l) => !existingLessonTitles.has(l.title));
      if (newLessons.length === 0) continue;

      let nextLessonOrderIndex = existingModule.lessons.length;
      for (const lessonInput of newLessons) {
        await createLesson(prisma, existingModule.id, lessonInput, nextLessonOrderIndex++);
      }
      addedAnything = true;
    }

    if (addedAnything) {
      await prisma.course.update({
        where: { id: existing.id },
        data: { totalDurationMinutes: courseInput.totalDurationMinutes },
      });
      deepened.push(courseInput.title);
    } else {
      skipped.push(courseInput.title);
    }
  }

  return { instructorEmail: email, instructorCreated, instructorTemporaryPassword, published, deepened, skipped };
}
