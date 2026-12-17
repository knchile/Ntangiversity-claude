"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createSession, clearSession } from "@/lib/auth";
import { issueOtp, verifyOtp } from "@/lib/otp";
import { sendOtpEmail, sendWelcomeEmail, EmailSendError } from "@/lib/email";
import { notifyAdmins } from "@/lib/notify";
import {
  checkSignupSpike,
  clientIpFrom,
  HONEYPOT_FIELD,
  signupContentError,
  signupIpLimitReached,
} from "@/lib/spam";

function randomReferralCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/**
 * Issues an OTP and gets it to the user — used for password reset only.
 * Signup no longer requires OTP verification (see signupAction). Real
 * delivery happens over email via Brevo when BREVO_API_KEY is configured;
 * otherwise falls back to showing the code on the verify screen so local
 * development still works without a Brevo account. Throws a redirect
 * either way — never returns.
 */
async function issueAndDeliverOtp(params: {
  phone: string;
  fullName: string;
  email: string;
  purpose: "reset";
  errorRedirectPath: string;
  extraQuery?: string;
}) {
  const code = await issueOtp(params.phone, params.purpose);

  let delivered: { sent: boolean };
  try {
    delivered = await sendOtpEmail({ to: params.email, toName: params.fullName, code, purpose: params.purpose });
  } catch (err) {
    const message = err instanceof EmailSendError ? err.message : "Could not send the verification email.";
    redirect(`${params.errorRedirectPath}?error=${encodeURIComponent(message)}`);
  }

  const base = `/verify-otp?phone=${encodeURIComponent(params.phone)}&purpose=${params.purpose}${params.extraQuery ?? ""}`;
  redirect(delivered!.sent ? base : `${base}&devcode=${code}`);
}

export async function signupAction(formData: FormData) {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const referredByCode = String(formData.get("ref") ?? "").trim() || undefined;

  // Bot trap: the hidden field is invisible to people, so anything in it is
  // a form-filling bot. Send it away looking like success and create nothing,
  // so the bot gets no signal to adapt to.
  if (String(formData.get(HONEYPOT_FIELD) ?? "").trim()) {
    redirect("/");
  }

  if (!fullName || !phone || !email || password.length < 6) {
    redirect(
      `/signup?error=${encodeURIComponent(
        "Please fill in your name, phone, email, and a password of at least 6 characters."
      )}`
    );
  }

  const contentError = signupContentError({ fullName, phone });
  if (contentError) {
    redirect(`/signup?error=${encodeURIComponent(contentError)}`);
  }

  const signupIp = clientIpFrom(headers());
  if (await signupIpLimitReached(signupIp)) {
    redirect(
      `/signup?error=${encodeURIComponent(
        "Too many accounts have been created from your connection in the last hour. Please try again later."
      )}`
    );
  }

  const existingPhone = await prisma.user.findUnique({ where: { phone } });
  if (existingPhone) {
    redirect(`/signup?error=${encodeURIComponent("That phone number is already registered — try logging in instead.")}`);
  }
  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail) {
    redirect(`/signup?error=${encodeURIComponent("That email is already registered — try logging in instead.")}`);
  }

  // Accounts are active immediately — no OTP step. Verification previously
  // gated access on an email arriving, which meant an email-provider outage
  // blocked every new signup outright. Email is now a best-effort welcome
  // notification only, never a gate.
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      fullName,
      phone,
      email,
      passwordHash,
      status: "active",
      referralCode: randomReferralCode(),
      referredBy: referredByCode,
      signupIp,
    },
  });

  await notifyAdmins({
    templateName: "new_student_signup",
    body: `${user.fullName} just signed up (${user.phone}).`,
    linkUrl: "/admin/users",
  });
  await checkSignupSpike();

  try {
    await sendWelcomeEmail({ to: user.email, toName: user.fullName });
  } catch (err) {
    console.error("sendWelcomeEmail failed", err);
  }

  await createSession(user.id);
  redirect("/interests?newSignup=1");
}

export async function resendOtpAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "");
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) redirect("/signup");

  await issueAndDeliverOtp({
    phone,
    fullName: user!.fullName,
    email: user!.email,
    purpose: "reset",
    errorRedirectPath: "/verify-otp",
    extraQuery: "&resent=1",
  });
}

/** Password-reset OTP only — signup no longer requires verification. */
export async function verifyOtpAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "");
  const code = String(formData.get("code") ?? "");

  const ok = await verifyOtp(phone, code, "reset");
  if (!ok) {
    redirect(
      `/verify-otp?phone=${encodeURIComponent(phone)}&purpose=reset&error=${encodeURIComponent(
        "That code is incorrect or expired. Request a new one below."
      )}`
    );
  }

  redirect(`/reset-password?phone=${encodeURIComponent(phone)}`);
}

export async function loginAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    redirect(`/login?error=${encodeURIComponent("No account found with that phone number.")}`);
  }
  if (user!.status === "pending_verification") {
    // Leftover from before signup verification was removed — activate on
    // first login rather than trying to send an OTP that may still fail.
    await prisma.user.update({ where: { id: user!.id }, data: { status: "active" } });
  }
  if (user!.status === "suspended") {
    redirect(`/login?error=${encodeURIComponent("This account has been suspended. Contact support.")}`);
  }
  const valid = await bcrypt.compare(password, user!.passwordHash);
  if (!valid) {
    redirect(`/login?error=${encodeURIComponent("Incorrect password.")}`);
  }

  await createSession(user!.id);
  if (user!.role === "admin") redirect("/admin");
  if (user!.role === "instructor") redirect("/instructor");
  redirect("/dashboard");
}

export async function forgotPasswordAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "").trim();
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    redirect(`/forgot-password?error=${encodeURIComponent("No account found with that phone number.")}`);
  }
  await issueAndDeliverOtp({
    phone,
    fullName: user!.fullName,
    email: user!.email,
    purpose: "reset",
    errorRedirectPath: "/forgot-password",
  });
}

export async function resetPasswordAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 6) {
    redirect(`/reset-password?phone=${encodeURIComponent(phone)}&error=${encodeURIComponent("Password must be at least 6 characters.")}`);
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.update({ where: { phone }, data: { passwordHash } });
  await createSession(user.id);
  redirect("/dashboard");
}

export async function saveInterestsAction(formData: FormData) {
  const { getSessionUserId } = await import("@/lib/auth");
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const interests = formData.getAll("interests").map(String);
  await prisma.user.update({ where: { id: userId! }, data: { interests: JSON.stringify(interests) } });
  redirect("/dashboard");
}

export async function logoutAction() {
  clearSession();
  redirect("/");
}
