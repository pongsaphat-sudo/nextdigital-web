import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["th", "en", "zh"],
  defaultLocale: "th",
  localePrefix: "always",
  // Thai is the default; visiting "/" always serves "/th" rather than guessing
  // from the browser's Accept-Language header (PRD §6). Visitors switch via the
  // header language switcher.
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
