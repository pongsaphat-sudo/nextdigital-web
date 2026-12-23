// Turns two NASA images and world-atlas map data into the home page globe's assets.
// Only needed when the imagery changes; the results are committed.
//
//   1. Save the sources (public NASA imagery, not committed) in scripts/globe/source/
//        day.jpg    <base>/bmng/bmng-topography-bathymetry/december/world.topo.bathy.200412.3x5400x2700.jpg
//        night.jpg  <base>/imagerecords/144000/144898/BlackMarble_2016_3km.jpg
//      where <base> is https://assets.science.nasa.gov/content/dam/science/esd/eo/images
//   2. node scripts/globe/build-textures.mjs            (everything)
//      node scripts/globe/build-textures.mjs night      (one task: day, night, ocean, clouds, lines)
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { feature, mesh } from "topojson-client";

const require = createRequire(import.meta.url);
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const out = (p) => here(`../../src/components/home/globe/assets/${p}`);
const atlas = (n) => JSON.parse(readFileSync(require.resolve(`world-atlas/${n}.json`)));
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const gray = (buf, width, height) => sharp(buf, { raw: { width, height, channels: 1 } });

// Region that gets its own high-resolution night texture (keep in sync with REGION in places.ts).
const REGION = { west: 88, east: 114, south: 2, north: 24 };

