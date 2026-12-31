import {clamp, lerp} from '../../core/math.ts';
import {cityMap} from './map.ts';

type P = readonly (readonly number[])[];
/** Distance to the edge of an outline, negative inside. */
export function outline(p: P, x: number, z: number): number {
  let d = Infinity,
    inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[j] as [number, number],
      [bx, bz] = p[i] as [number, number],
      dx = bx - ax,
      dz = bz - az,
      t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z));
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax)
      inside = !inside;
  }
  return inside ? -d : d;
}
/** Middle and long axis of an outline. */
export function frame(p: P) {
  let x = 0,
    z = 0,
    xx = 0,
    xz = 0,
    zz = 0;
  for (const q of p) {
    x += q[0]! / p.length;
    z += q[1]! / p.length;
  }
  for (const q of p) {
    const a = q[0]! - x,
      b = q[1]! - z;
    xx += a * a;
    xz += a * b;
    zz += b * b;
  }
  const a = Math.atan2(2 * xz, xx - zz) / 2;
  return {x, z, ux: Math.cos(a), uz: Math.sin(a)};
}

const cubic = (a: number, b: number, c: number, d: number, t: number) =>
  b +
  0.5 *
    t *
    (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

/** The measured ground, before anything is cut into it. */
export function measured(x: number, z: number): number {
  const m = cityMap(),
    n = m.heights,
    fx = clamp(((x + m.size / 2) / m.size) * (n - 1), 0, n - 1.001),
    fz = clamp(((z + m.size / 2) / m.size) * (n - 1), 0, n - 1.001),
    i = Math.floor(fx),
    j = Math.floor(fz),
    at = (a: number, b: number) =>
      m.height[clamp(b, 0, n - 1) * n + clamp(a, 0, n - 1)]!,
    row = (b: number) =>
      cubic(at(i - 1, b), at(i, b), at(i + 1, b), at(i + 2, b), fx - i);
  return cubic(row(j - 1), row(j), row(j + 1), row(j + 2), fz - j);
}

/** The quay stands this high above the water; the bed drops away at its foot. */
export const QUAY = 2.6;
/** How high the ice of a frozen river is. */ export const ICE = 0.3;
/** Metres from the coast at a point of the terrain grid, positive on land; null for a city without a sea. */
const coast = (i: number, j: number, n: number): number | null => {
  const s = cityMap().shore ?? cityMap().ice;
  return s && s.length === n * n ? (s[j * n + i]! - 128) / 8 : null;
};
/** Cuts the sea into finished ground, after the streets, so that a road along the water leaves the quay standing. */
export function shore(h: number, i: number, j: number, n: number): number {
  const d = coast(i, j, n);
  return d === null
    ? h
    : d >= 0
      ? lerp(QUAY, Math.max(h, QUAY), clamp((d - 1.5) / 9, 0, 1))
      : cityMap().ice
        ? lerp(QUAY, ICE, clamp(-d / 2.5, 0, 1))
        : d > -2.5
          ? lerp(QUAY, -4.5, -d / 2.5)
          : lerp(-4.5, -26, clamp((-d - 2.5) / 13, 0, 1));
}
