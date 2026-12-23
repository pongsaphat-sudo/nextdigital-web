import assert from "node:assert/strict";
import { test } from "node:test";
import { clamp, coast, distanceForRadius, easeInOutCubic, isFacing, latLonToXyz, nearestLon } from "./math.ts";

const near = (actual, expected, eps = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < eps, `${actual} is not within ${eps} of ${expected}`);

test("latLonToXyz matches the sphere's texture mapping", () => {
  const cases = [[0, 0, [1, 0, 0]], [0, 90, [0, 0, -1]], [0, -90, [0, 0, 1]], [90, 0, [0, 1, 0]]];
  for (const [lat, lon, expected] of cases)
    latLonToXyz(lat, lon).forEach((v, i) => near(v, expected[i]));
  const [x, y, z] = latLonToXyz(13.7563, 100.5018, 2);
  near(Math.hypot(x, y, z), 2);
  near((Math.asin(y / 2) * 180) / Math.PI, 13.7563);
  near((Math.atan2(-z, x) * 180) / Math.PI, 100.5018);
});

test("nearestLon keeps the meridian and takes the short way round", () => {
  assert.equal(nearestLon(-201, 101), 159);
  assert.equal(nearestLon(101, 101), 101);
  assert.equal(nearestLon(461, 101), 101);
  for (const lon of [-1000, -190, 0, 77, 283, 999]) {
    const r = nearestLon(lon, 101);
    assert.ok(Math.abs(r - 101) <= 180);
    near((((r - lon) % 360) + 360) % 360, 0);
  }
});

test("isFacing hides places beyond the horizon at every zoom", () => {
  const bangkok = latLonToXyz(13.7563, 100.5018);
  assert.equal(isFacing(bangkok, latLonToXyz(15, 101, 3.35)), true);
  assert.equal(isFacing(bangkok, latLonToXyz(15, -79, 3.35)), false);
  const low = latLonToXyz(13.705, 100.56, 1.031);
  for (const [lat, lon] of [[13.8622, 100.5142], [13.5991, 100.5998]])
    assert.equal(isFacing(latLonToXyz(lat, lon), low), true);
  assert.equal(isFacing(latLonToXyz(18.7883, 98.9853), latLonToXyz(-40, 100, 1.031)), false);
});

test("distanceForRadius inverts the projected outline of the planet", () => {
  for (const distance of [2.7, 3.35, 6.3]) {
    const h = 810, fov = 38;
    const radius = ((h / 2) * Math.tan(Math.asin(1 / distance))) / Math.tan((fov / 2) * (Math.PI / 180));
    near(distanceForRadius(radius, h, fov), distance);
  }
  near(distanceForRadius(0.4542 * 810, 810, 38), 3.35, 0.01);
});

test("coast travels the same distance at any frame rate and comes to rest", () => {
  const run = (steps) => {
    let velocity = 60, total = 0;
    for (let i = 0; i < steps; i++) {
      const r = coast(velocity, 1 / steps);
      total += r.moved;
      velocity = r.velocity;
    }
    return total;
  };
  near(run(30), run(1));
  near(run(120), run(1));
  assert.ok(coast(70, 10).moved < 20.1, "a full-speed flick stays under a 20 degree glide");
});

test("easing and clamp hold their end points", () => {
  assert.deepEqual([0, 0.5, 1].map(easeInOutCubic), [0, 0.5, 1]);
  assert.deepEqual([clamp(-1, 0, 2), clamp(1, 0, 2), clamp(3, 0, 2)], [0, 1, 2]);
});
