/** Geometry behind the home page globe. The planet is a unit sphere at the origin. */
export type Vec3 = [number, number, number];

const RAD = Math.PI / 180;

export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

/** Matches three's SphereGeometry UVs, so a place lands on its spot in the map images. */
export function latLonToXyz(lat: number, lon: number, radius = 1): Vec3 {
  const phi = (lon + 180) * RAD;
  const theta = (90 - lat) * RAD;
  return [
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
  ];
}

/** The same meridian, expressed within 180 degrees of `reference`. */
export function nearestLon(lon: number, reference: number): number {
  const turn = (((lon - reference + 180) % 360) + 360) % 360;
  return reference + turn - 180;
}

/**
 * Whether a point on the ground is on the camera's side of the horizon. One dot
 * product per label; the small margin hides labels just before they reach the edge.
 */
export function isFacing(point: Vec3, camera: Vec3): boolean {
  const distance = Math.hypot(...camera);
  const horizon = 1 / distance;
  const cos = (point[0] * camera[0] + point[1] * camera[1] + point[2] * camera[2]) / distance;
  return cos > horizon + 0.03 * (1 - horizon);
}

/** Camera distance at which the planet's outline has the given radius on screen. */
export function distanceForRadius(radiusPx: number, viewportHeight: number, fovDeg: number): number {
  const slope = (radiusPx * Math.tan((fovDeg / 2) * RAD)) / (viewportHeight / 2);
  return 1 / Math.sin(Math.atan(slope));
}

const FRICTION = 3.5;

/** Glide after a flick, integrated exactly so it does not depend on the frame rate. */
export function coast(velocity: number, dt: number): { moved: number; velocity: number } {
  const decay = Math.exp(-FRICTION * dt);
  return { moved: (velocity * (1 - decay)) / FRICTION, velocity: velocity * decay };
}
