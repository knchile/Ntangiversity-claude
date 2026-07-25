"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { notifyAdmins } from "@/lib/notify";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function submitNewsletterSignupAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const redirectTo = String(formData.get("redirectTo") ?? "/");
  if (!isValidEmail(email)) redirect(`${redirectTo}?newsletterError=1`);

  await prisma.lead.create({ data: { type: "newsletter", email } });
  redirect(`${redirectTo}?newsletterSubscribed=1`);
}

export async function submitCorporateInquiryAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const organization = String(formData.get("organization") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const message = String(formData.get("message") ?? "").trim() || null;

  if (!isValidEmail(email) || !fullName || !organization) redirect("/business?error=1");

  await prisma.lead.create({
    data: { type: "corporate_inquiry", email, fullName, organization, phone, message },
  });

  await notifyAdmins({
    templateName: "corporate_inquiry",
    body: `New corporate training inquiry from ${fullName} at ${organization} (${email}).`,
    linkUrl: "/admin/leads",
  });

  redirect("/business?submitted=1");
}
