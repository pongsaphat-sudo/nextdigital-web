import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { siteConfig } from "./site";

type MetaKey =
  | "home"
  | "about"
  | "services"
  | "portfolio"
  | "articles"
  | "contact"
  | "privacy"
  | "terms";

const hreflangMap: Record<string, string> = {
  th: "th",
  en: "en",
  zh: "zh-Hans",
};

// Builds canonical + hreflang alternates and Open Graph / Twitter tags
// for a given page, per PRD §10 and design.md §14.
export async function buildMetadata(
  locale: string,
  metaKey: MetaKey,
  path: string,
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "meta" });
  const title = t(`${metaKey}.title`);
  const description = t(`${metaKey}.description`);

  const cleanPath = path === "/" ? "" : path;
  const canonical = `${siteConfig.url}/${locale}${cleanPath}`;

  const languages: Record<string, string> = {};
  for (const loc of routing.locales) {
    languages[hreflangMap[loc]] = `${siteConfig.url}/${loc}${cleanPath}`;
  }
  languages["x-default"] = `${siteConfig.url}/${routing.defaultLocale}${cleanPath}`;

  return {
    title,
    description,
    metadataBase: new URL(siteConfig.url),
    alternates: {
      canonical,
      languages,
    },
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title,
      description,
      url: canonical,
      locale,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}
