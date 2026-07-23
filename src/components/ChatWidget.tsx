"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ensureConversationAction, getMessagesAction, sendVisitorMessageAction, type ChatMessageView } from "@/actions/chat";

const POLL_MS = 3000;

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [status, setStatus] = useState("bot");
  const [messages, setMessages] = useState<ChatMessageView[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || started) return;
    setStarted(true);
    ensureConversationAction().then((state) => {
      setConversationId(state.conversationId);
      setStatus(state.status);
      setMessages(state.messages);
    });
  }, [open, started]);

  useEffect(() => {
    if (!open || !conversationId) return;
    const interval = setInterval(() => {
      getMessagesAction(conversationId).then((state) => {
        setStatus(state.status);
        setMessages(state.messages);
      });
    }, POLL_MS);
    return () => clearInterval(interval);
  }, [open, conversationId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  if (pathname?.startsWith("/admin")) return null;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!conversationId || !draft.trim() || sending) return;
    const text = draft;
    setDraft("");
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { id: `optimistic-${Date.now()}`, role: "visitor", body: text, createdAt: new Date().toISOString() },
    ]);
    try {
      const state = await sendVisitorMessageAction(conversationId, text);
      setStatus(state.status);
      setMessages(state.messages);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open && (
        <div className="mb-3 w-[320px] max-w-[calc(100vw-2rem)] h-[440px] flex flex-col rounded-lg border border-[var(--line-strong)] bg-[var(--paper-raised)] shadow-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--paper-sunk)] flex items-center justify-between">
            <span className="font-display font-bold text-sm">Chat with Ntangiversity</span>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="text-[var(--ink-soft)] text-lg leading-none">
              &times;
            </button>
          </div>

          {status === "escalated" && (
            <div className="px-3 py-1.5 text-xs bg-[var(--copper-soft)] text-[var(--copper-strong)] text-center">
              Connecting you with our team...
            </div>
          )}
          {status === "human_active" && (
            <div className="px-3 py-1.5 text-xs bg-[var(--pine-soft)] text-[var(--pine)] text-center">
              A team member has joined this conversation.
            </div>
          )}

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
            {messages.length === 0 && (
              <p className="text-xs text-[var(--ink-soft)] text-center mt-8">
                Ask about courses, payment, or anything else — we're happy to help.
              </p>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "visitor" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded px-3 py-2 text-sm ${
                    m.role === "visitor"
                      ? "bg-[var(--copper)] text-white"
                      : m.role === "admin"
                        ? "bg-[var(--pine-soft)] text-[var(--ink)]"
                        : "bg-[var(--paper-sunk)] text-[var(--ink)]"
                  }`}
                >
                  {m.body}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSend} className="border-t border-[var(--line)] p-2 flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] disabled:opacity-50 text-white font-semibold rounded px-3 py-2 text-sm"
            >
              Send
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Open chat"}
        className="w-14 h-14 rounded-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white shadow-lg flex items-center justify-center text-2xl"
      >
        {open ? "✕" : "\u{1F4AC}"}
      </button>
    </div>
  );
}
