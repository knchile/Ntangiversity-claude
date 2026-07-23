import { prisma } from "@/lib/db";

/**
 * Stand-in for WhatsApp Business API / SMS gateway delivery.
 * Every trigger point in the blueprint (Section 13) calls this so the
 * notifications_log table and trigger wiring are real and testable now —
 * only the outbound provider call is stubbed until a WhatsApp Business API
 * or SMS aggregator account is connected. Swapping "logged_only" for an
 * actual send is the only change needed later.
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

  return prisma.notificationLog.create({
    data: {
      userId: params.userId,
      channel,
      templateName: params.templateName,
      body: params.body,
      linkUrl: params.linkUrl,
      status: "logged_only",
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
