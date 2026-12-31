import {RegionId} from '../core/enums.ts';
export type {SmallShip} from '../core/region.ts';
import {Region, type EdgePoint, type SmallShip} from '../core/region.ts';
import {MAP, CITY, HALF_WORLD, REGION, WAR} from '../config.ts';
import {FAR} from './mothership.ts';

/** A way out of this region through the plasma wall. `to` is null where the next city has not been made yet. It is open from mission `from` on. */
export interface Gate {
  to: RegionId | null;
  x: number;
  z: number;
  /** Half its width, in metres. */ half: number;
  from: number;
  /** The small mothership that has to fall first. */ ship?: string;
  /** Only opens from the other side. */ inward?: true;
}

/** The island's wall is a ring far out at sea; a city's stands on the edge of its map. */
export const RING = 10600,
  EDGE = HALF_WORLD - 14,
  WALL_TOP = CITY ? 2200 : 3000,
  /** It goes on, hard to see, as high as anyone can fly. */ WALL_END = 21000;
const away = Math.hypot(FAR.x, FAR.z);
/** Every visit to Athens finds the same walls, gates and ships. */
const PLACE = Region.of(CITY ? MAP : REGION);
/** The gates of this region (`gates` in config/regions.json). The journey is a chain, and each gate lies in the direction of its neighbour. The first one leads back and is always open; the one with a `ship` leads on. In the last places nobody flies through a gate. */
const onEdge = ({side, at}: EdgePoint, out = EDGE) =>
  side === 'east' || side === 'west'
    ? {x: side === 'east' ? out : -out, z: at}
    : {x: at, z: side === 'south' ? out : -out};
function gates(): Gate[] {
  if (!CITY)
    return [
      {
        to: RegionId.Athens,
        x: (FAR.x / away) * RING,
        z: (FAR.z / away) * RING,
        half: 1300,
        from: WAR.gate,
      },
    ];
  const all = PLACE.spec.gates.map(({to, side, at, ship, inward}): Gate => ({
    to,
    ...onEdge({side: side!, at: at!}),
    half: 420,
    from: ship ? WAR.gate : 0,
    ...(ship ? {ship} : {}),
    ...(inward ? {inward} : {}),
  }));
  return all.length
    ? all
    : [{to: null, x: 0, z: -EDGE, half: 420, from: Infinity}];
}
export const HERE = gates();
export const FLEETS = Object.fromEntries(
  Region.all.map(r => [r.id, r.spec.fleet]),
) as Record<RegionId, SmallShip[]>;
export const FLEET = FLEETS[PLACE.id];
/** The door ships that must have fallen for anyone to be here, this far into the story. */
export const passedDoors = (story: number) =>
  Region.all.flatMap(r =>
    r.next &&
    (story > r.next.first || Region.of(REGION).index > r.index) &&
    r.door
      ? [r.door.id]
      : [],
  );
/** The motherships that hold up the wall. They hover behind it, out of reach. */
export const HOLDERS: {x: number; y: number; z: number; r: number}[] = CITY
  ? (Region.of(MAP).spec.holders ?? []).map(h => ({
      ...onEdge(h, EDGE + 520),
      y: 10000,
      r: 430,
    }))
  : [0.95, 2.5, 5.3].map(a => ({
      x: Math.sin(a) * (RING + 1300),
      y: 10000,
      z: Math.cos(a) * (RING + 1300),
      r: 1000,
    }));

/** How far a point is beyond the wall (negative inside), and which way is out. */
export function rim(
  x: number,
  z: number,
): {out: number; nx: number; nz: number} {
  if (!CITY) {
    const d = Math.hypot(x, z) || 1;
    return {out: d - RING, nx: x / d, nz: z / d};
  }
  return Math.abs(x) > Math.abs(z)
    ? {out: Math.abs(x) - EDGE, nx: Math.sign(x), nz: 0}
    : {out: Math.abs(z) - EDGE, nx: 0, nz: Math.sign(z)};
}
export const gateAt = (x: number, z: number) =>
  HERE.find(g => Math.hypot(g.x - x, g.z - z) < g.half);
/** Where someone who comes from `from` enters, and which way they fly. */
export function entrance(from: RegionId | null): {
  x: number;
  z: number;
  yaw: number;
} {
  const g =
      HERE.find(
        v => v.to && from && Region.of(v.to).place === Region.of(from).place,
      ) ?? HERE[0]!,
    n = rim(g.x, g.z),
    d = CITY ? 260 : 900,
    x = g.x - n.nx * d,
    z = g.z - n.nz * d;
  return {x, z, yaw: Math.atan2(-x, -z)};
}
