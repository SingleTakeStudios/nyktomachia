import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Moscow: the red wall and the square beside it in the middle, the frozen river below, and the rings of boulevards around them. */
const LANDMARKS: Landmark[] = [
  ['Great Clock', 94, -278, 34],
  ['Red Square', 30, -400, 110],
  ['Painted Domes', 189, -276, 50],
  ['Red Fortress', -170, -170, 260],
  ['Grand Theatre', -91, -1120, 90],
  ['White Cathedral', -857, 690, 100],
  ['Tower by the River', 1428, 322, 90],
  ['River Island', -227, 545, 130],
  ['Clean Ponds', 1520, -1330, 160],
  ['Ice Runway', -1600, 2280, 230],
  ['Riverside Park', 480, -90, 170],
];
const named = (name: string, icon: string): Site => {
  const l = LANDMARKS.find(v => v[0] === name)!;
  return {
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    x: l[1],
    z: l[2],
    yaw: 0,
    flat: 0,
    icon,
  };
};
export const MOSCOW_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const MOSCOW_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Riverside Park',
    x: 498,
    z: -53,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'River Island',
    x: -227,
    z: 545,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spindle: Lubyanka',
    x: 382,
    z: -1024,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spindle: Triumfalnaya',
    x: -1355,
    z: -2327,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spindle: Paveletskaya',
    x: 1168,
    z: 2129,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Great Clock', 'C'],
      ['Painted Domes', 'D'],
      ['Grand Theatre', 'T'],
      ['White Cathedral', 'W'],
      ['Tower by the River', 'R'],
      ['Clean Ponds', 'O'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** The square, with the great clock and the painted domes ahead: the menu's backdrop. */
export const RED_SQUARE = {x: 40, z: -440, yaw: 0.35};
/** The clock tower: its middle, the way the wall runs through it, and how high above the ground the clock is. */
export const CLOCK_TOWER = {x: 94, z: -278, yaw: 0.857, up: 41, half: 7};
/** The tram that has been standing in the last second before a crash. */
export const TRAM = {x: 1505, z: -1366, yaw: 0.71, run: 42};
export const DECKS = (
  places as unknown as {
    decks: [ax: number, az: number, bx: number, bz: number][];
  }
).decks;
