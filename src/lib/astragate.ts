/**
 * Astragate payment gateway client (mobile money collections in ZMW).
 * Docs: https://docs.astragate.africa (merchant-portal-gated, not publicly
 * fetchable — this client is built from doc text the account owner copied
 * directly from their logged-in session).
 *
 * IMPORTANT — no webhook signing: Astragate's documented callback payload
 * carries no signature/HMAC/secret. Anyone who discovers a callback URL
 * could POST a fake "success" body. Because of that, the webhook handler
 * (src/app/api/webhooks/astragate/route.ts) treats an incoming callback as
 * nothing more than a hint to re-check — it always calls fetchTransactionStatus
 * itself, authenticated with our own bearer token, before treating any
 * payment as settled. Never trust the callback body's status fields alone.
 *
 * Status codes are confirmed from the full API reference (section 8,
 * "Transaction Status Codes") — the real numeric code lives nested under
 * `data.statusCode` in both the Initiate Collection and Fetch Transaction
 * Status responses, e.g. `{ success: true, statusCode: 200, data: {
 * statusCode: 4001, statusDescription: "..." } }`. The top-level
 * `statusCode`/`message` are just the HTTP-style envelope, not the
 * transaction's real state — an earlier version of this file mistakenly
 * read those instead of `data.statusCode`, which meant a real successful
 * payment would never be recognized as such.
 */
import { normalizeZambianMsisdn } from "@/lib/phone";

const SANDBOX_AUTH_BASE = "https://auth.dev.astragate.africa";
const SANDBOX_API_BASE = "https://api.dev.astragate.africa";
const PRODUCTION_AUTH_BASE = "https://auth.astragate.africa";
const PRODUCTION_API_BASE = "https://api.astragate.africa";

function authBase() {
  return process.env.ASTRAGATE_ENV === "production" ? PRODUCTION_AUTH_BASE : SANDBOX_AUTH_BASE;
}
function apiBase() {
  return process.env.ASTRAGATE_ENV === "production" ? PRODUCTION_API_BASE : SANDBOX_API_BASE;
}

export function isAstragateConfigured() {
  return Boolean(process.env.ASTRAGATE_CLIENT_ID && process.env.ASTRAGATE_CLIENT_SECRET);
}

export class AstragateError extends Error {}

