import type { Locale } from "@/i18n/routing";

export const siteConfig = {
  name: "NextDigital",
  legalName: "NextDigital Co., Ltd.",
  companyRegistrationNo: "0105562118296",
  url: "https://nextdigital.co.th",
  // Placeholder — replace with the confirmed company inbox before launch.
  email: "hello@nextdigital.co.th",
  officePhone: "+66923858888",
  mobilePhone: "+66923858888",
  officePhoneDisplay: "+66 92 385 8888",
  mobilePhoneDisplay: "+66 92 385 8888",
  address: {
    street: "52 Bangna Trad 25",
    locality: "Khlong Toei",
    region: "Bangkok",
    postalCode: "10110",
    country: "Thailand",
    full: "52 Bangna Trad 25, Khlong Toei, Bangkok 10110 Thailand",
  },
  // Placeholder — replace with the real LINE OA add-friend link before launch.
  lineUrl: "https://line.me/ti/p/~nextdigital",
  lineId: "@nextdigital",
  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    youtube: "https://youtube.com/",
    linkedin: "https://linkedin.com/",
  },
} as const;

export const locales: Locale[] = ["th", "en", "zh"];

export const localeLabels: Record<Locale, string> = {
  th: "TH",
  en: "EN",
  zh: "中文",
};

export const localeHtmlLang: Record<Locale, string> = {
  th: "th",
  en: "en",
  zh: "zh-Hans",
};

// Navigation items — href is the locale-relative pathname used by next-intl <Link>.
export const navItems = [
  { key: "home", href: "/" },
  { key: "about", href: "/about" },
  { key: "services", href: "/services" },
  { key: "portfolio", href: "/portfolio" },
  { key: "articles", href: "/articles" },
  { key: "contact", href: "/contact" },
] as const;
