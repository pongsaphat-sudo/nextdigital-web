/**
 * The home page globe: plain three.js, no React. Loaded on demand by GlobeMap.
 *
 * The planet and the ground never move; the camera orbits them. The world view is lit by
 * the sun where it really stands right now, so Thailand is in daylight when it is day
 * there. The closer views are maps of city lights and always show the night.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  RedFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TubeGeometry,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import clouds from "./assets/clouds.webp";
import day2k from "./assets/day-2k.webp";
import day4k from "./assets/day-4k.webp";
import night2k from "./assets/night-2k.webp";
import nightDetail from "./assets/night-sea.webp";
import nightDetailGlow from "./assets/night-sea-glow.webp";
import ocean from "./assets/ocean.webp";
import {
  clamp,
  coast,
  distanceForRadius,
  easeInOutCubic,
  isFacing,
  latLonToXyz,
  nearestLon,
  subsolarPoint,
} from "./math";
import {
  BANGKOK,
  type CameraState,
  CITIES,
  type GlobeView,
  HQ,
  PINS,
  type Place,
  REGION,
  STACKED,
  VIEWS,
  viewFor,
} from "./places";
import {
  arcFragment,
  arcVertex,
  atmosphereFragment,
  groundVertex,
  pulseFragment,
  pulseVertex,
  starFragment,
  starVertex,
  surfaceFragment,
} from "./shaders";

export type GlobeOptions = {
  /** Canvas parent; fills the hero. */
  container: HTMLElement;
  /** CSS box that equals the planet's outline in the world view. */
  frame: HTMLElement;
  /** Holds one `[data-pin="<id>"]` element per entry in PINS. */
  pinLayer: HTMLElement;
  /** The visitor clicked the ground. */
  onViewRequest: (view: GlobeView) => void;
  /** The browser took the WebGL context away; everything is already disposed. */
  onLost: () => void;
  /** Aborting disposes everything, at any point during or after loading. */
  signal: AbortSignal;
};

export type GlobeHandle = { setView: (view: GlobeView) => void };

const FOV = 38;
const SWAY_DEGREES = 16;
const SLOW_FRAME_MS = 21;

const place = ({ lat, lon }: Place, target = new Vector3()) =>
  target.set(...latLonToXyz(lat, lon));

/** Resolves once the globe is on screen. Rejects when WebGL2 or a required image is missing. */
export async function createGlobe(options: GlobeOptions): Promise<GlobeHandle> {
  // Ends with the scene, however that comes about, and stops any loading still under way.
  const life = new AbortController();
  const cleanups: (() => void)[] = [() => life.abort()];
  const dispose = () => {
    while (cleanups.length) cleanups.pop()!();
  };
  options.signal.addEventListener("abort", dispose, { once: true });
  try {
    options.signal.throwIfAborted();
    return await build({ ...options, signal: life.signal }, cleanups, dispose);
  } catch (error) {
    dispose();
    throw error;
  }
}

