import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { CATEGORY_LABELS } from "@/lib/format";

const SITE_URL = "https://www.ntangiversity.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await prisma.course.findMany({
    where: { status: "published", isInternal: false },
    select: { slug: true, updatedAt: true },
  });

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/courses`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/bundles`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/pro`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/calendar`, changeFrequency: "daily", priority: 0.5 },
    { url: `${SITE_URL}/faq`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/business`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/instructor/apply`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/signup`, changeFrequency: "monthly", priority: 0.8 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = Object.keys(CATEGORY_LABELS).map((category) => ({
    url: `${SITE_URL}/courses?category=${category}`,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const courseRoutes: MetadataRoute.Sitemap = courses.map((c) => ({
    url: `${SITE_URL}/courses/${c.slug}`,
    lastModified: c.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...categoryRoutes, ...courseRoutes];
}
