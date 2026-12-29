import { RUNWAY, TOWNS, townDistance } from './layout.ts';
import type { World } from './world.ts';
import { CITY, HALF_WORLD } from '../config.ts';
import { cityMap, groundAt } from './realcity/map.ts';
import { CELL, GRID } from './worldgen.ts';

/** What is underfoot. Follows the same rules that paint the ground in `terrain.ts`. */
export type Ground = 'asphalt' | 'stone' | 'grass' | 'dirt' | 'sand' | 'rock' | 'water' | 'metal' | 'slime';
export const GROUNDS: readonly Ground[] = ['asphalt', 'stone', 'grass', 'dirt', 'sand', 'rock', 'water', 'metal', 'slime'];

export function surfaceAt(w: World, x: number, z: number): Ground {
  const d = w.deck; if (d && x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) return 'metal';
  const h = w.height(x, z); if (h < -0.06) return 'water';
  for (const c of w.terrain.creep.value) if (c.w > 0.4 && Math.hypot(x - c.x, z - c.y) < c.z * 0.72) return 'slime';
  if (Math.abs(x - RUNWAY.x) < RUNWAY.half && Math.abs(z - RUNWAY.z) < RUNWAY.width) return 'asphalt';
  const u = (x + HALF_WORLD) / CELL, v = (z + HALF_WORLD) / CELL, i = Math.floor(u), j = Math.floor(v);
  if (i >= 0 && j >= 0 && i < GRID - 1 && j < GRID - 1) { // distance to the middle of the road; half its width, plus 100 in towns
    const r = w.data.road, at = (a: number, b: number, k: number) => r[((j + b) * GRID + i + a) * 4 + k]!, fu = u - i, fv = v - j, off = (at(0, 0, 2) * (1 - fu) + at(1, 0, 2) * fu) * (1 - fv) + (at(0, 1, 2) * (1 - fu) + at(1, 1, 2) * fu) * fv, code = at(Math.round(fu), Math.round(fv), 3), urban = code >= 60, half = code % 100;
    if (off < 30) { if (off < half) return code >= 160 ? 'stone' : 'asphalt'; if (urban && off < half + 3.6) return 'stone'; if (!urban && off < half + 2) return 'dirt'; }
  }
  if (CITY) return (['stone', 'grass', 'dirt', 'stone', 'dirt', 'stone'] as const)[groundAt(cityMap(), x, z)]!;
  if (townDistance(TOWNS[0]!, x, z) < 4) return 'stone'; // Chora is paved between the houses
  const slope = 1 - 1 / Math.hypot(1, (w.height(x + 1.2, z) - w.height(x - 1.2, z)) / 2.4, (w.height(x, z + 1.2) - w.height(x, z - 1.2)) / 2.4);
  if (slope > 0.2 || h > 430) return 'rock'; if (h < 3.6) return 'sand';
  return x > 1650 && x < 3600 && z > -750 && z < 2050 && slope < 0.06 ? 'dirt' : 'grass'; // the ploughed fields in the east
}
