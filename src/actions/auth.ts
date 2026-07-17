"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createSession, clearSession, randomOtp } from "@/lib/auth";
import { issueOtp, verifyOtp } from "@/lib/otp";

function randomReferralCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export async function signupAction(formData: FormData) {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || undefined;
  const password = String(formData.get("password") ?? "");
  const referredByCode = String(formData.get("ref") ?? "").trim() || undefined;

  if (!fullName || !phone || password.length < 6) {
    redirect(`/signup?error=${encodeURIComponent("Please fill in your name, phone, and a password of at least 6 characters.")}`);
  }

  const existing = await prisma.user.findUnique({ where: { phone } });
  if (existing) {
    redirect(`/signup?error=${encodeURIComponent("That phone number is already registered — try logging in instead.")}`);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      fullName,
      phone,
      email,
      passwordHash,
      status: "pending_verification",
      referralCode: randomReferralCode(),
      referredBy: referredByCode,
    },
  });

  const code = await issueOtp(phone, "signup");
  redirect(`/verify-otp?phone=${encodeURIComponent(phone)}&purpose=signup&devcode=${code}`);
}

export async function resendOtpAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "");
  const purpose = (String(formData.get("purpose") ?? "signup") as "signup" | "login" | "reset");
  const code = await issueOtp(phone, purpose);
  redirect(`/verify-otp?phone=${encodeURIComponent(phone)}&purpose=${purpose}&devcode=${code}&resent=1`);
}

export async function verifyOtpAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "");
  const code = String(formData.get("code") ?? "");
  const purpose = (String(formData.get("purpose") ?? "signup") as "signup" | "login" | "reset");

  const ok = await verifyOtp(phone, code, purpose);
  if (!ok) {
    redirect(
      `/verify-otp?phone=${encodeURIComponent(phone)}&purpose=${purpose}&error=${encodeURIComponent(
        "That code is incorrect or expired. Request a new one below."
      )}`
    );
  }

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) redirect("/signup");

  if (purpose === "signup") {
    await prisma.user.update({
      where: { id: user!.id },
      data: { status: "active" },
    });

    // Referral rewards are credited on the referred user's first paid
    // enrollment (see lib/referrals.ts), not here at signup.

    await createSession(user!.id);
    redirect("/interests");
  }

  if (purpose === "reset") {
    redirect(`/reset-password?phone=${encodeURIComponent(phone)}`);
  }

  await createSession(user!.id);
  redirect("/dashboard");
}

export async function loginAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    redirect(`/login?error=${encodeURIComponent("No account found with that phone number.")}`);
  }
  if (user!.status === "pending_verification") {
    const code = await issueOtp(phone, "signup");
    redirect(`/verify-otp?phone=${encodeURIComponent(phone)}&purpose=signup&devcode=${code}`);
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
  const code = await issueOtp(phone, "reset");
  redirect(`/verify-otp?phone=${encodeURIComponent(phone)}&purpose=reset&devcode=${code}`);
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
