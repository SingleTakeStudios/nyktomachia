import { CITY, FIRST, HALF_WORLD, REGION, REGIONS, WAR, type RegionId } from '../config.ts';
import { FAR } from './mothership.ts';

/** A way out of this region through the plasma wall. `to` is null where the next city has not been made yet. It is open from mission `from` on. */
export interface Gate { to: RegionId | null; x: number; z: number; /** Half its width, in metres. */ half: number; from: number; /** The small mothership that has to fall first. */ ship?: string }

/** The island's wall is a ring far out at sea; a city's stands on the edge of its map. */
export const RING = 10600, EDGE = HALF_WORLD - 14, WALL_TOP = CITY ? 2200 : 3000, /** It goes on, hard to see, as high as anyone can fly. */ WALL_END = 6000;
const away = Math.hypot(FAR.x, FAR.z);
/** The journey is a chain: island, Athens, Thessaloniki, and one day a fourth place. Each gate lies in the direction of its neighbour. */
const GATES: Record<RegionId, Gate[]> = {
  island: [{ to: 'athens', x: (FAR.x / away) * RING, z: (FAR.z / away) * RING, half: 1300, from: WAR.gate }],
  athens: [{ to: 'island', x: EDGE, z: 1230, half: 420, from: 0 }, { to: 'thessaloniki', x: -600, z: -EDGE, half: 420, from: WAR.gate, ship: 'athens_north' }],
  thessaloniki: [{ to: 'athens', x: 300, z: EDGE, half: 420, from: 0 }, { to: null /* Xanthi, one day */, x: EDGE, z: -900, half: 420, from: Infinity }],
};
export const HERE = GATES[REGION];
/** The small motherships inside the walls of a city, clear of the big one. `door` holds the way on, `sealed` cannot be hurt yet. */
export interface SmallShip { id: string; x: number; y: number; z: number; r: number; door?: true; sealed?: true }
const FLEETS: Record<RegionId, SmallShip[]> = {
  island: [],
  athens: [{ id: 'athens_north', x: -600, y: 640, z: -2080, r: 300, door: true }, { id: 'athens_east', x: 2040, y: 760, z: -1350, r: 260 }, { id: 'athens_south', x: 1940, y: 700, z: 1960, r: 280 }, { id: 'athens_west', x: -2030, y: 720, z: -1880, r: 250 }],
  thessaloniki: [{ id: 'thess_east', x: 2080, y: 820, z: -900, r: 320, sealed: true }, { id: 'thess_north', x: 380, y: 760, z: -2040, r: 280 }, { id: 'thess_west', x: -1960, y: 660, z: -1820, r: 270 }, { id: 'thess_south', x: 1900, y: 700, z: 1780, r: 290 }],
};
export const FLEET = FLEETS[REGION];
/** The door ships that must have fallen for anyone to be here, this far into the story. */
export const passedDoors = (story: number) => REGIONS.flatMap((r, i) => { const next = REGIONS[i + 1]; return next && (story > FIRST[next] || REGIONS.indexOf(REGION) > i) ? FLEETS[r].filter(s => s.door).map(s => s.id) : []; });
/** The motherships that hold up the wall. They hover behind it, out of reach. */
export const HOLDERS: { x: number; y: number; z: number; r: number }[] = CITY ? [{ x: EDGE + 520, y: 1000, z: REGION === 'athens' ? -1500 : 1500, r: 430 }, { x: REGION === 'athens' ? -EDGE - 520 : 1500, y: 1000, z: REGION === 'athens' ? 700 : -EDGE - 520, r: 430 }] : [0.95, 2.5, 5.3].map(a => ({ x: Math.sin(a) * (RING + 1300), y: 1500, z: Math.cos(a) * (RING + 1300), r: 1000 }));

/** How far a point is beyond the wall (negative inside), and which way is out. */
export function rim(x: number, z: number): { out: number; nx: number; nz: number } {
  if (!CITY) { const d = Math.hypot(x, z) || 1; return { out: d - RING, nx: x / d, nz: z / d }; }
  return Math.abs(x) > Math.abs(z) ? { out: Math.abs(x) - EDGE, nx: Math.sign(x), nz: 0 } : { out: Math.abs(z) - EDGE, nx: 0, nz: Math.sign(z) };
}
export const gateAt = (x: number, z: number) => HERE.find(g => Math.hypot(g.x - x, g.z - z) < g.half);
/** Where someone who comes from `from` enters, and which way they fly. */
export function entrance(from: RegionId | null): { x: number; z: number; yaw: number } {
  const g = HERE.find(v => v.to === from) ?? HERE[0]!, n = rim(g.x, g.z), d = CITY ? 260 : 900, x = g.x - n.nx * d, z = g.z - n.nz * d; return { x, z, yaw: Math.atan2(-x, -z) };
}
