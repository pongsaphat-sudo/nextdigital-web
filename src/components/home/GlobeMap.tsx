"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { POSTER_HOURS, posterSlot } from "./globe/math";
import { type GlobeView, PINS, STACKED } from "./globe/places";
import { POSTERS } from "./globe/posters";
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

const POSTER_URLS = [POSTERS.phone, POSTERS.desktop].map((images) => images.map((image) => image.src));

// The page is built ahead of time, so only the browser knows the hour. This runs before the
// first paint, long before React; `Poster` covers arrivals from another page. Same sum as posterSlot.
const POSTER_SCRIPT = `{let p=document.currentScript.previousElementSibling,i=Math.floor((Date.now()/36e5+7)%24/${POSTER_HOURS}),u=${JSON.stringify(POSTER_URLS)};p.children[0].srcset=u[0][i];p.children[1].src=u[1][i]}`;

/** The still globe, lit for the current time in Thailand. */
function Poster({ hidden }: { hidden: boolean }) {
  const ref = useRef<HTMLPictureElement>(null);

  useLayoutEffect(() => {
    const [source, img] = ref.current!.children as unknown as [HTMLSourceElement, HTMLImageElement];
    if (img.hasAttribute("src")) return;
    const slot = posterSlot(Date.now());
    source.srcset = POSTER_URLS[0][slot];
    img.src = POSTER_URLS[1][slot];
  }, []);

  return (
    <>
      {/* 1.24 times the planet, to fit its glow (scripts/globe/capture-poster.mjs) */}
      <picture
        ref={ref}
        className={`absolute -inset-[12%] transition-opacity duration-700 ${hidden ? "opacity-0 delay-500" : "opacity-100"}`}
      >
        <source media={STACKED} suppressHydrationWarning />
        <img
          alt=""
          width={POSTERS.desktop[0].width}
          height={POSTERS.desktop[0].height}
          className="h-full w-full"
          suppressHydrationWarning
        />
      </picture>
      <script
        // React warns about scripts it creates in the browser, where they would not run anyway.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: POSTER_SCRIPT }}
      />
    </>
  );
}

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
          className="absolute left-1/2 top-[70%] aspect-square w-[min(46.7cqh,101cqw)] -translate-x-1/2 -translate-y-1/2 wide:left-[67%] wide:top-1/2 wide:w-[min(90.8cqh,65.5cqw)]"
        >
          <Poster hidden={mode === "live"} />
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
        <div className="absolute inset-x-4 bottom-8 z-[6] flex flex-col items-center gap-2.5 wide:bottom-5">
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
          <p className="hidden text-xs text-white/55 wide:block">{t(HINTS[view])}</p>
        </div>
      )}

      <p className="absolute inset-x-0 bottom-2 z-[6] text-center text-[10px] text-white/50 wide:inset-x-auto wide:bottom-5 wide:right-6">
        Imagery: NASA Earth Observatory
      </p>
    </>
  );
}
