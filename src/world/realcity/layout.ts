import type {Town} from '../layout.ts';

/** What tools/maps/build.py finds in the map data of every city. Metres from the middle of the map, x east, z south. */
export interface Places {
  towns: {
    id: string;
    name: string;
    x: number;
    z: number;
    doors: [number, number][];
  }[];
  boxes: {id: string; name: string; x: number; z: number; yaw: number}[];
}
export type Landmark = readonly [name: string, x: number, z: number, r: number];

/** Neighbourhoods, drop boxes, doorsteps and place names of a real city. */
export function cityLayout(p: Places, landmarks: readonly Landmark[]) {
  const towns: Town[] = p.towns.map(t => ({
      id: t.id,
      name: t.name,
      x: t.x,
      z: t.z,
      cols: 3,
      rows: 3,
      block: 120,
      style: 'city',
      roadHalf: 4,
    })),
    doors = new Map(p.towns.map(t => [t.id, t.doors]));
  return {
    towns,
    boxes: p.boxes,
    names: [
      ...new Set([...landmarks.map(l => l[0]), ...towns.map(t => t.name)]),
    ],
    /** A doorstep on a real pavement. */
    door(town: string, col: number, row: number): [number, number] {
      const d = doors.get(town);
      if (!d) throw new Error(`Unknown neighbourhood "${town}"`);
      return d[(row * 3 + col) % d.length]!;
    },
    place(x: number, z: number): string {
      for (const [n, a, b, r] of landmarks)
        if (Math.hypot(a - x, b - z) < r) return n;
      return towns.reduce((a, b) =>
        Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b,
      ).name;
    },
  };
}
export type CityLayout = ReturnType<typeof cityLayout>;
