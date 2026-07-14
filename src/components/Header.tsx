"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { navItems, siteConfig } from "@/lib/site";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ButtonLink } from "./ui/Button";
import { Icon } from "./ui/Icon";

export function Header() {
  const t = useTranslations();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll while the mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header
      className={`sticky top-0 z-50 bg-white/95 backdrop-blur border-b transition-shadow ${
        scrolled ? "border-light-gray shadow-[0_2px_16px_rgba(0,0,0,0.04)]" : "border-transparent"
      }`}
    >
      <div className="container-page flex items-center justify-between h-[72px] md:h-20 gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 shrink-0" aria-label={siteConfig.name}>
          <span className="w-9 h-9 shrink-0 bg-gradient-to-br from-brand to-accent-2 [clip-path:polygon(50%_0%,100%_38%,82%_100%,18%_100%,0%_38%)]" />
          <span className="block text-base font-bold tracking-tight text-ink">
            {siteConfig.name}
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
          {navItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={`relative text-sm font-medium py-1 transition-colors ${
                isActive(item.href) ? "text-ink" : "text-muted hover:text-ink"
              }`}
            >
              {t(`nav.${item.key}`)}
              {isActive(item.href) && (
                <span className="absolute -bottom-0.5 left-0 right-0 h-0.5 rounded-full bg-brand" />
              )}
            </Link>
          ))}
        </nav>

        {/* Desktop right */}
        <div className="hidden lg:flex items-center gap-5 shrink-0">
          <LanguageSwitcher />
          <ButtonLink href="/contact" variant="primary" size="md" withArrow>
            {t("common.getInTouch")}
          </ButtonLink>
        </div>

        {/* Mobile controls */}
        <div className="flex lg:hidden items-center gap-2">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? t("common.close") : t("common.menu")}
            className="grid place-items-center w-11 h-11 rounded-full border border-border text-ink"
          >
            <Icon name={open ? "close" : "menu"} size={22} />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="lg:hidden border-t border-light-gray bg-white">
          <nav className="container-page py-4 flex flex-col" aria-label="Mobile">
            {navItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`py-3 text-base font-medium border-b border-soft-gray last:border-0 ${
                  isActive(item.href) ? "text-brand" : "text-ink"
                }`}
              >
                {t(`nav.${item.key}`)}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-3 pt-4">
              <ButtonLink href={siteConfig.lineUrl} external variant="line" size="md">
                {t("common.contactViaLine")}
              </ButtonLink>
              <ButtonLink href={`tel:${siteConfig.mobilePhone}`} external variant="dark" size="md">
                {t("common.callNow")}
              </ButtonLink>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
