"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function createBannerAction(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  const linkUrl = String(formData.get("linkUrl") ?? "").trim();
  if (!title) redirect("/admin/marketing?bannerError=1");

  const count = await prisma.promoBanner.count();
  await prisma.promoBanner.create({ data: { title, body, imageUrl, linkUrl, orderIndex: count } });
  redirect("/admin/marketing?bannerCreated=1");
}

export async function toggleBannerActiveAction(formData: FormData) {
  await requireAdmin();
  const bannerId = String(formData.get("bannerId") ?? "");
  const banner = await prisma.promoBanner.findUnique({ where: { id: bannerId } });
  await prisma.promoBanner.update({ where: { id: bannerId }, data: { active: !banner?.active } });
  redirect("/admin/marketing");
}

export async function deleteBannerAction(formData: FormData) {
  await requireAdmin();
  const bannerId = String(formData.get("bannerId") ?? "");
  await prisma.promoBanner.delete({ where: { id: bannerId } });
  redirect("/admin/marketing?bannerDeleted=1");
}
