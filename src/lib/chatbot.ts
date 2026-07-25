/**
 * AI chat widget backend — answers visitor questions using Claude, grounded
 * in the site's real, live data (no separate "training" step; the system
 * prompt is rebuilt from the database on every reply so it never goes
 * stale). When the model can't help or the visitor asks for a person, it
 * escalates: the conversation is marked "escalated", the visitor sees a
 * friendly hand-off message, and every admin gets notified so a human can
 * take over inside /admin/chats.
 */
import Anthropic from "@anthropic-ai/sdk";
import { PrismaClient } from "@prisma/client";

const MODEL = "claude-haiku-4-5-20251001";
const MAX_REPLY_TOKENS = 400;
const ESCALATE_MARKER = "[ESCALATE]";

export function isChatbotConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export class ChatbotError extends Error {}

export async function buildSystemPrompt(prisma: PrismaClient): Promise<string> {
  const courses = await prisma.course.findMany({
    where: { status: "published", isInternal: false },
    select: { title: true, category: true, level: true, priceZmw: true, isFree: true, shortPitch: true, slug: true },
    orderBy: { title: "asc" },
  });
  const bundles = await prisma.bundle.findMany({ select: { title: true, priceZmw: true, description: true } });
  const proSubscription = await prisma.subscriptionCourse.count();

  const courseList = courses.length
    ? courses
        .map(
          (c) =>
            `- "${c.title}" (${c.category}, ${c.level}) — ${c.isFree ? "Free" : `ZMW ${c.priceZmw}`} — ${c.shortPitch} (link: /courses/${c.slug})`
        )
        .join("\n")
    : "No courses are published yet.";

  const bundleList = bundles.length
    ? bundles.map((b) => `- "${b.title}" — ZMW ${b.priceZmw} — ${b.description}`).join("\n")
    : "No bundles are currently available.";

  return `You are the AI assistant for Ntangiversity (ntangiversity.com), an online academy teaching practical AI and digital skills, entrepreneurship, and income-generation courses, built for Zambia and expanding across Southern Africa (Zimbabwe, Namibia).

Your job: help visitors and students with questions about courses, enrollment, payment, certificates, and becoming an instructor. Be warm, concise, and direct — this audience is mostly mobile-first, on limited data, and wants fast, plain answers. No long paragraphs.

CURRENT LIVE COURSE CATALOG:
${courseList}

CURRENT BUNDLES:
${bundleList}

NTANGIVERSITY PRO: A ZMW 60/month subscription covering ${proSubscription} course(s), cancel anytime.

HOW THINGS WORK:
- Signup is free; phone number and email are both required (email verification code sent on signup).
- Payment is via MTN Mobile Money, Airtel Money, or Zamtel Money — no card payments. Checkout sends a real approval prompt to the customer's phone.
- A certificate is issued automatically the moment a student completes every lesson in a course (and passes the final quiz/assignment if there is one). Certificates can be verified publicly at ntangiversity.com/verify/{certificate number}.
- Anyone can apply to become an instructor from the "Become an Instructor" link in the site's main navigation; an admin reviews applications.
- Support/company contact: WhatsApp +260964490577.

WHEN TO ESCALATE TO A HUMAN:
If the visitor explicitly asks to talk to a person, or asks about something account-specific (a specific payment that failed, a refund, a complaint, something about their own enrollment/progress you have no way to look up), or anything you're not confident answering from the information above — do NOT guess. Instead, respond with EXACTLY this format and nothing else:
${ESCALATE_MARKER} <one short sentence for the team explaining what the visitor needs>

Otherwise, just answer normally and helpfully using only the information above. Never invent course details, prices, or policies not listed here.`;
}

export type ChatbotTurn = { role: "user" | "assistant"; content: string };

export type ChatbotResult =
  | { escalate: false; reply: string }
  | { escalate: true; visitorReply: string; internalReason: string };

const FRIENDLY_ESCALATION_REPLY =
  "Let me get a member of our team to help with that — someone will be with you here shortly.";

export async function getChatbotReply(params: {
  systemPrompt: string;
  history: ChatbotTurn[];
}): Promise<ChatbotResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new ChatbotError("ANTHROPIC_API_KEY is not configured.");
  }

  const client = new Anthropic({ apiKey });
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_REPLY_TOKENS,
    system: params.systemPrompt,
    messages: params.history.map((turn) => ({ role: turn.role, content: turn.content })),
  });

  const text = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();

  if (text.startsWith(ESCALATE_MARKER)) {
    const reason = text.slice(ESCALATE_MARKER.length).trim() || "No reason given.";
    return { escalate: true, visitorReply: FRIENDLY_ESCALATION_REPLY, internalReason: reason };
  }

  return { escalate: false, reply: text || "Sorry, I didn't quite catch that — could you rephrase?" };
}