// Module-level token cache. Helps within one warm serverless instance;
// each cold start refetches, which is fine — token requests are cheap.
let cachedToken: { accessToken: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 5000) {
    return cachedToken.accessToken;
  }

  const clientId = process.env.ASTRAGATE_CLIENT_ID;
  const clientSecret = process.env.ASTRAGATE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new AstragateError("ASTRAGATE_CLIENT_ID / ASTRAGATE_CLIENT_SECRET are not configured.");
  }

  const res = await fetch(`${authBase()}/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.access_token) {
    throw new AstragateError(`Astragate auth failed (${res.status}): ${JSON.stringify(body)}`);
  }

  const expiresInMs = (typeof body.expires_in === "number" ? body.expires_in : 3600) * 1000;
  cachedToken = { accessToken: body.access_token, expiresAt: Date.now() + expiresInMs };
  return body.access_token;
}

async function authedFetch(path: string, init: RequestInit = {}) {
  const token = await getAccessToken();
  return fetch(`${apiBase()}${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
}

export type CollectionResult = {
  ok: boolean;
  httpStatus: number;
  raw: unknown;
};

/**
 * Starts a mobile money collection — this is the "push" that makes the
 * customer's phone prompt them to approve the charge. accountNumber is the
 * customer's mobile money number; correlatorId is ours (we use the
 * payments.providerReference value so the two stay in lockstep).
 */
export async function initiateCollection(params: {
  accountNumber: string;
  amount: number;
  correlatorId: string;
  paymentDescription: string;
}): Promise<CollectionResult> {
  const accountNumber = normalizeZambianMsisdn(params.accountNumber);
  try {
    const res = await authedFetch("/v1/payment/collection", {
      method: "POST",
      body: JSON.stringify({
        accountNumber,
        amount: params.amount,
        correlatorId: params.correlatorId,
        currency: "ZMW",
        paymentDescription: params.paymentDescription,
      }),
    });
    const raw = await res.json().catch(() => null);
    // Always logged (not just on failure) — Astragate can return HTTP 200
    // while still failing to actually deliver the push, so the raw body is
    // the only way to see what really happened after the fact.
    console.log("Astragate initiateCollection", { httpStatus: res.status, correlatorId: params.correlatorId, accountNumber, raw });
    // On success: HTTP 200 + { success: true, data: { statusCode: 4001, ... } }
    // (4001 = "received and processing" — expected immediately, since the
    // actual USSD approval happens asynchronously after this call returns).
    const success = (raw as Record<string, unknown> | null)?.success;
    const ok = res.ok && success !== false;
    return { ok, httpStatus: res.status, raw };
  } catch (err) {
    // Auth failure, network error, etc. — never let this crash the page;
    // callers treat a non-ok result as "that payment didn't go through".
    console.error("Astragate initiateCollection threw", err);
    return { ok: false, httpStatus: 0, raw: { error: err instanceof Error ? err.message : String(err) } };
  }
}

export type CheckoutSessionResult = { ok: true; redirectUrl: string } | { ok: false };

/**
 * Starts a hosted Checkout Session — used for card (Visa/Mastercard)
 * payments. Unlike initiateCollection (a "push" to the customer's phone
 * that we then poll the status of), this returns a URL we redirect the
 * customer's browser to; they enter their card details on Astragate's own
 * hosted page, which this app never sees or stores, and Astragate
 * redirects the browser back to /checkout/return once payment finishes
 * (see that route).
 *
 * Where that return URL is configured is important and easy to miss: it's
 * NOT a request parameter here — Astragate's docs call it "Setup Core
 * Routes: define your default global return destination paths inside the
 * Astragate Merchant Portal." That's a one-time, account-wide setting that
 * has to be pointed at https://<your-domain>/checkout/return (see README).
 *
 * paymentMode "CARD" restricts the hosted page to card only. Astragate's
 * docs also define a "MOBILE_MOBILE" mode (their spelling, not a typo on
 * our end) for a mobile-money-only hosted page, but this app doesn't use
 * it — mobile money keeps using the existing push flow via
 * initiateCollection, which is already tested and working; this function
 * is additive, not a replacement.
 */
export async function createCheckoutSession(params: {
  amount: number;
  correlatorId: string;
  description: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}): Promise<CheckoutSessionResult> {
  try {
    const res = await authedFetch("/v1/payment/checkout-sessions", {
      method: "POST",
      body: JSON.stringify({
        lineItems: [
          {
            itemId: params.correlatorId,
            name: params.description,
            quantity: 1,
            unitPrice: params.amount,
          },
        ],
        currency: "ZMW",
        correlatorId: params.correlatorId,
        description: params.description,
        paymentMode: "CARD",
        metadata: {
          customer_name: params.customerName,
          customer_email: params.customerEmail,
          customer_phone: params.customerPhone,
        },
      }),
    });
    const raw = await res.json().catch(() => null);
    // Always logged, same reasoning as initiateCollection — the raw body
    // is the only way to see what really happened if a real transaction
    // doesn't behave as documented.
    console.log("Astragate createCheckoutSession", { httpStatus: res.status, correlatorId: params.correlatorId, raw });

    const success = (raw as Record<string, unknown> | null)?.success;
    const data = (raw as Record<string, unknown> | null)?.data as Record<string, unknown> | undefined;
    const checkoutUrl = typeof data?.checkoutUrl === "string" ? data.checkoutUrl : null;
    const token = typeof data?.token === "string" ? data.token : null;

    if (!res.ok || success === false || !checkoutUrl) {
      return { ok: false };
    }

    // Astragate's own sample frontend code appends `token` onto checkoutUrl
    // as a query param before navigating — mirrored here so callers get a
    // single ready-to-redirect URL.
    const target = new URL(checkoutUrl);
    if (token) target.searchParams.set("token", token);
    return { ok: true, redirectUrl: target.toString() };
  } catch (err) {
    console.error("Astragate createCheckoutSession threw", err);
    return { ok: false };
  }
}

export type TransactionStatus = "successful" | "failed" | "pending" | "unknown";

export type StatusResult = {
  status: TransactionStatus;
  raw: unknown;
};

// From the API reference, section 8 ("Transaction Status Codes"). Only
// 4200 is a successful terminal state; the other terminal codes are all
// failure/non-completion outcomes. Everything else (4000/4001/4003/4008,
// plus the catch-all 4999) is non-final — keep polling/waiting.
const SUCCESS_CODES = new Set([4200]);
const FAILURE_CODES = new Set([4005, 4007, 4011, 4230, 4777]);

/**
 * Independently confirms a transaction's real status — the only source of
 * truth this integration trusts. The real status code is nested under
 * `data.statusCode` (a number, e.g. 4200), not the top-level `statusCode`
 * (which is just the HTTP status echoed back, always 200 on a successful
 * call regardless of the transaction's actual state).
 */
export async function fetchTransactionStatus(correlatorId: string): Promise<StatusResult> {
  try {
    const res = await authedFetch(`/v1/payment/status/${encodeURIComponent(correlatorId)}`, { method: "GET" });
    const raw = await res.json().catch(() => null);
    console.log("Astragate fetchTransactionStatus", { httpStatus: res.status, correlatorId, raw });

    if (!res.ok) {
      return { status: "unknown", raw };
    }

    const data = (raw as Record<string, unknown> | null)?.data as Record<string, unknown> | undefined;
    const codeRaw = data?.statusCode;
    const code = typeof codeRaw === "number" ? codeRaw : parseInt(String(codeRaw ?? ""), 10);

    if (SUCCESS_CODES.has(code)) return { status: "successful", raw };
    if (FAILURE_CODES.has(code)) return { status: "failed", raw };
    return { status: "pending", raw };
  } catch (err) {
    // Never let a transient auth/network failure crash the pending page —
    // it just tries again on the next poll.
    console.error("Astragate fetchTransactionStatus threw", err);
    return { status: "unknown", raw: { error: err instanceof Error ? err.message : String(err) } };
  }
}
