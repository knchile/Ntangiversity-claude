import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

const STATUS_LABEL: Record<string, string> = {
  bot: "Bot handling",
  escalated: "Needs you",
  human_active: "You're in",
  closed: "Closed",
};

export const dynamic = "force-dynamic";

export default async function AdminChatsPage() {
  const conversations = await prisma.chatConversation.findMany({
    where: { status: { not: "closed" } },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: {
      user: { select: { fullName: true, phone: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, where: { role: { not: "system" } } },
    },
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="font-display font-bold text-3xl">Live chats</h1>
      <p className="text-[var(--ink-soft)]">
        Conversations the AI assistant is handling or has handed off to you. Closed conversations aren't shown here.
      </p>

      {conversations.length === 0 ? (
        <p className="text-sm text-[var(--ink-soft)]">No open conversations right now.</p>
      ) : (
        <div className="space-y-2">
          {conversations.map((c) => (
            <Link
              key={c.id}
              href={`/admin/chats/${c.id}`}
              className="block border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-4 hover:bg-[var(--paper-sunk)]"
            >
              <div className="flex items-center justify-between gap-3 mb-1">
                <span className="font-semibold text-sm">{c.user?.fullName ?? "Anonymous visitor"}</span>
                <span
                  className={`text-xs font-mono uppercase ${
                    c.status === "escalated" ? "text-[var(--crit)]" : c.status === "human_active" ? "text-[var(--good)]" : "text-[var(--slate)]"
                  }`}
                >
                  {STATUS_LABEL[c.status] ?? c.status}
                </span>
              </div>
              <p className="text-sm text-[var(--ink-soft)] line-clamp-1">
                {c.messages[0]?.body ?? "No messages yet."}
              </p>
              <p className="text-xs text-[var(--slate)] font-mono mt-1">{formatDateTime(c.updatedAt)}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
