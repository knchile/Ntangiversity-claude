import { prisma } from "@/lib/db";
import { isWhatsappConfigured, sendWhatsappText } from "@/lib/whatsapp";

const SITE_URL = "https://www.ntangiversity.com";

/**
 * Every trigger point in the blueprint (Section 13) calls this so the
 * notifications_log table and trigger wiring are real and testable
 * regardless of whether a real messaging provider is connected. When
 * WHATSAPP_ACCESS_TOKEN/WHATSAPP_PHONE_NUMBER_ID are configured, WhatsApp
 * notifications are actually sent (best-effort — a send failure still
 * logs the notification, it just gets marked "failed" instead of "sent").
 * SMS/email-preferred users still only get the in-app + logged record for
 * now, same as before.
 */
export async function notify(params: {
  userId: string;
  templateName: string;
  body: string;
  linkUrl?: string;
  preferWhatsapp?: boolean;
}) {
  const user = await prisma.user.findUnique({ where: { id: params.userId } });
  const channel = user?.whatsappOptIn ? "whatsapp" : user?.email ? "email" : "sms";

  let status = "logged_only";
  if (channel === "whatsapp" && user?.phone && isWhatsappConfigured()) {
    const link = params.linkUrl ? `\n\n${SITE_URL}${params.linkUrl}` : "";
    try {
      const result = await sendWhatsappText({ to: user.phone, body: `${params.body}${link}` });
      status = result.ok ? "sent" : "failed";
    } catch (err) {
      console.error("notify: WhatsApp send failed", err);
      status = "failed";
    }
  }

  return prisma.notificationLog.create({
    data: {
      userId: params.userId,
      channel,
      templateName: params.templateName,
      body: params.body,
      linkUrl: params.linkUrl,
      status,
    },
  });
}

/** Sends the same notification to every admin account — e.g. "a new student signed up". */
export async function notifyAdmins(params: { templateName: string; body: string; linkUrl?: string }) {
  const admins = await prisma.user.findMany({ where: { role: "admin" } });
  for (const admin of admins) {
    await notify({ userId: admin.id, templateName: params.templateName, body: params.body, linkUrl: params.linkUrl });
  }
}