async function build(
  { container, frame, pinLayer, onViewRequest, onLost, signal }: GlobeOptions,
  cleanups: (() => void)[],
  dispose: () => void,
): Promise<GlobeHandle> {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stacked = matchMedia(STACKED);

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  const canvas = renderer.domElement;
  const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
    canvas.addEventListener(type, fn, { signal });
  cleanups.push(() => {
    renderer.setAnimationLoop(null);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  });
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      dispose();
      onLost();
    },
    { signal },
  );

  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  let ratio = Math.min(devicePixelRatio, stacked.matches ? 1.75 : 2);
  renderer.setPixelRatio(ratio);
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab";
  container.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.002, 60);
  cleanups.push(() =>
    scene.traverse((object) => {
      const { geometry, material } = object as Partial<Mesh<BufferGeometry, Material>>;
      geometry?.dispose();
      material?.dispose();
    }),
  );

  // ---- Images -------------------------------------------------------------
  const textures = new Set<Texture>();
  cleanups.push(() => textures.forEach((texture) => texture.dispose()));

  async function loadTexture(src: string, kind: "color" | "mask"): Promise<Texture> {
    const response = await fetch(src, { signal });
    if (!response.ok) throw new Error(`Globe image failed: ${response.status}`);
    // Decoded off the main thread, so the page stays responsive meanwhile.
    const image = await createImageBitmap(await response.blob(), {
      imageOrientation: "flipY",
      premultiplyAlpha: "none",
      colorSpaceConversion: "none",
    });
    signal.throwIfAborted();
    const texture = new Texture(image);
    texture.flipY = false;
    if (kind === "color") texture.colorSpace = SRGBColorSpace;
    else texture.format = RedFormat; // one byte per pixel instead of four
    texture.wrapS = RepeatWrapping;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    textures.add(texture);
    renderer.initTexture(texture);
    image.close(); // now on the graphics card; no need to keep a second copy
    return texture;
  }

  // ---- Planet, air and stars ----------------------------------------------
  const uniforms = {
    tDay: { value: null as Texture | null },
    tNight: { value: null as Texture | null },
    tOcean: { value: null as Texture | null },
    tCloud: { value: null as Texture | null },
    tDetail: { value: null as Texture | null },
    tGlow: { value: null as Texture | null },
    uSun: { value: new Vector3(1, 0, 0) },
    uTime: { value: 0 },
    uHasDetail: { value: 0 },
    uClouds: { value: 1 },
    uDetail: { value: 0 },
    uDots: { value: 0 },
    uMoon: { value: 0 },
    uRegion: {
      value: new Vector4(
        (REGION.west + 180) / 360,
        (REGION.south + 90) / 180,
        360 / (REGION.east - REGION.west),
        180 / (REGION.north - REGION.south),
      ),
    },
  };
  const earth = new Mesh(
    new SphereGeometry(1, 256, 128),
    new ShaderMaterial({ uniforms, vertexShader: groundVertex, fragmentShader: surfaceFragment }),
  );
  const atmosphere = new Mesh(
    new SphereGeometry(1.2, 64, 48),
    new ShaderMaterial({
      uniforms: { uSun: uniforms.uSun },
      vertexShader: groundVertex,
      fragmentShader: atmosphereFragment,
      side: BackSide,
      blending: AdditiveBlending,
      premultipliedAlpha: true,
      transparent: true,
      depthWrite: false,
    }),
  );

  const starCount = stacked.matches ? 700 : 1500;
  const starPositions = new Float32Array(starCount * 3);
  const starSeeds = new Float32Array(starCount);
  const direction = new Vector3();
  for (let i = 0; i < starCount; i++) {
    direction.randomDirection().multiplyScalar(40).toArray(starPositions, i * 3);
    starSeeds[i] = Math.random();
  }
  const starGeometry = new BufferGeometry();
  starGeometry.setAttribute("position", new BufferAttribute(starPositions, 3));
  starGeometry.setAttribute("rnd", new BufferAttribute(starSeeds, 1));
  const uRatio = { value: ratio };
  const stars = new Points(
    starGeometry,
    new ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uRatio },
      vertexShader: starVertex,
      fragmentShader: starFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );

  // ---- Light arcs and ground pulse ----------------------------------------
  // These lie on the near side whenever they are visible, so they skip the depth
  // test: at street-level zoom it cannot tell them apart from the ground.
  const overlay = { transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending };
  const uShow = { value: 0 };
  const arcMaterial = new ShaderMaterial({
    ...overlay,
    uniforms: { uTime: uniforms.uTime, uShow },
    vertexShader: arcVertex,
    fragmentShader: arcFragment,
  });
  const from = place(BANGKOK);
  const arcs = CITIES.map((city) => {
    const to = place(city);
    const angle = from.angleTo(to);
    const points = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      const height = 1 + Math.sin(Math.PI * t) * angle * 0.32;
      return from.clone().lerp(to, t).normalize().multiplyScalar(height);
    });
    const arc = new Mesh(new TubeGeometry(new CatmullRomCurve3(points), 48, 0.00065, 5), arcMaterial);
    arc.renderOrder = 4;
    return arc;
  });
  const uAlpha = { value: 0 };
  const pulse = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      ...overlay,
      uniforms: { uTime: uniforms.uTime, uAlpha },
      vertexShader: pulseVertex,
      fragmentShader: pulseFragment,
      side: DoubleSide,
    }),
  );
  pulse.renderOrder = 5;

  // ---- Coastline and border -----------------------------------------------
  const borderMaterial = new LineMaterial({
    color: 0x3df0df,
    linewidth: 1.7,
    transparent: true,
    opacity: 0,
    depthTest: false,
    toneMapped: false,
  });
  const coastMaterial = new LineBasicMaterial({
    color: 0x6fa8ff,
    transparent: true,
    opacity: 0,
    depthTest: false,
    toneMapped: false,
  });
  cleanups.push(() => {
    borderMaterial.dispose();
    coastMaterial.dispose();
  });
  let border: { geometry: LineSegmentsGeometry; object: LineSegments2; count: number } | null = null;

  /** Strips of lon,lat pairs to one flat list of segment end points. */
  const toSegments = (strips: number[][]) => {
    const out: number[] = [];
    for (const strip of strips)
      for (let i = 0; i + 3 < strip.length; i += 2)
        out.push(...latLonToXyz(strip[i + 1], strip[i]), ...latLonToXyz(strip[i + 3], strip[i + 2]));
    return new Float32Array(out);
  };
  function addLines(lines: { thailand: number[][]; others: number[][] }) {
    const positions = toSegments(lines.thailand);
    const geometry = new LineSegmentsGeometry();
    geometry.setPositions(positions);
    const object = new LineSegments2(geometry, borderMaterial);
    object.renderOrder = 3;
    border = { geometry, object, count: positions.length / 6 };
    const coastGeometry = new BufferGeometry();
    coastGeometry.setAttribute("position", new BufferAttribute(toSegments(lines.others), 3));
    const coastline = new LineSegments(coastGeometry, coastMaterial);
    coastline.renderOrder = 2;
    object.frustumCulled = coastline.frustumCulled = false;
    scene.add(coastline, object);
  }

  for (const object of [earth, atmosphere, stars, ...arcs]) object.frustumCulled = false;
  scene.add(stars, earth, atmosphere, ...arcs, pulse);

  const pins = PINS.map((pin) => ({
    pin,
    element: pinLayer.querySelector<HTMLElement>(`[data-pin="${pin.id}"]`),
    position: latLonToXyz(pin.lat, pin.lon),
    shown: false,
  }));

  // ---- Layout: the CSS frame decides where the planet sits ------------------
  let width = 0;
  let height = 0;
  let worldDistance = 0;
  function layout() {
    const box = container.getBoundingClientRect();
    const planet = frame.getBoundingClientRect();
    if (!box.width || !box.height || !planet.width) return;
    width = box.width;
    height = box.height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const shiftX = planet.left + planet.width / 2 - (box.left + width / 2);
    const shiftY = planet.top + planet.height / 2 - (box.top + height / 2);
    camera.setViewOffset(width, height, -shiftX, -shiftY, width, height);
    worldDistance = distanceForRadius(planet.width / 2, height, FOV);
  }
  const observer = new ResizeObserver(layout);
  observer.observe(container);
  observer.observe(frame);
  cleanups.push(() => observer.disconnect());
  layout();

  // ---- View changes and input -----------------------------------------------
  let view: GlobeView = "world";
  const clock = { offset: 0 }; // milliseconds; moved only while developing
  let time = 0;
  let viewSince = 0;
  const target = (): CameraState => {
    const state = viewFor(view, stacked.matches);
    if (view !== "world") return state;
    const sun = subsolarPoint(new Date(Date.now() + clock.offset));
    return {
      ...state,
      dist: worldDistance,
      // Counted so that flying in passes through night, not once around the planet.
      sun: nearestLon(sun.lon - state.lon, VIEWS.thailand.sun),
      sunLat: sun.lat,
    };
  };
  const state = target();
  const keys = Object.keys(state) as (keyof CameraState)[];
  let flight: { from: CameraState; t: number; duration: number } | null = null;
  const user = { lon: 0, lat: 0, lonSpeed: 0, latSpeed: 0, x: 0, y: 0, smoothX: 0, smoothY: 0 };
  let drag: { x: number; y: number; at: number; moved: number } | null = null;

  function setView(next: GlobeView) {
    if (next === view) return;
    const leavesOrEntersWorld = view === "world" || next === "world";
    view = next;
    viewSince = time;
    const goal = target();
    const lon = nearestLon(state.lon + user.lon, goal.lon);
    flight = {
      // The sun is counted from the camera, so it has to give back what the visitor turned.
      from: { ...state, lat: state.lat + user.lat, lon, sun: nearestLon(state.lon + state.sun - lon, goal.sun) },
      t: 0,
      duration: reduceMotion ? 0 : leavesOrEntersWorld ? 3 : 2.2,
    };
    Object.assign(user, { lon: 0, lat: 0, lonSpeed: 0, latSpeed: 0 });
  }

  on("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY, at: e.timeStamp, moved: 0 };
    user.lonSpeed = user.latSpeed = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  });
  on("pointermove", (e) => {
    user.x = (e.offsetX / width) * 2 - 1;
    user.y = (e.offsetY / height) * 2 - 1;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const seconds = Math.max((e.timeStamp - drag.at) / 1000, 0.008);
    drag = { x: e.clientX, y: e.clientY, at: e.timeStamp, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
    if (view !== "world" || flight) return;
    const degrees = 95 / height;
    user.lon -= dx * degrees;
    user.lat = clamp(user.lat + dy * degrees, -75, 55);
    user.lonSpeed = clamp((-dx * degrees) / seconds, -70, 70);
    user.latSpeed = clamp((dy * degrees) / seconds, -40, 40);
  });
  on("pointerup", (e) => {
    if (!drag) return;
    const heldStill = e.timeStamp - drag.at > 80;
    if (heldStill || reduceMotion) user.lonSpeed = user.latSpeed = 0;
    // A press that did not move is a click: go in from the world, back out from Bangkok.
    if (drag.moved < 5 && view !== "thailand") onViewRequest("thailand");
    drag = null;
    canvas.style.cursor = "grab";
  });
  on("pointercancel", () => {
    drag = null;
    canvas.style.cursor = "grab";
  });

  // ---- Frame -----------------------------------------------------------------
  const up = new Vector3(0, 1, 0);
  const centre = new Vector3();
  const north = new Vector3();
  const east = new Vector3();
  const offset = new Vector3();
  const scratch = new Vector3();
  let hasDetail = false;

  function update(dt: number) {
    time += dt;
    if (!reduceMotion) uniforms.uTime.value = time;

    const goal = target();
    if (flight) {
      flight.t = flight.duration ? Math.min(1, flight.t + dt / flight.duration) : 1;
      const k = easeInOutCubic(flight.t);
      for (const key of keys) state[key] = flight.from[key] + (goal[key] - flight.from[key]) * k;
      // Distances span two orders of magnitude; blending their logarithms feels even.
      state.dist = flight.from.dist * (goal.dist / flight.from.dist) ** k;
      if (flight.t === 1) flight = null;
    } else Object.assign(state, goal);

    if (!drag && view === "world") {
      const lon = coast(user.lonSpeed, dt);
      const lat = coast(user.latSpeed, dt);
      user.lon += lon.moved;
      user.lat = clamp(user.lat + lat.moved, -75, 55);
      user.lonSpeed = lon.velocity;
      user.latSpeed = lat.velocity;
    }
    // A slow sway keeps Asia in view, instead of spinning off over the empty Pacific.
    const motion = reduceMotion ? 0 : 1;
    const sway = motion * (1 - state.focus) * Math.sin(time * 0.09) * SWAY_DEGREES;
    const follow = Math.min(1, dt * 2.5) * motion;
    user.smoothX += (user.x - user.smoothX) * follow;
    user.smoothY += (user.y - user.smoothY) * follow;

    place({ lat: clamp(state.lat + user.lat, -80, 80), lon: state.lon + user.lon + sway }, centre);
    north.copy(up).addScaledVector(centre, -centre.y).normalize();
    east.crossVectors(up, centre).normalize();
    const pitch = state.pitch - state.focus * user.smoothY * 0.06;
    const yaw = user.smoothX * (0.05 + 0.1 * state.focus);
    offset
      .copy(centre)
      .multiplyScalar(Math.cos(pitch))
      .addScaledVector(north, -Math.sin(pitch))
      .addScaledVector(east, yaw)
      .normalize();
    centre.multiplyScalar(state.focus);
    camera.position.copy(centre).addScaledVector(offset, state.dist);
    camera.near = clamp(state.dist * 0.1, 0.0005, 0.2);
    camera.up.copy(north);
    camera.lookAt(centre);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    place({ lat: state.sunLat, lon: state.lon + state.sun }, uniforms.uSun.value);
    const fade = reduceMotion ? 1 : dt / 0.6;
    uniforms.uHasDetail.value = hasDetail ? Math.min(1, uniforms.uHasDetail.value + fade) : 0;
    uniforms.uClouds.value = state.clouds;
    uniforms.uDetail.value = state.detail;
    uniforms.uDots.value = clamp((state.dots - 0.55) / 0.45, 0, 1) * uniforms.uHasDetail.value;
    uniforms.uMoon.value = state.moon;

    // On arrival the border draws itself, then light runs out to the cities.
    const since = reduceMotion ? Infinity : time - viewSince;
    borderMaterial.opacity = state.lines * 0.95;
    coastMaterial.opacity = state.lines * 0.3;
    if (border) {
      const drawn = view === "thailand" ? clamp((since - 0.9) / 2.2, 0, 1) : 1;
      border.geometry.instanceCount = Math.ceil(border.count * drawn);
      border.object.visible = state.lines > 0.01;
    }
    uShow.value = view === "thailand" ? clamp((since - 2.3) / 1.4, 0, 1) : 0;
    for (const arc of arcs) arc.visible = uShow.value > 0;

    place(view === "bangkok" ? HQ : BANGKOK, pulse.position);
    pulse.lookAt(scratch.copy(pulse.position).multiplyScalar(2));
    pulse.scale.setScalar(camera.position.distanceTo(pulse.position) * (view === "world" ? 0.13 : 0.16));
    uAlpha.value = isFacing(pulse.position.toArray(), camera.position.toArray()) ? 0.85 : 0;
  }

  function placePins() {
    const eye = camera.position.toArray();
    const arrived = !flight || flight.t > 0.82;
    for (const item of pins) {
      const { pin, element, position } = item;
      if (!element) continue;
      const show = pin.view === view && arrived && isFacing(position, eye);
      if (show !== item.shown) {
        element.toggleAttribute("data-on", show);
        item.shown = show;
      }
      if (!show) continue;
      scratch.set(...position).project(camera);
      const x = ((scratch.x + 1) / 2) * width;
      const y = ((1 - scratch.y) / 2) * height;
      element.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
  }
  cleanups.push(() => pins.forEach(({ element }) => element?.removeAttribute("data-on")));

  // Lower the resolution step by step when this device cannot hold the frame rate.
  let last = 0;
  let sampled = 0;
  let frames = 0;
  let frameMs = 0;
  function loop(now: number) {
    const elapsed = last ? (now - last) / 1000 : 0;
    last = now;
    update(Math.min(elapsed, 0.05));
    placePins();
    renderer.render(scene, camera);
    if (elapsed > 0.25) return; // back from a hidden tab
    sampled += elapsed;
    if (++frames < 60) return;
    frameMs = (sampled / frames) * 1000;
    sampled = frames = 0;
    if (frameMs > SLOW_FRAME_MS && ratio > 1) {
      ratio = Math.max(1, ratio - 0.25);
      uRatio.value = ratio;
      renderer.setPixelRatio(ratio);
    }
  }

  // ---- Load: enough to show the planet first, sharper images after ------------
  [uniforms.tDay.value, uniforms.tNight.value, uniforms.tOcean.value, uniforms.tCloud.value] =
    await Promise.all([
      loadTexture(day2k.src, "color"),
      loadTexture(night2k.src, "mask"),
      loadTexture(ocean.src, "mask"),
      loadTexture(clouds.src, "mask"),
    ]);
  uniforms.tDetail.value = uniforms.tGlow.value = uniforms.tNight.value;
  await renderer.compileAsync(scene, camera);
  signal.throwIfAborted();
  loop(0);
  renderer.setAnimationLoop(loop);

  // Extras are optional: if one fails, the globe carries on with what it has.
  const extra = (job: Promise<void>) => job.catch(() => {});
  void extra(
    (async () => {
      const [detail, glow] = await Promise.all([
        loadTexture(nightDetail.src, "mask"),
        loadTexture(nightDetailGlow.src, "mask"),
      ]);
      uniforms.tDetail.value = detail;
      uniforms.tGlow.value = glow;
      hasDetail = true;
    })(),
  );
  void extra(
    (async () => {
      const lines = await import("./assets/lines.json");
      if (!signal.aborted) addLines(lines.default);
    })(),
  );
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (!stacked.matches && memory >= 4 && renderer.capabilities.maxTextureSize >= 4096) {
    void extra(
      (async () => {
        const sharp = await loadTexture(day4k.src, "color");
        const previous = uniforms.tDay.value;
        uniforms.tDay.value = sharp;
        if (previous) {
          textures.delete(previous);
          previous.dispose();
        }
      })(),
    );
  }

  if (process.env.NODE_ENV !== "production") {
    // For measuring, and for capturing the still poster (see scripts/globe/capture-poster.mjs).
    Object.assign(window, {
      __globe: { clock, renderer, scene, camera, uniforms, textures, stars, pulse, user, stats: () => ({ frameMs, ratio }) },
    });
  }

  return { setView };
}
