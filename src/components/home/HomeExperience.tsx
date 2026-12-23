"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { siteConfig } from "@/lib/site";
import { services, industries, caseStudies } from "@/lib/data";
import { Icon } from "@/components/ui/Icon";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { GlobeMap } from "./GlobeMap";

type PanelKey = "services" | "network" | "portfolio" | "contact";
const PANEL_KEYS: PanelKey[] = ["services", "network", "portfolio", "contact"];

const mono = { fontFamily: "ui-monospace, Consolas, monospace" };

export function HomeExperience() {
  const t = useTranslations("home.hero");
  const tp = useTranslations("home.panels");
  const tnav = useTranslations("nav");
  const tservices = useTranslations("services");
  const tnetwork = useTranslations("network");
  const tportfolio = useTranslations("portfolio");
  const tcontact = useTranslations("contact");
  const tcommon = useTranslations("common");
  const locale = useLocale() as Locale;

  const [activePanel, setActivePanel] = useState<PanelKey | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const connectorRef = useRef<HTMLDivElement>(null);

  function openPanel(key: PanelKey, triggerEl: HTMLElement) {
    if (activePanel === key) {
      setActivePanel(null);
      return;
    }
    setActivePanel(key);
    const headerRect = headerRef.current?.getBoundingClientRect();
    const tRect = triggerEl.getBoundingClientRect();
    if (headerRect && connectorRef.current) {
      connectorRef.current.style.left = `${tRect.left + tRect.width / 2 - headerRect.left}px`;
    }
  }

  useEffect(() => {
    if (!activePanel) return;
    function onDocClick(e: MouseEvent) {
      if (!(e.target instanceof Node)) return;
      if (headerRef.current && !headerRef.current.contains(e.target)) setActivePanel(null);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [activePanel]);

  const navBtnCls = (key: PanelKey) =>
    `text-sm transition-colors ${activePanel === key ? "text-[#33e6d6]" : "text-white/60 hover:text-white"}`;

  return (
    <section className="relative flex min-h-[max(100svh,820px)] items-start overflow-hidden bg-[#04060d] text-[#eef1f8] wide:min-h-[max(100svh,620px)] wide:items-center">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_70%,#0b1530_0%,#04060d_62%)] wide:bg-[radial-gradient(circle_at_67%_50%,#0b1530_0%,#04060d_62%)]">
        <GlobeMap />
        {/* Keeps the headline readable wherever the ground shows behind it */}
        <div className="pointer-events-none absolute inset-0 z-[3] bg-[linear-gradient(180deg,rgba(4,6,13,0.94)_0%,rgba(4,6,13,0.63)_34%,transparent_52%)] wide:bg-[linear-gradient(90deg,rgba(4,6,13,0.88)_0%,rgba(4,6,13,0.6)_26%,transparent_48%)]" />
        {/* The same for the view buttons and the image credit */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-40 bg-[linear-gradient(0deg,rgba(4,6,13,0.85),transparent)]" />
      </div>

      {/* Nav */}
      <header ref={headerRef} className="absolute inset-x-0 top-0 z-[20]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-6 py-4 md:px-10">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 shrink-0 bg-gradient-to-br from-[#4064ff] to-[#33e6d6] [clip-path:polygon(50%_0%,100%_38%,82%_100%,18%_100%,0%_38%)]" />
            <span className="text-base font-bold tracking-tight text-white">{siteConfig.name}</span>
          </div>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
            {PANEL_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                className={navBtnCls(key)}
                onClick={(e) => openPanel(key, e.currentTarget)}
              >
                {key === "network" ? tp("networkTitle") : tnav(key)}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <LanguageSwitcher className="text-white/70" />
            <button
              type="button"
              onClick={(e) => openPanel("contact", e.currentTarget)}
              className="hidden rounded-full bg-[#4064ff] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3153e6] sm:inline-flex"
            >
              {tcommon("getInTouch")}
            </button>
          </div>
        </div>

        {/* Connector tick */}
        <div
          ref={connectorRef}
          className={`absolute top-full h-0 w-px bg-[#33e6d6] transition-[height] duration-300 ${
            activePanel ? "h-4" : "h-0"
          }`}
        />

        {/* Panel dock */}
        <div
          className={`absolute inset-x-0 top-full overflow-hidden border-b border-white/10 backdrop-blur-xl transition-[max-height,opacity] duration-500 ${
            activePanel ? "max-h-[640px] opacity-100" : "max-h-0 opacity-0"
          }`}
          style={{ background: "rgba(9,12,22,0.92)" }}
        >
          <div className="relative mx-auto max-w-[1180px] px-6 py-8 md:px-10">
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              aria-label={tcommon("close")}
              className="absolute right-6 top-8 grid h-8 w-8 place-items-center rounded-full border border-white/15 text-white/60 hover:border-[#33e6d6] hover:text-white md:right-10"
            >
              <Icon name="close" size={15} />
            </button>

            {activePanel === "services" && (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#33e6d6]" style={mono}>
                  {tnav("services")}
                </p>
                <p className="max-w-xl text-sm text-white/60">{tp("servicesLead")}</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  {services.map((s) => (
                    <div key={s.key} className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
                      <Icon name={s.icon} size={20} className="text-[#33e6d6]" />
                      <h4 className="mt-3 text-sm font-semibold text-white">
                        {tservices(`items.${s.key}.title`)}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-white/55">
                        {tservices(`items.${s.key}.desc`)}
                      </p>
                    </div>
                  ))}
                </div>
                <Link
                  href="/services"
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#33e6d6]"
                >
                  {tp("viewAll")} <Icon name="arrow-right" size={15} />
                </Link>
              </div>
            )}

            {activePanel === "network" && (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#33e6d6]" style={mono}>
                  {tp("networkTitle")}
                </p>
                <p className="max-w-xl text-sm text-white/60">{tp("networkLead")}</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {industries.map((key) => (
                    <span
                      key={key}
                      className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-white/70"
                      style={mono}
                    >
                      {tnetwork(`industries.${key}`)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {activePanel === "portfolio" && (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#33e6d6]" style={mono}>
                  {tnav("portfolio")}
                </p>
                <p className="max-w-xl text-sm text-white/60">{tp("portfolioLead")}</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  {caseStudies.map((cs) => (
                    <div key={cs.slug} className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#33e6d6]" style={mono}>
                        {tportfolio("example")} · {tnetwork(`industries.${cs.industry}`)}
                      </span>
                      <h4 className="mt-2 text-sm font-semibold text-white">{cs.title[locale]}</h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-white/55">{cs.summary[locale]}</p>
                    </div>
                  ))}
                </div>
                <Link
                  href="/portfolio"
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#33e6d6]"
                >
                  {tp("viewAll")} <Icon name="arrow-right" size={15} />
                </Link>
              </div>
            )}

            {activePanel === "contact" && (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#33e6d6]" style={mono}>
                  {tnav("contact")}
                </p>
                <div className="flex flex-wrap items-start justify-between gap-8">
                  <div>
                    <p className="max-w-md text-sm text-white/60">{tp("contactLead")}</p>
                    <Link
                      href="/contact"
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#4064ff] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3153e6]"
                    >
                      {t("ctaPrimary")}
                    </Link>
                  </div>
                  <div className="text-sm text-white/55" style={mono}>
                    <p>{siteConfig.mobilePhoneDisplay}</p>
                    <p className="mt-1.5">{tcontact("labels.website")}: nextdigital.co.th</p>
                    <p className="mt-1.5 max-w-xs">{siteConfig.address.full}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero content — lets drags through to the globe, except on the buttons */}
      <div className="pointer-events-none relative z-[5] mx-auto w-full max-w-[1360px] px-6 py-24 md:px-10">
        <div className="max-w-[420px]">
          <p
            className="mb-4 flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#33e6d6]"
            style={mono}
          >
            <span className="inline-block h-px w-5 bg-[#33e6d6]" />
            {t("eyebrow")}
          </p>
          <h1 className="mb-4 text-[28px] font-extrabold leading-[1.24] tracking-tight text-balance sm:text-[36px] xl:text-[44px]">
            {t.rich("headline", {
              ai: (chunks) => (
                <span
                  className="bg-clip-text text-transparent [background-size:240%_100%] [animation:ai-shine_2.8s_linear_infinite] motion-reduce:animate-none motion-reduce:[background-position:0_0]"
                  style={{
                    backgroundImage:
                      "linear-gradient(100deg, #33e6d6 25%, #ffffff 50%, #33e6d6 75%)",
                    fontWeight: 900,
                  }}
                >
                  {chunks}
                </span>
              ),
            })}
          </h1>
          <p className="mb-6 text-[14.5px] leading-relaxed text-white/70 md:text-[15.5px]">{t("sideText")}</p>
          <div className="pointer-events-auto flex w-fit flex-wrap gap-1.5 sm:gap-3.5">
            <button
              type="button"
              onClick={(e) => openPanel("contact", e.currentTarget)}
              className="whitespace-nowrap rounded-full bg-[#4064ff] px-3 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#3153e6] sm:px-6 sm:text-sm"
            >
              {t("ctaPrimary")}
            </button>
            <button
              type="button"
              onClick={(e) => openPanel("portfolio", e.currentTarget)}
              className="whitespace-nowrap rounded-full border border-white/15 bg-[#070c1a]/60 px-3 py-2.5 text-[13px] font-semibold text-white transition-colors hover:border-[#33e6d6] hover:text-[#33e6d6] sm:px-6 sm:text-sm"
            >
              {t("ctaSecondary")}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
