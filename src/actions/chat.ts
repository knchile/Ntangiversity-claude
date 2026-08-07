"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { buildSystemPrompt, getChatbotReply, isChatbotConfigured } from "@/lib/chatbot";
import { notifyAdmins } from "@/lib/notify";

const COOKIE_NAME = "ntv_chat_id";
const MAX_MESSAGE_LENGTH = 2000;
const MAX_CONVERSATION_MESSAGES = 40;
const MIN_MS_BETWEEN_MESSAGES = 1200;

export type ChatMessageView = { id: string; role: string; body: string; createdAt: string };
export type ChatStateView = { conversationId: string; status: string; messages: ChatMessageView[] };

function toView(m: { id: string; role: string; body: string; createdAt: Date }): ChatMessageView {
  return { id: m.id, role: m.role, body: m.body, createdAt: m.createdAt.toISOString() };
}

async function loadState(conversationId: string): Promise<ChatStateView> {
  const conversation = await prisma.chatConversation.findUniqueOrThrow({ where: { id: conversationId } });
  const messages = await prisma.chatMessage.findMany({
    where: { conversationId, role: { not: "system" } },
    orderBy: { createdAt: "asc" },
  });
  return { conversationId, status: conversation.status, messages: messages.map(toView) };
}

/** Visitor-side: creates (or resumes) the visitor's own conversation, identified by a long-lived cookie. */
export async function ensureConversationAction(): Promise<ChatStateView> {
  const jar = cookies();
  let visitorId = jar.get(COOKIE_NAME)?.value;
  if (!visitorId) {
    visitorId = crypto.randomUUID();
    jar.set(COOKIE_NAME, visitorId, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 180, path: "/" });
  }

  const user = await getCurrentUser();

  let conversation = await prisma.chatConversation.findFirst({
    where: { visitorId, status: { not: "closed" } },
    orderBy: { createdAt: "desc" },
  });

  if (!conversation) {
    conversation = await prisma.chatConversation.create({ data: { visitorId, userId: user?.id } });
  } else if (user && !conversation.userId) {
    conversation = await prisma.chatConversation.update({ where: { id: conversation.id }, data: { userId: user.id } });
  }

  return loadState(conversation.id);
}

async function assertVisitorOwnsConversation(conversationId: string) {
  const jar = cookies();
  const visitorId = jar.get(COOKIE_NAME)?.value;
  const user = await getCurrentUser();
  const conversation = await prisma.chatConversation.findUnique({ where: { id: conversationId } });
  if (!conversation) throw new Error("Conversation not found.");
  const owns = (visitorId && conversation.visitorId === visitorId) || (user && conversation.userId === user.id);
  if (!owns) throw new Error("Not your conversation.");
  return conversation;
}

/** Visitor-side: polls for new messages (including the admin's replies once escalated). */
export async function getMessagesAction(conversationId: string): Promise<ChatStateView> {
  await assertVisitorOwnsConversation(conversationId);
  return loadState(conversationId);
}

async function escalate(conversationId: string, internalReason: string, visitorReply: string) {
  await prisma.chatConversation.update({ where: { id: conversationId }, data: { status: "escalated" } });
  await prisma.chatMessage.create({ data: { conversationId, role: "system", body: internalReason } });
  await prisma.chatMessage.create({ data: { conversationId, role: "bot", body: visitorReply } });
  await notifyAdmins({
    templateName: "chat_escalated",
    body: `A visitor needs help in live chat: ${internalReason}`,
    linkUrl: `/admin/chats/${conversationId}`,
  });
}

/** Visitor-side: sends a message, gets a bot reply (or hands off to a human) as needed. */
export async function sendVisitorMessageAction(conversationId: string, rawText: string): Promise<ChatStateView> {
  const conversation = await assertVisitorOwnsConversation(conversationId);

  const text = rawText.trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!text) return loadState(conversationId);

  const lastVisitorMessage = await prisma.chatMessage.findFirst({
    where: { conversationId, role: "visitor" },
    orderBy: { createdAt: "desc" },
  });
  if (lastVisitorMessage && Date.now() - lastVisitorMessage.createdAt.getTime() < MIN_MS_BETWEEN_MESSAGES) {
    return loadState(conversationId); // drop rapid-fire duplicate sends
  }

  await prisma.chatMessage.create({ data: { conversationId, role: "visitor", body: text } });
  await prisma.chatConversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });

  // A human is already handling this, or it's already been flagged — don't
  // let the bot jump back in; the polling loop will surface the admin's reply.
  // The visitor's *first* message after a hand-off already notified admins
  // via escalate() below — but every message after that went completely
  // unnotified, so an admin who stepped away had no way to know the visitor
  // kept talking. Re-notify on every follow-up while a human is expected,
  // so admins can genuinely "get back to them" instead of only catching the
  // very first message.
  if (conversation.status === "human_active" || conversation.status === "escalated") {
    await notifyAdmins({
      templateName: "chat_followup",
      body: "A visitor sent a new message in an active live chat.",
      linkUrl: `/admin/chats/${conversationId}`,
    });
    return loadState(conversationId);
  }

  if (!isChatbotConfigured()) {
    await prisma.chatMessage.create({
      data: {
        conversationId,
        role: "bot",
        body: "Live chat isn't set up yet — please reach us on WhatsApp at +260964490577 instead.",
      },
    });
    return loadState(conversationId);
  }

  const totalMessages = await prisma.chatMessage.count({ where: { conversationId } });
  if (totalMessages >= MAX_CONVERSATION_MESSAGES) {
    await escalate(
      conversationId,
      "Conversation reached its length limit.",
      "Let's bring in a member of our team for the rest of this — someone will be with you here shortly."
    );
    return loadState(conversationId);
  }

  const history = await prisma.chatMessage.findMany({
    where: { conversationId, role: { in: ["visitor", "bot"] } },
    orderBy: { createdAt: "asc" },
  });
  const turns = history.map((m) => ({
    role: (m.role === "visitor" ? "user" : "assistant") as "user" | "assistant",
    content: m.body,
  }));

  try {
    const systemPrompt = await buildSystemPrompt(prisma);
    const result = await getChatbotReply({ systemPrompt, history: turns });
    if (result.escalate) {
      await escalate(conversationId, result.internalReason, result.visitorReply);
    } else {
      await prisma.chatMessage.create({ data: { conversationId, role: "bot", body: result.reply } });
    }
  } catch (err) {
    console.error("chatbot reply failed", err);
    await prisma.chatMessage.create({
      data: {
        conversationId,
        role: "bot",
        body: "Sorry, I'm having trouble right now — try again in a moment, or reach us on WhatsApp at +260964490577.",
      },
    });
  }

  return loadState(conversationId);
}

/** Admin-side: reply directly, taking the conversation over from the bot. */
export async function sendAdminReplyAction(formData: FormData) {
  await requireAdmin();
  const conversationId = String(formData.get("conversationId") ?? "");
  const text = String(formData.get("message") ?? "").trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!conversationId || !text) return;

  await prisma.chatMessage.create({ data: { conversationId, role: "admin", body: text } });
  await prisma.chatConversation.update({ where: { id: conversationId }, data: { status: "human_active" } });
}

/** Admin-side: marks a conversation closed — the visitor's widget starts a fresh one next time. */
export async function closeConversationAction(formData: FormData) {
  await requireAdmin();
  const conversationId = String(formData.get("conversationId") ?? "");
  if (!conversationId) return;
  await prisma.chatConversation.update({ where: { id: conversationId }, data: { status: "closed" } });
}
