"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

/**
 * One-time admin bootstrap. Only works while zero admin accounts exist —
 * self-closing the moment the first one is created, so it can't be reused
 * as a backdoor later. Promotes an existing, already-verified account
 * (created through the normal signup flow) to admin — it never creates an
 * account itself.
 */
export async function claimAdminAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "").trim();

  const adminCount = await prisma.user.count({ where: { role: "admin" } });
  if (adminCount > 0) {
    redirect(
      `/admin-bootstrap?error=${encodeURIComponent(
        "An admin account already exists — this page can only be used once. Log in with that account instead."
      )}`
    );
  }

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    redirect(
      `/admin-bootstrap?error=${encodeURIComponent(
        "No account found with that phone number. Sign up first, verify your email, then come back here."
      )}`
    );
  }
  if (user!.status !== "active") {
    redirect(
      `/admin-bootstrap?error=${encodeURIComponent("That account hasn't verified its email yet. Verify it first, then come back here.")}`
    );
  }

  await prisma.user.update({ where: { id: user!.id }, data: { role: "admin" } });
  redirect(`/login?claimed=1`);
}
