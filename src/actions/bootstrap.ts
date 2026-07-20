"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

/**
 * Admin recovery/creation, gated by ADMIN_RECOVERY_KEY — a secret only the
 * person who controls the hosting provider's environment variables knows.
 * Unlike a one-time bootstrap, this never locks itself out: it's a
 * permanent "break glass" path for creating the first admin, adding
 * another one, or fixing a lost/forgotten password, any time.
 *
 * If a user with the given phone exists, it's updated (email/password only
 * change if provided) and promoted to admin. If not, a new admin account is
 * created outright.
 */
export async function recoverAdminAction(formData: FormData) {
  const recoveryKey = String(formData.get("recoveryKey") ?? "");
  const phone = String(formData.get("phone") ?? "").trim();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const expectedKey = process.env.ADMIN_RECOVERY_KEY;
  if (!expectedKey) {
    redirect(
      `/admin-bootstrap?error=${encodeURIComponent(
        "ADMIN_RECOVERY_KEY isn't set on this deployment yet. Add it as an environment variable in Vercel (any secret string you choose), then try again."
      )}`
    );
  }
  if (recoveryKey !== expectedKey) {
    redirect(`/admin-bootstrap?error=${encodeURIComponent("That recovery key is incorrect.")}`);
  }
  if (!phone) {
    redirect(`/admin-bootstrap?error=${encodeURIComponent("Phone number is required.")}`);
  }

  const existing = await prisma.user.findUnique({ where: { phone } });

  if (existing) {
    const data: { email?: string; passwordHash?: string; role: string; status: string } = {
      role: "admin",
      status: "active",
    };
    if (email) data.email = email;
    if (password) {
      if (password.length < 6) {
        redirect(`/admin-bootstrap?error=${encodeURIComponent("Password must be at least 6 characters.")}`);
      }
      data.passwordHash = await bcrypt.hash(password, 10);
    }
    try {
      await prisma.user.update({ where: { id: existing.id }, data });
    } catch {
      redirect(
        `/admin-bootstrap?error=${encodeURIComponent("That email is already used by a different account. Try a different one.")}`
      );
    }
    redirect(`/login?recovered=1`);
  }

  if (!fullName || !email || !password) {
    redirect(
      `/admin-bootstrap?error=${encodeURIComponent(
        "No account exists with that phone number yet — to create a new admin account, fill in full name, email, and password too."
      )}`
    );
  }
  if (password.length < 6) {
    redirect(`/admin-bootstrap?error=${encodeURIComponent("Password must be at least 6 characters.")}`);
  }

  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let referralCode = "";
  for (let i = 0; i < 6; i++) referralCode += chars[Math.floor(Math.random() * chars.length)];

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.create({
      data: { fullName, phone, email, passwordHash, role: "admin", status: "active", referralCode },
    });
  } catch {
    redirect(`/admin-bootstrap?error=${encodeURIComponent("That email is already used by a different account.")}`);
  }

  redirect(`/login?recovered=1`);
}
