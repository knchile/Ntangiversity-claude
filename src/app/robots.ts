import type { MetadataRoute } from "next";

const SITE_URL = "https://www.ntangiversity.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/instructor/courses", "/instructor/availability", "/instructor/messages", "/dashboard", "/checkout", "/learn", "/api/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
