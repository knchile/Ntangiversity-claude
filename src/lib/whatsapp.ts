/**
 * WhatsApp Cloud API client (direct with Meta, no BSP/reseller markup).
 * Docs: https://developers.facebook.com/docs/whatsapp/cloud-api
 *
 * Sends real-time notifications (payment receipts, certificates, course
 * approvals, etc.) that used to only write to notifications_log with
 * status "logged_only". Free-form text messages like these are only
 * deliverable within 24 hours of the recipient's last message to us
 * (Meta's "customer service window"); outside that window Meta requires
 * a pre-approved message template instead — sendWhatsappText below does
 * NOT handle templates, only free-form replies within that window.
 */
import { normalizeZambianMsisdn } from "@/lib/phone";

const GRAPH_API_VERSION = "v21.0";

function apiBase() {
  return `https://graph.facebook.com/${GRAPH_API_VERSION}`;
}

export function isWhatsappConfigured() {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export class WhatsappError extends Error {}

export type WhatsappSendResult = {
  ok: boolean;
  httpStatus: number;
  raw: unknown;
};

export async function sendWhatsappText(params: { to: string; body: string }): Promise<WhatsappSendResult> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    throw new WhatsappError("WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID are not configured.");
  }

  const to = normalizeZambianMsisdn(params.to);
  try {
    const res = await fetch(`${apiBase()}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: params.body },
      }),
    });
    const raw = await res.json().catch(() => null);
    console.log("WhatsApp sendWhatsappText", { httpStatus: res.status, to, raw });
    return { ok: res.ok, httpStatus: res.status, raw };
  } catch (err) {
    console.error("WhatsApp sendWhatsappText threw", err);
    return { ok: false, httpStatus: 0, raw: { error: err instanceof Error ? err.message : String(err) } };
  }
}
