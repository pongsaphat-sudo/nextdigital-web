"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Stars } from "@react-three/drei";
import * as THREE from "three";
import { feature } from "topojson-client";
import landTopology from "world-atlas/land-110m.json";

export type GlobeView = "world" | "thailand" | "bangkok";

type Place = { key: string; lat: number; lon: number };

// City-center level coordinates — fine for a stylized data-globe, not survey-grade GIS.
const BANGKOK: Place = { key: "bangkok", lat: 13.7563, lon: 100.5018 };
const CITIES: Place[] = [
  { key: "chiangmai", lat: 18.7883, lon: 98.9853 },
  { key: "khonkaen", lat: 16.4322, lon: 102.8236 },
  { key: "chonburi", lat: 13.3611, lon: 100.9847 },
  { key: "phuket", lat: 7.8804, lon: 98.3923 },
];
// offset: nudges the HTML label a few px away from its dot so closely-spaced
// districts fan out instead of stacking directly on top of each other.
const DISTRICTS: (Place & { hq?: boolean; offset: [number, number] })[] = [
  { key: "klongtoei", lat: 13.7222, lon: 100.5847, hq: true, offset: [0, -20] },
  { key: "sathorn", lat: 13.72, lon: 100.53, offset: [-70, 4] },
  { key: "sukhumvit", lat: 13.7375, lon: 100.5602, offset: [26, -22] },
  { key: "bangna", lat: 13.669, lon: 100.605, offset: [22, 30] },
  { key: "ladprao", lat: 13.8, lon: 100.57, offset: [-40, -34] },
  { key: "nonthaburi", lat: 13.8622, lon: 100.5142, offset: [-64, -14] },
  { key: "samutprakan", lat: 13.5991, lon: 100.5998, offset: [16, 52] },
];

const CAMERA_DISTANCE: Record<GlobeView, number> = {
  world: 2.7,
  thailand: 1.55,
  bangkok: 1.28,
};

