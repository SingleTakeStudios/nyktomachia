import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Shanghai: the river bends through the middle, the old banks stand on its west side, the towers on its east, and the tunnels under it have floated up. */
const LANDMARKS: Landmark[] = [
  ['Bund Promenade', -839, 1, 90],
  ['Pearl Tower', 16, -437, 90],
  ['Dragon Tower', 603, 263, 80],
  ['The Bottle Opener', 766, 158, 60],
  ['Pagoda Tower', 619, 73, 60],
  ['Clock House', -924, 67, 50],
  ['Green Roof Hotel', -950, -345, 60],
  ['Tower Park', 670, -329, 130],
  ["People's Park", -2344, 767, 170],
  ['Garden of Ease', -657, 1033, 90],
  ['River Airstrip', 1931, -1956, 160],
];
const named = (name: string, icon: string): Site => {
  const l = LANDMARKS.find(v => v[0] === name)!;
  return {
    id: name.toLowerCase().replace(/[^a-z]+/g, '-'),
    name,
    x: l[1],
    z: l[2],
    yaw: 0,
    flat: 0,
    icon,
  };
};
export const SHANGHAI_LAYOUT = cityLayout(
  places as unknown as Places,
  LANDMARKS,
);
export const SHANGHAI_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Bund Promenade',
    x: -839,
    z: 1,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Tower Park',
    x: 670,
    z: -329,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Suzhou Creek',
    x: -1199,
    z: -1149,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Old Town',
    x: -1037,
    z: 815,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: North Bund',
    x: -19,
    z: -1326,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Pearl Tower', 'O'],
      ['Dragon Tower', 'D'],
      ['The Bottle Opener', 'B'],
      ['Pagoda Tower', 'J'],
      ['Clock House', 'C'],
      ['Green Roof Hotel', 'H'],
      ['Garden of Ease', 'G'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** Six flat roofs behind the promenade, each one jump from the last. */
export const ROOFS = [
  [-874, 75],
  [-920, -3],
  [-910, -63],
  [-909, -117],
  [-978, -162],
  [-1017, -203],
] as const;
/** The unfinished footbridge at the end of Nanjing Road: its foot, the way it points, its length, half its width, and how high it ends. */
export const RAMP = {
  x: -872,
  z: -339.5,
  dx: 0.949,
  dz: -0.316,
  l: 38,
  hw: 7,
  y: 3.9,
  up: 11,
} as const;
/** How far along the footbridge and how far beside its middle a point is. */
export const along = (x: number, z: number): [number, number] => [
  (x - RAMP.x) * RAMP.dx + (z - RAMP.z) * RAMP.dz,
  -(x - RAMP.x) * RAMP.dz + (z - RAMP.z) * RAMP.dx,
];
/** The top of the footbridge, or -Infinity beside it. It gets steeper towards the end. */
export function rampHeight(x: number, z: number): number {
  const [a, b] = along(x, z);
  if (a < 0 || a > RAMP.l || Math.abs(b) > RAMP.hw) return -Infinity;
  const k = a / RAMP.l;
  return RAMP.y + RAMP.up * k * (0.65 + 0.35 * k);
}
/** Where a van comes down on the other side of the river. */
export const LANDFALL = [-157, -578] as const;
/** On the promenade, looking over the river at the towers: the menu's backdrop. */
export const RAILING = {x: -836, z: -40, yaw: 1.75};
