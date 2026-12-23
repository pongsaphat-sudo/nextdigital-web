export type GlobeView = "world" | "thailand" | "bangkok";

export type Place = { lat: number; lon: number };

export const BANGKOK: Place = { lat: 13.7563, lon: 100.5018 };
export const HQ: Place = { lat: 13.7222, lon: 100.5847 };

/** Cities linked to Bangkok by light arcs. `id` doubles as the key under `home.map.cities`. */
export const CITIES: (Place & { id: string; dy?: number })[] = [
  { id: "chiangmai", lat: 18.7883, lon: 98.9853 },
  { id: "khonkaen", lat: 16.4322, lon: 102.8236 },
  { id: "chonburi", lat: 13.3611, lon: 100.9847, dy: 22 },
  { id: "phuket", lat: 7.8804, lon: 98.3923 },
];

export type Pin = Place & {
  id: string;
  /** Key under `home.map` in the message files. */
  label: string;
  /** The view this pin belongs to; it is hidden in the others. */
  view: GlobeView;
  hero?: boolean;
  hq?: boolean;
  /** Set on pins that can be pressed. */
  goesTo?: GlobeView;
  /** Label placement, so neighbouring districts do not cover each other. */
  side?: "left";
  dy?: number;
};

export const PINS: Pin[] = [
  { id: "country", label: "country", ...BANGKOK, view: "world", hero: true, goesTo: "thailand" },
  { id: "bangkok", label: "cities.bangkok", ...BANGKOK, view: "thailand", hero: true, goesTo: "bangkok" },
  ...CITIES.map((city): Pin => ({ ...city, label: `cities.${city.id}`, view: "thailand" })),
  { id: "klongtoei", label: "districts.klongtoei", ...HQ, view: "bangkok", hero: true, hq: true },
  { id: "sathorn", label: "districts.sathorn", lat: 13.72, lon: 100.53, view: "bangkok", side: "left", dy: 10 },
  { id: "sukhumvit", label: "districts.sukhumvit", lat: 13.7375, lon: 100.5602, view: "bangkok", side: "left", dy: -16 },
  { id: "bangna", label: "districts.bangna", lat: 13.669, lon: 100.605, view: "bangkok", dy: 8 },
  { id: "ladprao", label: "districts.ladprao", lat: 13.8, lon: 100.57, view: "bangkok" },
  { id: "nonthaburi", label: "districts.nonthaburi", lat: 13.8622, lon: 100.5142, view: "bangkok", side: "left" },
  { id: "samutprakan", label: "districts.samutprakan", lat: 13.5991, lon: 100.5998, view: "bangkok", dy: 12 },
];

/** Area covered by the detailed night image (keep in sync with scripts/globe/build-textures.mjs). */
export const REGION = { west: 88, east: 114, south: 2, north: 24 };

export type CameraState = {
  lat: number;
  lon: number;
  /** From the planet's centre when `focus` is 0, from the ground when it is 1. */
  dist: number;
  focus: number;
  pitch: number;
  /** Degrees the sun stands east of the camera: beyond 90 is night. The world view follows the real sun. */
  sun: number;
  sunLat: number;
  clouds: number;
  detail: number;
  dots: number;
  lines: number;
  moon: number;
};

// In the world view `dist` is replaced by whatever fits the CSS frame.
export const VIEWS: Record<GlobeView, CameraState> = {
  world: { lon: 101, lat: 15, dist: 3.35, focus: 0, pitch: 0, sun: 58, sunLat: 14, clouds: 1, detail: 0.5, dots: 0, lines: 0, moon: 1.1 },
  thailand: { lon: 101.2, lat: 12.6, dist: 0.46, focus: 1, pitch: 0.42, sun: 128, sunLat: 10, clouds: 0, detail: 1, dots: 0, lines: 1, moon: 2.4 },
  bangkok: { lon: 100.56, lat: 13.705, dist: 0.031, focus: 1, pitch: 0.5, sun: 150, sunLat: 0, clouds: 0, detail: 1, dots: 1, lines: 1, moon: 1 },
};

/** Phones and upright tablets: globe below the text. The `wide` variant in globals.css is the opposite. */
export const STACKED = "(max-width: 767px), (max-aspect-ratio: 1/1)";

/** Below the text there is less room, so the camera stands further back. */
export function viewFor(view: GlobeView, stacked: boolean): CameraState {
  const state = { ...VIEWS[view] };
  if (stacked && view === "thailand") Object.assign(state, { dist: state.dist * 1.75, lat: 12 });
  if (stacked && view === "bangkok") Object.assign(state, { dist: state.dist * 1.4, lon: state.lon + 0.08 });
  return state;
}
