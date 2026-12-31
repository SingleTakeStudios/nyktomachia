/**
 * Pure island generator: heightfield + road distance field. No three.js or DOM, so it runs in a Web Worker and in unit tests.
 * Physics and rendering read the same grid, which is why wheels and feet always touch the visible ground.
 */
import {ATHENS, CITY, HALF_WORLD, WORLD_SEED, WORLD_SIZE} from '../config.ts';
import {clamp, fbm, lerp, noise2, smoothstep} from '../core/math.ts';
import {
  MOUNTAIN,
  SITES,
  TOWNS,
  townDistance,
  RUNWAY,
  runwayDistance,
} from './layout.ts';
import type {RoadNetwork} from './roads.ts';
import type {CityMesh} from './realcity/buildings.ts';
import {relief} from './athens/relief.ts';
import {measured, shore} from './realcity/ground.ts';

export const GRID = 2049;
export const CELL = WORLD_SIZE / (GRID - 1); // 5 m, or 2.5 m in the cities
const S = WORLD_SEED % 1000;

export interface WorldData {
  height: Float32Array;
  /** Per grid point: signed lateral offset, distance along edge (from nearest end), unsigned distance, half width (+100 if urban). */
  road: Float32Array;
  /** Only in a real city: every building, ready to draw. */
  city?: CityMesh;
}

const BAYS: [number, number, number][] = [
  [350, 4020, 960],
  [-3960, 1900, 850],
  [-4180, -900, 890],
  [-250, -4560, 900],
  [3500, -3700, 1050],
  [4350, 700, 620],
  [2300, 4150, 700],
];
const ISLETS: [number, number, number][] = [
  [-3500, 3650, 330],
  [-4100, 3300, 190],
  [3650, -3350, 280],
  [700, 3900, 150],
  [4500, 2700, 260],
];

/** Coastline radius for a direction, before local noise. */
function shoreDistance(x: number, z: number): number {
  const r = Math.hypot(x, z) || 1,
    dx = x / r,
    dz = z / r;
  const R =
    3980 +
    620 * fbm(dx * 1.5 + 9, dz * 1.5, 3, S) +
    90 * noise2(x / 420, z / 420, S + 9);
  let d = R - r;
  // Bays put the towns on the waterfront; the min() keeps the shoreline a true distance.
  const wobble = 45 * noise2(x / 260, z / 260, S + 11);
  for (const [bx, bz, br] of BAYS)
    d = Math.min(d, Math.hypot(x - bx, z - bz) - br + wobble);
  for (const [ix, iz, ir] of ISLETS)
    d = Math.max(d, ir - Math.hypot(x - ix, z - iz) + wobble);
  return d;
}

/** Natural terrain before towns and roads are cut in. */
export function naturalHeight(x: number, z: number): number {
  const d = shoreDistance(x, z);
  if (d < -700) return -42;
  if (d < 0) return Math.max(-42, d * 0.055 - 0.4);
  const inland = smoothstep(150, 1500, d);
  let h = Math.min(d * 0.045, 5) + inland * 10;
  const rolling = fbm(x / 900, z / 900, 5, S + 20) * 0.5 + 0.35;
  h += inland * Math.max(0, rolling) * 125;
  const md = Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z) / MOUNTAIN.radius;
  if (md < 1) {
    const cone = (1 - md) ** 1.75,
      ridge = 1 - Math.abs(fbm(x / 520, z / 520, 5, S + 40)) * 2.2;
    const crater = smoothstep(0.12, 0.02, md) * 150;
    h += cone * MOUNTAIN.height * lerp(0.72, 1.12, ridge) - crater;
  }
  return h;
}

const townHeights = TOWNS.map(t => clamp(naturalHeight(t.x, t.z), 5, 60));
export const runwayHeight = clamp(naturalHeight(RUNWAY.x, RUNWAY.z), 8, 80);
const siteHeights = SITES.map(s => clamp(naturalHeight(s.x, s.z), 5, 420));
TOWNS.forEach((t, i) => {
  if (t.style === 'city' || t.style === 'beach') townHeights[i] = 6;
});

export function baseHeight(x: number, z: number): number {
  if (CITY) return ATHENS ? relief(x, z) : measured(x, z);
  let h = naturalHeight(x, z);
  for (let i = 0; i < TOWNS.length; i++) {
    const d = townDistance(TOWNS[i]!, x, z);
    if (d < 320) h = lerp(townHeights[i]!, h, smoothstep(25, 320, d));
  }
  for (let i = 0; i < SITES.length; i++) {
    const s = SITES[i]!;
    if (!s.flat) continue;
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < s.flat * 3)
      h = lerp(siteHeights[i]!, h, smoothstep(s.flat, s.flat * 3, d));
  }
  const d = runwayDistance(x, z);
  if (d < 240) h = lerp(runwayHeight, h, smoothstep(0, 240, d));
  return h;
}

