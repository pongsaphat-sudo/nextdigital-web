import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { siteConfig } from "@/lib/site";

const paths = [
  "",
  "/about",
  "/services",
  "/portfolio",
  "/articles",
  "/contact",
  "/privacy-policy",
  "/terms-of-use",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const path of paths) {
    const languages: Record<string, string> = {};
    for (const loc of routing.locales) {
      languages[loc] = `${siteConfig.url}/${loc}${path}`;
    }
    for (const loc of routing.locales) {
      entries.push({
        url: `${siteConfig.url}/${loc}${path}`,
        lastModified: new Date("2026-07-01"),
        changeFrequency: path === "" ? "weekly" : "monthly",
        priority: path === "" ? 1 : 0.7,
        alternates: { languages },
      });
    }
  }

  return entries;
}
