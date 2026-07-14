"use client";

import { useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type { GlobeView } from "./EarthGlobe";

const EarthGlobe = dynamic(() => import("./EarthGlobe"), { ssr: false });

const LABEL_KEYS = [
  "country",
  "cities.chiangmai",
  "cities.khonkaen",
  "cities.chonburi",
  "cities.phuket",
  "cities.bangkok",
  "districts.klongtoei",
  "districts.sathorn",
  "districts.sukhumvit",
  "districts.bangna",
  "districts.ladprao",
  "districts.nonthaburi",
  "districts.samutprakan",
] as const;

export function GlobeMap() {
  const t = useTranslations("home.hero");
  const tm = useTranslations("home.map");
  const [view, setView] = useState<GlobeView>("world");

  const hints: Record<GlobeView, string> = {
    world: t("hintWorld"),
    thailand: t("hintThailand"),
    bangkok: t("hintBangkok"),
  };

  // Flat "chiangmai" / "klongtoei" / ... key → translated label, matching the
  // place keys EarthGlobe uses internally (translation lookups happen here,
  // in a server-aware component, rather than inside the WebGL scene).
  const labels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const key of LABEL_KEYS) {
      const flatKey = key.includes(".") ? key.split(".")[1] : key;
      map[flatKey] = tm(key);
    }
    return map;
  }, [tm]);

  const handleBackgroundClick = useCallback(() => {
    setView((v) => (v === "world" ? "thailand" : v === "bangkok" ? "thailand" : v));
  }, []);

  const handleBangkokClick = useCallback(() => {
    setView("bangkok");
  }, []);

  return (
    <div className="absolute inset-0" data-view={view}>
      <div className="absolute inset-0 h-full w-full">
        <EarthGlobe
          view={view}
          onBackgroundClick={handleBackgroundClick}
          onBangkokClick={handleBangkokClick}
          labels={labels}
        />
      </div>

      {/* Breadcrumb — sits below the fixed header nav so the two never collide */}
      <div className="absolute left-1/2 top-24 z-[6] flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5">
        {(["world", "thailand", "bangkok"] as GlobeView[]).map((v, i) => (
          <span key={v} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-[11px] text-white/40">›</span>}
            <button
              type="button"
              onClick={() => setView(v)}
              className={`rounded-full border px-2.5 py-1 text-[10.5px] backdrop-blur ${
                view === v ? "border-[#33e6d6] text-[#33e6d6]" : "border-white/10 text-white/50"
              }`}
              style={{ fontFamily: "ui-monospace, Consolas, monospace", background: "rgba(7,10,19,0.55)" }}
            >
              {t(`crumb${v.charAt(0).toUpperCase()}${v.slice(1)}` as "crumbWorld" | "crumbThailand" | "crumbBangkok")}
            </button>
          </span>
        ))}
      </div>

      <p
        className="absolute bottom-5 left-1/2 z-[6] -translate-x-1/2 whitespace-nowrap text-[10.5px] text-white/40"
        style={{ fontFamily: "ui-monospace, Consolas, monospace" }}
      >
        {hints[view]}
      </p>
    </div>
  );
}