// Kept comfortably inside the closest camera distance (bangkok) so the
// camera never ends up inside the atmosphere shell — that produced a
// distorted, blown-out ring filling the screen.
const ATMOSPHERE_SCALE = 1.09;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Matches three.js's default SphereGeometry UV parametrization exactly, so a
// lat/lon marker always lands on the same spot as the equirectangular
// texture drawn in buildEarthTextures() below.
function latLonToVector3(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const vMesh = (90 - lat) / 180;
  const uMesh = (lon + 180) / 360;
  const phi = uMesh * Math.PI * 2;
  const theta = vMesh * Math.PI;
  const x = -radius * Math.cos(phi) * Math.sin(theta);
  const y = radius * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

// Land tone shifts subtly from equator (rich cobalt) toward the poles (paler,
// suggesting ice caps) — a cheap but effective realism cue on a procedurally
// colored globe with no photographic texture.
function landColorForLat(lat: number): string {
  const t = Math.min(1, Math.abs(lat) / 75);
  const equator = { r: 0x3a, g: 0x6b, b: 0xb0 };
  const pole = { r: 0xd8, g: 0xe6, b: 0xf3 };
  const r = Math.round(equator.r + (pole.r - equator.r) * t);
  const g = Math.round(equator.g + (pole.g - equator.g) * t);
  const b = Math.round(equator.b + (pole.b - equator.b) * t);
  return `rgb(${r},${g},${b})`;
}

function buildLandGeometry() {
  const topology = landTopology as unknown as Parameters<typeof feature>[0];
  const land = feature(
    topology,
    (topology as unknown as { objects: { land: Parameters<typeof feature>[1] } }).objects.land,
  ) as unknown as {
    features: { geometry: { type: string; coordinates: number[][][] | number[][][][] } }[];
  };
  return land.features.flatMap((f) =>
    f.geometry.type === "Polygon"
      ? [f.geometry.coordinates as number[][][]]
      : (f.geometry.coordinates as number[][][][]),
  );
}

function fillPolygons(
  ctx: CanvasRenderingContext2D,
  polygons: number[][][][],
  width: number,
  height: number,
  colorForLat: (lat: number) => string,
) {
  for (const polygon of polygons) {
    // Approximate latitude band for this polygon from its first ring so we
    // can pick one fill color per shape (cheap stand-in for a per-pixel
    // gradient, avoids re-filling pixel by pixel).
    const sampleLat = polygon[0]?.[0]?.[1] ?? 0;
    ctx.fillStyle = colorForLat(sampleLat);
    ctx.beginPath();
    for (const ring of polygon) {
      ring.forEach(([lon, lat], i) => {
        const x = ((lon + 180) / 360) * width;
        const y = ((90 - lat) / 180) * height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
    }
    ctx.fill("evenodd");
  }
}

function buildEarthTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  // High enough that the "bangkok" close-up camera distance doesn't turn the
  // coastline into a blurry smear — this is vector data rasterized fresh, so
  // there's no real photographic detail lost by going bigger, just less blur.
  const width = 4096;
  const height = 2048;
  const polygons = buildLandGeometry();

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = width;
  colorCanvas.height = height;
  const colorCtx = colorCanvas.getContext("2d")!;
  // Ocean reads as clearly blue water (not near-black), with a subtle
  // brighter equatorial band for a touch of realism.
  const ocean = colorCtx.createLinearGradient(0, 0, 0, height);
  ocean.addColorStop(0, "#0a2f66");
  ocean.addColorStop(0.5, "#0f5fb0");
  ocean.addColorStop(1, "#0a2f66");
  colorCtx.fillStyle = ocean;
  colorCtx.fillRect(0, 0, width, height);
  fillPolygons(colorCtx, polygons, width, height, landColorForLat);

  // Ocean stays glossy (low roughness) so it picks up a soft specular sheen
  // from the directional light; land is matte.
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = width;
  roughCanvas.height = height;
  const roughCtx = roughCanvas.getContext("2d")!;
  roughCtx.fillStyle = "#3a3a3a";
  roughCtx.fillRect(0, 0, width, height);
  fillPolygons(roughCtx, polygons, width, height, () => "#e8e8e8");

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

function Atmosphere() {
  return (
    <mesh scale={ATMOSPHERE_SCALE}>
      <sphereGeometry args={[1, 48, 48]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
        uniforms={useMemo(() => ({ glowColor: { value: new THREE.Color("#33e6d6") } }), [])}
        vertexShader={`
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 glowColor;
          varying vec3 vNormal;
          void main() {
            float intensity = pow(0.56 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
            gl_FragColor = vec4(glowColor, clamp(intensity, 0.0, 1.0));
          }
        `}
      />
    </mesh>
  );
}

function PulsingDot({ reduceMotion, color }: { reduceMotion: boolean; color: string }) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const t0 = useRef(0);
  useEffect(() => {
    t0.current = Math.random();
  }, []);

  useFrame((_, delta) => {
    if (reduceMotion || !pulseRef.current) return;
    t0.current = (t0.current + delta / 1.8) % 1;
    pulseRef.current.scale.setScalar(1 + t0.current * 3.2);
    const mat = pulseRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = Math.max(0, 0.7 * (1 - t0.current));
  });

  return (
    <mesh ref={pulseRef}>
      <ringGeometry args={[0.01, 0.014, 24]} />
      <meshBasicMaterial color={color} transparent opacity={0.7} side={THREE.DoubleSide} />
    </mesh>
  );
}

function GlobePin({
  place,
  label,
  hq,
  hero,
  visible,
  onClick,
  occluder,
  reduceMotion,
  labelClassName,
  offset,
}: {
  place: Place;
  label: string;
  hq?: boolean;
  hero?: boolean;
  visible: boolean;
  onClick?: () => void;
  occluder: React.RefObject<THREE.Object3D | null>;
  reduceMotion: boolean;
  labelClassName: string;
  offset?: [number, number];
}) {
  const position = useMemo(
    () => latLonToVector3(place.lat, place.lon, hero ? 1.005 : 1.01),
    [place.lat, place.lon, hero],
  );
  const dotColor = hq || hero ? "#ffffff" : "#4064ff";

  return (
    <group position={position}>
      <Html
        occlude={[occluder as React.RefObject<THREE.Object3D>]}
        style={{
          opacity: visible ? 1 : 0,
          pointerEvents: visible && onClick ? "auto" : "none",
          transition: "opacity .4s ease",
        }}
        zIndexRange={[10, 0]}
      >
        <button
          type="button"
          onClick={onClick}
          disabled={!onClick}
          className={labelClassName}
          style={{
            cursor: onClick ? "pointer" : "default",
            transform: offset ? `translate(${offset[0]}px, ${offset[1]}px)` : undefined,
          }}
        >
          <span
            className="inline-block rounded-full"
            style={{
              width: hero ? 8 : 6,
              height: hero ? 8 : 6,
              background: dotColor,
              boxShadow: hero ? "0 0 8px 2px rgba(51,230,214,0.7)" : undefined,
            }}
          />
          {label}
        </button>
      </Html>
      {hero && <PulsingDot reduceMotion={reduceMotion} color="#33e6d6" />}
    </group>
  );
}

function EarthGroup({
  view,
  onBackgroundClick,
  onBangkokClick,
  reduceMotion,
  labelClassName,
  labels,
}: {
  view: GlobeView;
  onBackgroundClick: () => void;
  onBangkokClick: () => void;
  reduceMotion: boolean;
  labelClassName: string;
  labels: Record<string, string>;
}) {
  const { map, roughnessMap } = useMemo(() => buildEarthTextures(), []);
  const groupRef = useRef<THREE.Group>(null);
  const sphereRef = useRef<THREE.Mesh>(null);
  const { gl, camera } = useThree();

  const dragState = useRef({ dragging: false, dragged: false, lastX: 0, lastY: 0 });
  const prevView = useRef<GlobeView>("world");
  const transition = useRef<{
    active: boolean;
    t: number;
    duration: number;
    fromQuat: THREE.Quaternion;
    toQuat: THREE.Quaternion;
    fromZ: number;
    toZ: number;
    rotate: boolean;
  } | null>(null);

  // Kick off a rotate+zoom transition whenever the view changes.
  useEffect(() => {
    if (!groupRef.current) return;
    const leavingWorld = prevView.current === "world" && view !== "world";

    const fromZ = camera.position.z;
    const toZ = CAMERA_DISTANCE[view];

    let toQuat = groupRef.current.quaternion.clone();
    if (leavingWorld) {
      // Bring Bangkok (the Thailand focal point) to face the camera, no
      // matter where the user last dragged the globe.
      const base = latLonToVector3(BANGKOK.lat, BANGKOK.lon, 1);
      const currentWorldDir = base.clone().applyQuaternion(groupRef.current.quaternion).normalize();
      const delta = new THREE.Quaternion().setFromUnitVectors(currentWorldDir, new THREE.Vector3(0, 0, 1));
      toQuat = delta.multiply(groupRef.current.quaternion);
    }

    transition.current = {
      active: true,
      t: 0,
      duration: leavingWorld ? 1.8 : 1.1,
      fromQuat: groupRef.current.quaternion.clone(),
      toQuat,
      fromZ,
      toZ,
      rotate: leavingWorld,
    };
    prevView.current = view;
  }, [view, camera]);

  useEffect(() => {
    const dom = gl.domElement;
    function onDown(e: PointerEvent) {
      if (transition.current?.active) return;
      dragState.current.dragging = true;
      dragState.current.dragged = false;
      dragState.current.lastX = e.clientX;
      dragState.current.lastY = e.clientY;
      dom.setPointerCapture(e.pointerId);
    }
    function onMove(e: PointerEvent) {
      if (!dragState.current.dragging || !groupRef.current) return;
      const dx = e.clientX - dragState.current.lastX;
      const dy = e.clientY - dragState.current.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) dragState.current.dragged = true;
      groupRef.current.rotation.y += dx * 0.006;
      groupRef.current.rotation.x = Math.max(
        -1.1,
        Math.min(1.1, groupRef.current.rotation.x + dy * 0.006),
      );
      dragState.current.lastX = e.clientX;
      dragState.current.lastY = e.clientY;
    }
    function onUp() {
      dragState.current.dragging = false;
      if (!dragState.current.dragged) onBackgroundClick();
    }
    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointermove", onMove);
    dom.addEventListener("pointerup", onUp);
    return () => {
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("pointerup", onUp);
    };
  }, [gl, onBackgroundClick]);

  useFrame((state, delta) => {
    const tr = transition.current;
    if (tr?.active && groupRef.current) {
      tr.t = Math.min(1, tr.t + delta / tr.duration);
      const eased = easeInOutCubic(tr.t);
      if (tr.rotate) {
        groupRef.current.quaternion.slerpQuaternions(tr.fromQuat, tr.toQuat, eased);
      }
      state.camera.position.z = tr.fromZ + (tr.toZ - tr.fromZ) * eased;
      if (tr.t >= 1) tr.active = false;
      return;
    }
    if (view === "world" && !dragState.current.dragging && !reduceMotion && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.09;
    }
  });

  return (
      <group ref={groupRef} rotation={[-0.15, 0.4, 0]}>
        <mesh ref={sphereRef}>
          <sphereGeometry args={[1, 64, 64]} />
          <meshStandardMaterial map={map} roughnessMap={roughnessMap} metalness={0.15} />
        </mesh>
        <Atmosphere />

        <GlobePin
          place={BANGKOK}
          label={labels.country ?? ""}
          hero
          visible={view === "world"}
          occluder={sphereRef}
          reduceMotion={reduceMotion}
          labelClassName={labelClassName}
        />

        {CITIES.map((c) => (
          <GlobePin
            key={c.key}
            place={c}
            label={labels[c.key] ?? c.key}
            visible={view === "thailand"}
            occluder={sphereRef}
            reduceMotion={reduceMotion}
            labelClassName={labelClassName}
          />
        ))}
        <GlobePin
          place={BANGKOK}
          label={labels.bangkok ?? BANGKOK.key}
          hero
          visible={view === "thailand" || view === "bangkok"}
          onClick={view === "thailand" ? onBangkokClick : undefined}
          occluder={sphereRef}
          reduceMotion={reduceMotion}
          labelClassName={labelClassName}
        />

        {DISTRICTS.map((d) => (
          <GlobePin
            key={d.key}
            place={d}
            label={labels[d.key] ?? d.key}
            hq={d.hq}
            visible={view === "bangkok"}
            occluder={sphereRef}
            reduceMotion={reduceMotion}
            labelClassName={labelClassName}
            offset={d.offset}
          />
        ))}
      </group>
  );
}

export default function EarthGlobe({
  view,
  onBackgroundClick,
  onBangkokClick,
  labels,
}: {
  view: GlobeView;
  onBackgroundClick: () => void;
  onBangkokClick: () => void;
  labels: Record<string, string>;
}) {
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const labelClassName =
    "flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-[rgba(7,10,19,0.65)] px-2 py-0.5 text-[10px] text-white/80 backdrop-blur";

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 2.7], fov: 42 }}
      gl={{ antialias: true, alpha: true }}
      className="cursor-grab active:cursor-grabbing"
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 2, 4]} intensity={1.6} />
      <directionalLight position={[-3, -1.5, -3]} intensity={0.22} color="#5b8fd9" />
      <EarthGroup
        view={view}
        onBackgroundClick={onBackgroundClick}
        onBangkokClick={onBangkokClick}
        reduceMotion={reduceMotion}
        labelClassName={labelClassName}
        labels={labels}
      />
      {!reduceMotion && (
        <Stars radius={60} depth={20} count={1200} factor={1.2} saturation={0} fade speed={0.3} />
      )}
    </Canvas>
  );
}