/** Road surface height per polyline point: smoothed along the road so hills become drivable grades. */
function roadProfiles(net: RoadNetwork): Float32Array[] {
  const nodeH = net.nodes.map(n => Math.max(baseHeight(n.x, n.z), 3));
  return net.edges.map(e => {
    const n = e.pts.length / 2,
      h = new Float32Array(n);
    for (let i = 0; i < n; i++)
      h[i] = Math.max(baseHeight(e.pts[i * 2]!, e.pts[i * 2 + 1]!), 3);
    h[0] = nodeH[e.a]!;
    h[n - 1] = nodeH[e.b]!;
    for (let k = 0; k < 60; k++)
      for (let i = 1; i < n - 1; i++)
        h[i] = (h[i - 1]! + h[i]! * 2 + h[i + 1]!) / 4;
    return h;
  });
}

export function generateWorld(
  net: RoadNetwork,
  progress: (f: number) => void = () => {},
): WorldData {
  const height = new Float32Array(GRID * GRID),
    road = new Float32Array(GRID * GRID * 4);
  for (let j = 0; j < GRID; j++) {
    const z = j * CELL - HALF_WORLD;
    for (let i = 0; i < GRID; i++)
      height[j * GRID + i] = baseHeight(i * CELL - HALF_WORLD, z);
    if (j % 128 === 0) progress((j / GRID) * 0.8);
  }

  const REACH = CITY ? 20 : 48,
    SHOULDER = CITY ? 3 : 6,
    FAR = 60;
  const owner = new Float32Array(GRID * GRID).fill(FAR),
    weight = new Float32Array(GRID * GRID),
    level = new Float32Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) road[i * 4 + 2] = FAR;
  const profiles = roadProfiles(net);
  for (const e of net.edges) {
    const prof = profiles[e.id]!,
      p = e.pts;
    let along = 0;
    for (let k = 0; k < p.length / 2 - 1; k++) {
      const ax = p[k * 2]!,
        az = p[k * 2 + 1]!,
        bx = p[k * 2 + 2]!,
        bz = p[k * 2 + 3]!;
      const dx = bx - ax,
        dz = bz - az,
        l = Math.hypot(dx, dz);
      const i0 = gridIndex(Math.min(ax, bx) - REACH),
        i1 = gridIndex(Math.max(ax, bx) + REACH) + 1;
      const j0 = gridIndex(Math.min(az, bz) - REACH),
        j1 = gridIndex(Math.max(az, bz) + REACH) + 1;
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = i * CELL - HALF_WORLD,
            z = j * CELL - HALF_WORLD;
          const t = clamp(((x - ax) * dx + (z - az) * dz) / (l * l), 0, 1);
          const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
          if (d > REACH) continue;
          const q = j * GRID + i,
            w = 1 / (d + 0.5) ** 3;
          weight[q]! += w;
          level[q]! += w * lerp(prof[k]!, prof[k + 1]!, t);
          const reach = !CITY
            ? d
            : d - e.half - (!e.walk && d < e.half + CELL * 1.6 ? 100 : 0); // a footpath beside a wide street must not cut into its asphalt or kerb
          if (reach < owner[q]!) {
            owner[q] = reach;
            const s = along + l * t;
            road[q * 4] = ((x - ax) * dz - (z - az) * dx) / l;
            road[q * 4 + 1] = Math.min(s, e.len - s);
            road[q * 4 + 2] = d;
            road[q * 4 + 3] = e.half + (e.walk ? 200 : e.urban ? 100 : 0);
          }
        }
      along += l;
    }
  }
  for (let q = 0; q < GRID * GRID; q++) {
    if (!weight[q]) continue;
    const half = road[q * 4 + 3]! % 100;
    height[q] = lerp(
      level[q]! / weight[q]!,
      height[q]!,
      smoothstep(half + SHOULDER, REACH, road[q * 4 + 2]!),
    );
  }
  if (CITY)
    for (let q = 0; q < GRID * GRID; q++)
      height[q] = shore(height[q]!, q % GRID, Math.floor(q / GRID), GRID);
  progress(1);
  return {height, road};
}

export const gridIndex = (v: number) =>
  clamp(Math.floor((v + HALF_WORLD) / CELL), 0, GRID - 2);

/** Height on the same triangulation the renderer draws (split along the +x/+z diagonal). */
export function sampleHeight(h: Float32Array, x: number, z: number): number {
  const fx = clamp((x + HALF_WORLD) / CELL, 0, GRID - 1.001),
    fz = clamp((z + HALF_WORLD) / CELL, 0, GRID - 1.001);
  const i = Math.floor(fx),
    j = Math.floor(fz),
    u = fx - i,
    v = fz - j,
    q = j * GRID + i;
  const a = h[q]!,
    b = h[q + 1]!,
    c = h[q + GRID]!,
    d = h[q + GRID + 1]!;
  return u > v ? a + (b - a) * u + (d - b) * v : a + (d - c) * u + (c - a) * v;
}
