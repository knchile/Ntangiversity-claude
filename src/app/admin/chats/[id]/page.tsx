import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { sendAdminReplyAction, closeConversationAction } from "@/actions/chat";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function AdminChatDetailPage({ params }: { params: { id: string } }) {
  const conversation = await prisma.chatConversation.findUnique({
    where: { id: params.id },
    include: { user: { select: { fullName: true, phone: true, email: true } } },
  });
  if (!conversation) notFound();

  const messages = await prisma.chatMessage.findMany({
    where: { conversationId: params.id },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-4">
      {conversation!.status !== "closed" && <AutoRefresh intervalMs={5000} />}

      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl">
            {conversation!.user?.fullName ?? "Anonymous visitor"}
          </h1>
          {conversation!.user && (
            <p className="text-sm text-[var(--ink-soft)]">
              {conversation!.user.phone} · {conversation!.user.email}
            </p>
          )}
        </div>
        {conversation!.status !== "closed" && (
          <form action={closeConversationAction}>
            <input type="hidden" name="conversationId" value={conversation!.id} />
            <button className="text-xs font-semibold text-[var(--crit)]">Close conversation</button>
          </form>
        )}
      </div>

      <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 space-y-3 max-h-[60vh] overflow-y-auto">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "visitor" ? "justify-start" : "justify-end"}`}>
            <div
              className={`max-w-[80%] rounded px-3 py-2 text-sm ${
                m.role === "visitor"
                  ? "bg-[var(--paper-sunk)]"
                  : m.role === "system"
                    ? "bg-[var(--copper-soft)] text-[var(--copper-strong)] italic"
                    : m.role === "admin"
                      ? "bg-[var(--pine)] text-white"
                      : "bg-[var(--paper-sunk)] text-[var(--ink-soft)]"
              }`}
            >
              <div className="text-[0.65rem] uppercase font-mono opacity-70 mb-0.5">
                {m.role === "visitor" ? "Visitor" : m.role === "system" ? "Internal note" : m.role === "admin" ? "You" : "Bot"}
              </div>
              {m.body}
            </div>
          </div>
        ))}
      </div>

      {conversation!.status === "closed" ? (
        <p className="text-sm text-[var(--ink-soft)]">This conversation is closed.</p>
      ) : (
        <form action={sendAdminReplyAction} className="flex gap-2">
          <input type="hidden" name="conversationId" value={conversation!.id} />
          <input
            name="message"
            required
            placeholder="Type your reply..."
            className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm"
          />
          <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
            Send
          </button>
        </form>
      )}
    </div>
  );
}
