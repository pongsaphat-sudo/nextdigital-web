"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import posterDesktop from "./globe/assets/poster-desktop.webp";
import posterPhone from "./globe/assets/poster-phone.webp";
import { type GlobeView, PINS } from "./globe/places";
import type { GlobeHandle } from "./globe/scene";

const VIEWS: GlobeView[] = ["world", "thailand", "bangkok"];
const CRUMBS = { world: "crumbWorld", thailand: "crumbThailand", bangkok: "crumbBangkok" } as const;
const HINTS = { world: "hintWorld", thailand: "hintThailand", bangkok: "hintBangkok" } as const;

/** Runs once the page has finished loading and the browser has a quiet moment. */
function afterPageLoad(run: () => void, signal: AbortSignal) {
  const whenIdle = () => {
    if (signal.aborted) return;
    // Safari has no requestIdleCallback.
    if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 1500 });
    else setTimeout(run, 200);
  };
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true, signal });
}

const savesData = () =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/**
 * The hero globe. A still image shows first; the 3D scene replaces it once ready.
 * Visitors who save data, or whose device cannot run it, keep the still image.
 */
export function GlobeMap() {
  const t = useTranslations("home.hero");
  const tm = useTranslations("home.map");
  const [view, setView] = useState<GlobeView>("world");
  const [mode, setMode] = useState<"loading" | "live" | "still">("loading");

  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const pinLayerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeHandle | null>(null);
  const viewRef = useRef<GlobeView>("world");

  useEffect(() => {
    viewRef.current = view;
    globeRef.current?.setView(view);
  }, [view]);

  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    const keepStill = () => {
      if (signal.aborted) return;
      globeRef.current = null;
      setView("world");
      setMode("still");
    };
    const start = async () => {
      const [container, frame, pinLayer] = [stageRef.current, frameRef.current, pinLayerRef.current];
      if (signal.aborted || !container || !frame || !pinLayer) return;
      if (savesData()) return keepStill();
      try {
        const { createGlobe } = await import("./globe/scene");
        const globe = await createGlobe({
          container,
          frame,
          pinLayer,
          onViewRequest: setView,
          onLost: keepStill,
          signal,
        });
        globeRef.current = globe;
        // A view picked while loading starts its flight now.
        globe.setView(viewRef.current);
        setMode("live");
      } catch {
        keepStill();
      }
    };
    afterPageLoad(start, signal);
    return () => {
      abort.abort();
      globeRef.current = null;
    };
  }, []);

  return (
    <>
      <div
        ref={stageRef}
        className={`absolute inset-0 [container-type:size] [&>canvas]:transition-opacity [&>canvas]:duration-1000 ${
          mode === "live" ? "[&>canvas]:opacity-100" : "[&>canvas]:opacity-0"
        }`}
      >
        {/* The planet's outline in the world view. The 3D camera is solved from this box. */}
        <div
          ref={frameRef}
          className="absolute left-1/2 top-[70%] aspect-square w-[min(46.7cqh,101cqw)] -translate-x-1/2 -translate-y-1/2 md:left-[67%] md:top-1/2 md:w-[min(90.8cqh,65.5cqw)]"
        >
          {/* 1.24 times the planet, to fit its glow (scripts/globe/capture-poster.mjs) */}
          <picture
            className={`absolute -inset-[12%] transition-opacity duration-700 ${
              mode === "live" ? "opacity-0 delay-500" : "opacity-100"
            }`}
          >
            <source media="(max-width: 767px), (max-aspect-ratio: 1/1)" srcSet={posterPhone.src} />
            <img src={posterDesktop.src} alt="" width={posterDesktop.width} height={posterDesktop.height} className="h-full w-full" />
          </picture>
        </div>
      </div>

      <div ref={pinLayerRef} className="pointer-events-none absolute inset-0 z-[4] overflow-hidden">
        {PINS.map((pin) => {
          const text = pin.hq ? `${tm(pin.label)} · ${tm("hq")}` : tm(pin.label);
          const className =
            "group invisible absolute left-0 top-0 opacity-0 outline-none transition-opacity duration-500 data-on:visible data-on:opacity-100";
          const content = (
            <>
              <span
                className={`absolute rounded-full ${
                  pin.hero
                    ? "-left-[4.5px] -top-[4.5px] h-[9px] w-[9px] bg-white shadow-[0_0_12px_4px_rgba(51,230,214,0.7)]"
                    : "-left-[3px] -top-[3px] h-1.5 w-1.5 bg-[#9fd0ff] shadow-[0_0_8px_2px_rgba(74,163,255,0.6)]"
                }`}
              />
              <span
                className={`absolute -top-3 whitespace-nowrap rounded-full border bg-[#070c1a]/75 px-2.5 py-1.5 text-[12.5px] font-medium leading-none outline-offset-2 outline-[#33e6d6] group-focus-visible:outline-2 ${
                  pin.side === "left" ? "right-3" : "left-3"
                } ${pin.hero ? "border-[#33e6d6]/50 text-[#d9fffb]" : "border-white/15 text-[#eef1f8]"}`}
                style={pin.dy ? { translate: `0 ${pin.dy}px` } : undefined}
              >
                {text}
              </span>
            </>
          );
          const { goesTo } = pin;
          return goesTo ? (
            <button
              key={pin.id}
              type="button"
              data-pin={pin.id}
              onClick={() => setView(goesTo)}
              className={`${className} cursor-pointer data-on:pointer-events-auto`}
            >
              {content}
            </button>
          ) : (
            <span key={pin.id} data-pin={pin.id} className={className}>
              {content}
            </span>
          );
        })}
      </div>

      {mode !== "still" && (
        <div className="absolute inset-x-4 bottom-8 z-[6] flex flex-col items-center gap-2.5 md:bottom-5">
          <div className="flex rounded-full border border-white/10 bg-[#070c1a]/80 p-1">
            {VIEWS.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] leading-none transition-colors ${
                  view === v ? "bg-[#33e6d6]/15 text-[#5ff5e8]" : "text-white/65 hover:text-white"
                }`}
              >
                {t(CRUMBS[v])}
              </button>
            ))}
          </div>
          <p className="hidden text-xs text-white/55 md:block">{t(HINTS[view])}</p>
        </div>
      )}

      <p className="absolute inset-x-0 bottom-2 z-[6] text-center text-[10px] text-white/50 md:inset-x-auto md:bottom-5 md:right-6">
        Imagery: NASA Earth Observatory
      </p>
    </>
  );
}
