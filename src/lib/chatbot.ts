/**
 * AI chat widget backend — answers visitor questions using Gemini, grounded
 * in the site's real, live data (no separate "training" step; the system
 * prompt is rebuilt from the database on every reply so it never goes
 * stale). When the model can't help or the visitor asks for a person, it
 * escalates: the conversation is marked "escalated", the visitor sees a
 * friendly hand-off message, and every admin gets notified so a human can
 * take over inside /admin/chats.
 *
 * Uses Gemini's REST API directly via fetch rather than the @google/genai
 * SDK — matches the pattern already used for the other external API
 * integrations in this codebase (Astragate, Brevo, WhatsApp), and it's a
 * plain JSON POST, so a dependency isn't needed just for this.
 */
import { PrismaClient } from "@prisma/client";

// Gemini's model lineup moves fast — this exact model was confirmed
// working directly against the API, but if it ever starts 404ing, Google's
// error response names the current replacement (e.g. "this model is no
// longer available to new users, use models/<replacement>"); swap it in
// here.
const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const MAX_REPLY_TOKENS = 400;
const ESCALATE_MARKER = "[ESCALATE]";

export function isChatbotConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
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

Reply in plain text only — no markdown. The chat widget displays your reply as-is with no formatting, so **bold**, [links](url), and \`code\` syntax would show up to the visitor as literal asterisks, brackets, and backticks instead of being rendered. Write course names in quotes and just state URLs plainly if you need to reference one.

CURRENT LIVE COURSE CATALOG:
${courseList}

CURRENT BUNDLES:
${bundleList}

NTANGIVERSITY PRO: ZMW 500/month (new subscribers get 25% off — ZMW 375/month, locked in for as long as they stay subscribed) or ZMW 5,000/year, covering ${proSubscription} course(s). Cancel anytime.

HOW THINGS WORK:
- Signup is free; phone number and email are both required (no email verification step — accounts are active immediately).
- Payment is via MTN Mobile Money, Airtel Money, Zamtel Money, or Visa/Mastercard. Mobile money sends a real approval prompt to the customer's phone; card payments happen on a secure page — we never see or store card numbers.
- A certificate is issued automatically the moment a student completes every lesson in a course (and passes the final quiz/assignment if there is one). Certificates can be verified publicly at ntangiversity.com/verify/{certificate number}.
- Anyone can apply to become an instructor from the "Become an Instructor" link in the site's main navigation; an admin reviews applications.
- Support/community: WhatsApp — https://chat.whatsapp.com/Kw8gJHzWAp521pTfmxcjft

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
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ChatbotError("GEMINI_API_KEY is not configured.");
  }

  const res = await fetch(`${GEMINI_API_BASE}/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: params.systemPrompt }] },
      // Gemini calls the assistant's role "model", not "assistant" —
      // ChatbotTurn keeps "assistant" since that's what the rest of this
      // app's chat history is built around, so it's translated here at
      // the one place that actually talks to Gemini.
      contents: params.history.map((turn) => ({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: turn.content }],
      })),
      generationConfig: { maxOutputTokens: MAX_REPLY_TOKENS },
    }),
  });

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    // Always logged — a raw error body from Gemini (e.g. a deprecated
    // model name, per the comment above) is the only way to see what
    // actually went wrong after the fact.
    console.error("Gemini chatbot request failed", { httpStatus: res.status, body });
    throw new ChatbotError(`Gemini request failed (${res.status}): ${JSON.stringify(body)}`);
  }

  const candidate = (body as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)
    ?.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (text.startsWith(ESCALATE_MARKER)) {
    const reason = text.slice(ESCALATE_MARKER.length).trim() || "No reason given.";
    return { escalate: true, visitorReply: FRIENDLY_ESCALATION_REPLY, internalReason: reason };
  }

  return { escalate: false, reply: text || "Sorry, I didn't quite catch that — could you rephrase?" };
}
