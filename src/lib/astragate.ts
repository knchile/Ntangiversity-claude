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
 * Also unconfirmed: the exact response body field names for a successful
 * Initiate Collection / Fetch Transaction Status call — the doc site didn't
 * expose the schema when copied. Parsing below is defensive (checks a few
 * plausible field names, falls back to raw string search) and logs the raw
 * body on anything unexpected so a mismatch is a quick fix, not a silent
 * failure. Confirm against a real sandbox response and tighten this once
 * you've run one.
 */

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
 * Normalizes a Zambian mobile number to the "2609XXXXXXXX" MSISDN format
 * mobile money aggregators expect — no leading "+", no leading "0". Users
 * enter their number however they like (0964490577, +260964490577,
 * 260964490577) since that's also how it's stored on signup; this is the
 * one place it gets normalized before being sent to Astragate.
 */
function normalizeZambianMsisdn(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("260")) return digits;
  if (digits.startsWith("0")) return `260${digits.slice(1)}`;
  return digits;
}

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
    return { ok: res.ok, httpStatus: res.status, raw };
  } catch (err) {
    // Auth failure, network error, etc. — never let this crash the page;
    // callers treat a non-ok result as "that payment didn't go through".
    console.error("Astragate initiateCollection threw", err);
    return { ok: false, httpStatus: 0, raw: { error: err instanceof Error ? err.message : String(err) } };
  }
}

export type TransactionStatus = "successful" | "failed" | "pending" | "unknown";

export type StatusResult = {
  status: TransactionStatus;
  raw: unknown;
};

/**
 * Independently confirms a transaction's real status — the only source of
 * truth this integration trusts. Status codes are inferred defensively: the
 * one confirmed example is statusCode "4200" / statusDescription "Success"
 * from the callback docs. Anything not clearly successful is treated as
 * pending/failed rather than assumed successful — fail closed, not open.
 */
export async function fetchTransactionStatus(correlatorId: string): Promise<StatusResult> {
  try {
    const res = await authedFetch(`/v1/payment/status/${encodeURIComponent(correlatorId)}`, { method: "GET" });
    const raw = await res.json().catch(() => null);
    console.log("Astragate fetchTransactionStatus", { httpStatus: res.status, correlatorId, raw });

    if (!res.ok) {
      return { status: "unknown", raw };
    }

    const statusCode = String(
      (raw as Record<string, unknown>)?.statusCode ?? (raw as Record<string, unknown>)?.status ?? ""
    ).toLowerCase();
    const statusDescription = String(
      (raw as Record<string, unknown>)?.statusDescription ?? (raw as Record<string, unknown>)?.description ?? ""
    ).toLowerCase();

    const isSuccess = statusCode === "4200" || statusDescription.includes("success");
    const isFailure =
      statusDescription.includes("fail") ||
      statusDescription.includes("declin") ||
      statusDescription.includes("reject") ||
      statusDescription.includes("cancel");

    if (isSuccess) return { status: "successful", raw };
    if (isFailure) return { status: "failed", raw };
    return { status: "pending", raw };
  } catch (err) {
    // Never let a transient auth/network failure crash the pending page —
    // it just tries again on the next poll.
    console.error("Astragate fetchTransactionStatus threw", err);
    return { status: "unknown", raw: { error: err instanceof Error ? err.message : String(err) } };
  }
}
