// Makes the still globes shown while the 3D loads, one for every three hours of the Thai
// day, by photographing the real scene.
// Run again after changing the look of the world view.
//
//   1. npm run dev, and open the home page in a window at least 768 px wide
//   2. node scripts/globe/capture-poster.mjs
//   3. In the page's console:  await import("http://localhost:3299/capture.js")
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { latLonToXyz, POSTER_HOURS } from "../../src/components/home/globe/math.ts";
import { VIEWS } from "../../src/components/home/globe/places.ts";

// `distance` is the camera distance the page ends up with in each layout. Rendered
// large, then scaled down to `size` for smooth edges. Keep each file near 60 KB or less.
const POSTERS = { desktop: { distance: 3.35, size: 1000 }, phone: { distance: 6.3, size: 800 } };
const RENDER_SIZE = 1600;
const FRAME_SCALE = 1.24; // the image is this much larger than the planet, to fit its glow

const { world } = VIEWS;
const setup = {
  posters: POSTERS,
  scale: FRAME_SCALE,
  size: RENDER_SIZE,
  eye: latLonToXyz(world.lat, world.lon),
  // Lit as at the equinox, halfway between the seasons. Thai time is that of longitude 105.
  suns: Array.from({ length: 24 / POSTER_HOURS }, (_, slot) =>
    latLonToXyz(0, 105 + 180 - (slot + 0.5) * POSTER_HOURS * 15),
  ),
};

async function capture({ posters, scale, size, eye, suns }) {
  const { renderer, scene, camera, uniforms, stars, pulse } = window.__globe;
  renderer.setAnimationLoop(null);
  stars.visible = pulse.visible = false;
  uniforms.uTime.value = 0;
  renderer.setPixelRatio(1);
  camera.clearViewOffset();
  camera.aspect = 1;
  camera.near = 0.2;
  camera.up.set(0, 1, 0);
  for (const [name, { distance }] of Object.entries(posters)) {
    camera.position.set(...eye).multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
    camera.fov = (360 / Math.PI) * Math.atan(scale * Math.tan(Math.asin(1 / distance)));
    camera.updateProjectionMatrix();
    renderer.setSize(size, size, false);
    for (const [slot, sun] of suns.entries()) {
      uniforms.uSun.value.set(...sun);
      renderer.render(scene, camera);
      const png = await new Promise((done) => renderer.domElement.toBlob(done, "image/png"));
      await fetch(`http://localhost:3299/${name}-${slot}`, { method: "POST", body: png });
    }
  }
  location.reload();
}

const pending = new Set(Object.keys(POSTERS).flatMap((name) => setup.suns.map((_, slot) => `${name}-${slot}`)));
const server = createServer(async (req, res) => {
  const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
  const name = req.url.slice(1);
  if (name === "capture.js") {
    res.writeHead(200, { ...headers, "Content-Type": "text/javascript" });
    return res.end(`await (${capture})(${JSON.stringify(setup)});`);
  }
  if (req.method === "POST" && pending.has(name)) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const file = fileURLToPath(new URL(`../../src/components/home/globe/assets/poster-${name}.webp`, import.meta.url));
    const image = sharp(Buffer.concat(chunks)).resize(POSTERS[name.split("-")[0]].size);
    const saved = await image.webp({ quality: 60, alphaQuality: 50, effort: 6 }).toFile(file);
    console.log(`poster-${name}.webp  ${(saved.size / 1024).toFixed(0)} KB`);
    pending.delete(name);
  }
  res.writeHead(204, headers).end();
  if (!pending.size) server.close(() => process.exit());
});
server.listen(3299, "127.0.0.1", () => console.log('Ready. In the page console: await import("http://localhost:3299/capture.js")'));
