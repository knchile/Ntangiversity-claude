/**
 * WhatsApp Cloud API webhook. Meta requires this endpoint to exist and
 * pass its verification handshake before it'll let you configure the
 * webhook in the Meta App dashboard — even though today this app only
 * sends outbound notifications and doesn't act on inbound messages yet.
 * Configure this URL (https://www.ntangiversity.com/api/webhooks/whatsapp)
 * as the Callback URL under WhatsApp > Configuration in your Meta App,
 * with Verify Token matching WHATSAPP_VERIFY_TOKEN below.
 */
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("hub.mode");
  const token = req.nextUrl.searchParams.get("hub.verify_token");
  const challenge = req.nextUrl.searchParams.get("hub.challenge");

  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (mode === "subscribe" && expected && token === expected) {
    return new NextResponse(challenge ?? "", { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  // Inbound messages / delivery statuses aren't acted on yet — this is a
  // separate channel from the on-site AI chat widget. Logged so real
  // traffic is visible in Vercel's logs if/when two-way WhatsApp is built.
  console.log("WhatsApp webhook event", JSON.stringify(body));
  return NextResponse.json({ ok: true });
}
