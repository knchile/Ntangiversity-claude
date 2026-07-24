import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { markAllReadAction } from "@/actions/notifications";
import { isWhatsappConfigured } from "@/lib/whatsapp";
import { formatDateTime } from "@/lib/format";

const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp",
  sms: "SMS",
  email: "Email",
  in_app: "In-app",
};

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const notifications = await prisma.notificationLog.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="max-w-lg mx-auto px-4 py-10 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-3xl">Notifications</h1>
        <form action={markAllReadAction}>
          <button className="text-sm font-medium text-[var(--copper-strong)]">Mark all read</button>
        </form>
      </div>

      <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
        {isWhatsappConfigured()
          ? "Sent via WhatsApp when possible, and always logged here too — check WhatsApp for the real message."
          : "Delivered via WhatsApp where possible — WhatsApp delivery is logged here as a stand-in until a real messaging provider is connected (see the README)."}
      </div>

      {notifications.length === 0 ? (
        <p className="text-sm text-[var(--ink-soft)]">Nothing yet.</p>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`border rounded p-4 text-sm ${
                n.readAt ? "border-[var(--line)] bg-[var(--paper-raised)]" : "border-[var(--copper)] bg-[var(--copper-soft)]"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-xs uppercase text-[var(--slate)]">{CHANNEL_LABEL[n.channel]}</span>
                <span className="font-mono text-xs text-[var(--slate)]">{formatDateTime(n.createdAt)}</span>
              </div>
              <p>{n.body}</p>
              {n.linkUrl && (
                <Link href={n.linkUrl} className="text-xs font-semibold text-[var(--copper-strong)] mt-1 inline-block">
                  Open →
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
