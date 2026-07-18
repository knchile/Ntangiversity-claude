const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

export class EmailSendError extends Error {}

/**
 * Sends a real transactional email via Brevo. In production, a missing
 * BREVO_API_KEY is a hard error — real users must actually receive their
 * code, so the app refuses to quietly degrade into demo mode. Outside
 * production (no BREVO_API_KEY configured), returns `sent: false` so callers
 * can fall back to a dev-only on-screen code, letting local development work
 * without a Brevo account. Throws EmailSendError if a key IS configured but
 * the send itself fails, for the same "never fail silently" reason.
 */
export async function sendEmail(params: { to: string; toName?: string; subject: string; html: string }) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new EmailSendError(
        "BREVO_API_KEY is not configured. Real users can't verify their account without it — set it in your hosting provider's environment variables."
      );
    }
    return { sent: false as const };
  }

  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "Ntangiversity";
  if (!senderEmail) {
    throw new EmailSendError(
      "BREVO_API_KEY is set but BREVO_SENDER_EMAIL is missing — set it to a sender verified in your Brevo account."
    );
  }

  const res = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: params.to, name: params.toName }],
      subject: params.subject,
      htmlContent: params.html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new EmailSendError(`Brevo send failed (${res.status}): ${body.slice(0, 300)}`);
  }

  return { sent: true as const };
}

const PURPOSE_COPY: Record<string, { subject: string; heading: string }> = {
  signup: { subject: "Verify your Ntangiversity account", heading: "Welcome to Ntangiversity" },
  login: { subject: "Your Ntangiversity sign-in code", heading: "Sign in to Ntangiversity" },
  reset: { subject: "Reset your Ntangiversity password", heading: "Reset your password" },
};

export async function sendOtpEmail(params: {
  to: string;
  toName: string;
  code: string;
  purpose: "signup" | "login" | "reset";
}) {
  const copy = PURPOSE_COPY[params.purpose];
  const html = `
    <div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; color: #16211C;">
      <h1 style="font-size: 20px;">${copy.heading}</h1>
      <p>Hi ${params.toName},</p>
      <p>Your verification code is:</p>
      <p style="font-size: 32px; font-weight: bold; letter-spacing: 0.2em; font-family: monospace;">${params.code}</p>
      <p style="color: #5B665F; font-size: 13px;">This code expires in 10 minutes. If you didn't request this, you can ignore this email.</p>
    </div>
  `;
  return sendEmail({ to: params.to, toName: params.toName, subject: copy.subject, html });
}