const tasks = {
  async day() {
    const src = () => sharp(here("source/day.jpg"));
    await Promise.all([
      src().resize(4096, 2048).webp({ quality: 78 }).toFile(out("day-4k.webp")),
      src().resize(2048, 1024).webp({ quality: 76 }).toFile(out("day-2k.webp")),
    ]);
  },

  // Black Marble has a bluish landmass under the lights; keep only the lights.
  async night() {
    const { data, info } = await sharp(here("source/night.jpg")).raw().toBuffer({ resolveWithObject: true });
    const { width, height, channels } = info;
    const lights = Buffer.alloc(width * height);
    for (let i = 0, j = 0; i < lights.length; i++, j += channels) {
      const r = data[j], g = data[j + 1], b = data[j + 2];
      lights[i] = (0.5 * r + 0.4 * g + 0.1 * b) * smooth(0, 22, r - 0.8 * b);
    }
    const px = width / 360;
    const crop = {
      left: Math.round((REGION.west + 180) * px),
      top: Math.round((90 - REGION.north) * px),
      width: Math.round((REGION.east - REGION.west) * px),
      height: Math.round((REGION.north - REGION.south) * px),
    };
    // Averaging dims isolated city pixels, so lift the downsized versions.
    const world = (w, gain, q) =>
      gray(lights, width, height).resize(w, w / 2).linear(gain, 0).toColourspace("b-w").webp({ quality: q });
    await Promise.all([
      world(2048, 1.9, 88).toFile(out("night-2k.webp")),
      gray(lights, width, height).extract(crop).resize(1024, 1024, { fit: "fill", kernel: "cubic" })
        .toColourspace("b-w").webp({ quality: 92 }).toFile(out("night-sea.webp")),
      // Pre-blurred halo: smooth at any zoom, unlike sampling a coarse mip level.
      gray(lights, width, height).extract(crop).resize(512, 512, { fit: "fill" }).blur(5).linear(1.5, 0)
        .toColourspace("b-w").webp({ quality: 80 }).toFile(out("night-sea-glow.webp")),
    ]);
  },

  // White = water. Rings are unwrapped across the 180° meridian and drawn three
  // times; drawing them as-is smears a stripe around the world at Fiji's latitude.
  async ocean() {
    const w = 2048, h = 1024;
    const topo = atlas("land-50m");
    const fc = feature(topo, topo.objects.land);
    const polys = fc.features.flatMap((f) =>
      f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates);
    let d = "";
    for (const poly of polys) for (const ring of poly) {
      let shift = 0;
      const pts = ring.map(([lon, lat], i) => {
        if (i && lon - ring[i - 1][0] > 180) shift -= 360;
        if (i && lon - ring[i - 1][0] < -180) shift += 360;
        return [lon + shift, lat];
      });
      // Antarctica wraps the pole: its unwrapped ring never closes, so close it below the map.
      if (Math.abs(pts.at(-1)[0] - pts[0][0]) > 180) pts.push([pts.at(-1)[0], -95], [pts[0][0], -95]);
      for (const off of [-360, 0, 360])
        d += "M" + pts.map(([x, y]) => `${(((x + off + 180) / 360) * w).toFixed(1)} ${(((90 - y) / 180) * h).toFixed(1)}`).join("L") + "Z";
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000" fill-rule="evenodd"/></svg>`;
    await sharp(Buffer.from(svg), { unlimited: true }).toColourspace("b-w").webp({ quality: 70 }).toFile(out("ocean.webp"));
  },

  // Procedural cloud cover, sampled in 3D so it has no seam or pole pinching.
  async clouds() {
    const w = 2048, h = 1024;
    const perm = new Uint8Array(512);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [p[i], p[k]] = [p[k], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    const val = Float32Array.from({ length: 256 }, () => rnd() * 2 - 1);
    const at = (x, y, z) => val[perm[perm[perm[x & 255] + (y & 255)] + (z & 255)]];
    const noise = (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
      let u = x - X, v = y - Y, t = z - Z;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); t = t * t * (3 - 2 * t);
      const l = (a, b, k) => a + (b - a) * k;
      return l(
        l(l(at(X, Y, Z), at(X + 1, Y, Z), u), l(at(X, Y + 1, Z), at(X + 1, Y + 1, Z), u), v),
        l(l(at(X, Y, Z + 1), at(X + 1, Y, Z + 1), u), l(at(X, Y + 1, Z + 1), at(X + 1, Y + 1, Z + 1), u), v), t);
    };
    const fbm = (x, y, z, oct) => {
      let a = 0.5, s = 0;
      for (let i = 0; i < oct; i++) { s += a * noise(x, y, z); x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 3.1; a *= 0.53; }
      return s;
    };
    const cover8 = Buffer.alloc(w * h);
    for (let j = 0; j < h; j++) {
      const lat = 90 - ((j + 0.5) / h) * 180, th = (lat * Math.PI) / 180, c = Math.cos(th), y = Math.sin(th);
      // Wet belt near the equator, dry subtropics, stormy mid-latitudes.
      const belt = 0.16 * Math.exp(-(((lat - 4) / 9) ** 2)) - 0.13 * Math.exp(-(((Math.abs(lat) - 24) / 10) ** 2))
        + 0.17 * Math.exp(-(((Math.abs(lat) - 54) / 14) ** 2));
      for (let i = 0; i < w; i++) {
        const lo = ((i + 0.5) / w) * Math.PI * 2, x = c * Math.cos(lo), z = c * Math.sin(lo);
        const wx = fbm(x * 2.2 + 9, y * 2.2, z * 2.2, 4), wz = fbm(x * 2.2, y * 2.2 + 31, z * 2.2 + 4, 4);
        // Stretch along latitude and bend with the warp: reads as wind-sheared fronts.
        const n = fbm(x * 3 + wx * 2.1, y * 5.2 + wz * 1.5, z * 3 + wx * 1.7 - wz, 8);
        const wisps = fbm(x * 14 + wz * 5, y * 22 + wx * 4, z * 14, 5);
        const cover = smooth(0.02, 0.5, n + belt + wisps * 0.24);
        cover8[j * w + i] = 255 * Math.pow(cover, 1.15);
      }
    }
    await gray(cover8, w, h).toColourspace("b-w").webp({ quality: 66 }).toFile(out("clouds.webp"));
  },

  // Crisp vector coast/borders for the zoomed-in views, as [lon,lat,...] strips.
  async lines() {
    const topo = atlas("countries-10m");
    const all = topo.objects.countries;
    const th = all.geometries.find((g) => g.id === "764");
    const strips = (ml, minStep) => {
      const res = [];
      for (const line of ml.coordinates) {
        let cur = [], last = null;
        const flush = () => { if (cur.length >= 6) res.push(cur); cur = []; last = null; };
        line.forEach(([lon, lat], i) => {
          if (lon < 89 || lon > 113 || lat < 0 || lat > 25) return flush();
          if (last && i < line.length - 1 && Math.hypot(lon - last[0], lat - last[1]) < minStep) return;
          cur.push(+lon.toFixed(3), +lat.toFixed(3)); last = [lon, lat];
        });
        flush();
      }
      return res;
    };
    const touches = (a, b) => a === th || b === th;
    writeFileSync(out("lines.json"), JSON.stringify({
      thailand: strips(mesh(topo, all, touches), 0.02),
      others: strips(mesh(topo, all, (a, b) => !touches(a, b)), 0.05),
    }));
  },
};

const wanted = process.argv.slice(2);
await Promise.all((wanted.length ? wanted : Object.keys(tasks)).map((name) => tasks[name]()));
