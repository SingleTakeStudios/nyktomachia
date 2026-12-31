import {RegionId} from '../core/enums.ts';
export type {Strip} from '../core/region.ts';
import {Region, type Strip} from '../core/region.ts';
import {CITY, REGION} from '../config.ts';

/** Kastro Airfield on the island, and in each city the flattest piece of ground without a house, a tree or a street, cleared by the people who live there. Each heads for the mothership. */
export const STRIPS = Object.fromEntries(
  Region.all.map(r => {
    const {x, z, yaw, half, width, jet} = r.spec.airfield;
    return [r.id, {x, z, yaw, half, width, jet}];
  }),
) as Record<RegionId, Strip>;
export const STRIP = STRIPS[REGION];
/** A place on an airfield: metres along the runway from its middle, and metres to the left of it. */
export const onStrip = (
  along: number,
  side = 0,
  s: Strip = STRIP,
): [number, number] => {
  const S = Math.sin(s.yaw),
    C = Math.cos(s.yaw);
  return [s.x + S * along + C * side, s.z + C * along - S * side];
};
/** Where the hangar stands, and which way it opens. */
export const hangar = (s: Strip = STRIP) => {
  const [x, z] = onStrip(s.jet + 10, -46, s);
  return {x, z, yaw: s.yaw + Math.PI / 2};
};
/** The cities' maps know nothing of the airfield: this paves its runway and apron, so that no grass grows there. */
export function pave(ground: Uint8Array, n: number, size: number) {
  if (!CITY) return;
  const k = n / size,
    reach = STRIP.half + 60,
    i0 = (v: number) => Math.max(0, Math.floor((v - reach + size / 2) * k)),
    i1 = (v: number) => Math.min(n - 1, Math.ceil((v + reach + size / 2) * k)),
    S = Math.sin(STRIP.yaw),
    C = Math.cos(STRIP.yaw);
  for (let j = i0(STRIP.z); j <= i1(STRIP.z); j++)
    for (let i = i0(STRIP.x); i <= i1(STRIP.x); i++) {
      const x = (i + 0.5) / k - size / 2 - STRIP.x,
        z = (j + 0.5) / k - size / 2 - STRIP.z,
        a = x * S + z * C,
        b = x * C - z * S;
      if (
        (Math.abs(a) < STRIP.half + 3 && Math.abs(b) < STRIP.width + 3) ||
        (b > -42 && b < 0 && a > STRIP.jet - 24 && a < STRIP.jet + 78)
      )
        ground[j * n + i] = 0;
    }
}
