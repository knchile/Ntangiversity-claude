/**
 * Astragate collection callback endpoint. Configure this URL (see
 * .env.example / README) in the Astragate Merchant Portal as the Collection
 * callback URL.
 *
 * Astragate's documented callback payload is NOT signed — no HMAC, no
 * shared secret in the request. That means this handler cannot trust the
 * callback body on its own; anyone who learns this URL could POST a fake
 * "success" payload. So the callback body is only ever used to learn which
 * correlatorId to look up — the actual status that gets acted on always
 * comes from an authenticated call back to Astragate's own status endpoint
 * (fetchTransactionStatus, using our bearer token), never from the request
 * body.
 */
import { NextRequest, NextResponse } from "next/server";
import { fetchTransactionStatus, isAstragateConfigured } from "@/lib/astragate";
import { findPaymentByReference, finalizeSuccessfulPayment, markPaymentFailed } from "@/lib/paymentFinalize";

export async function POST(req: NextRequest) {
  if (!isAstragateConfigured()) {
    return NextResponse.json({ error: "Astragate not configured" }, { status: 503 });
  }

  const body = await req.json().catch(() => null);
  const correlatorId = String(
    (body as Record<string, unknown> | null)?.correlatorId ??
      (body as Record<string, unknown> | null)?.correlator_id ??
      ""
  );
  if (!correlatorId) {
    return NextResponse.json({ error: "Missing correlatorId" }, { status: 400 });
  }

  const payment = await findPaymentByReference(correlatorId);
  if (!payment) {
    // Not one of ours (or already deleted) — acknowledge so the provider
    // stops retrying, there's nothing further to do.
    return NextResponse.json({ ok: true, note: "unknown correlatorId" });
  }

  // Never trust body.statusCode / body.statusDescription — always re-verify.
  const confirmed = await fetchTransactionStatus(correlatorId);

  if (confirmed.status === "successful") {
    const result = await finalizeSuccessfulPayment(payment.id);
    return NextResponse.json({ ok: true, status: "successful", result: result.kind });
  }
  if (confirmed.status === "failed") {
    await markPaymentFailed(payment.id);
    return NextResponse.json({ ok: true, status: "failed" });
  }

  // Still pending per Astragate's own status endpoint — leave the payment
  // alone; a later callback or status poll will resolve it.
  return NextResponse.json({ ok: true, status: "pending" });
}
