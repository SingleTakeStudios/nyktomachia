import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Dubai: the sea in the north-west, the Great Road between two rows of towers, the tallest of them in the south-west, and the desert in the east. */
const LANDMARKS: Landmark[] = [
  ['Satwa Car Park', -627, -999, 90],
  ['The Needle', -589, 1973, 130],
  ["Noor's Crane", -118, 777, 70],
  ['Twin Blades', 300, -288, 80],
  ['Ring Museum', 202, -465, 70],
  ['Golden Frame', 2046, -2271, 80],
  ['White Mosque', -1461, -2099, 60],
  ['Arena', -1510, 1240, 90],
  ['Desert Airstrip', 1830, -119, 240],
  ['Palm Beach', -2330, -1200, 160],
  ['Sand Works', 575, 320, 120],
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
export const DUBAI_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const DUBAI_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Satwa Car Park',
    x: -627,
    z: -999,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Sand Works',
    x: 575,
    z: 320,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Exhibition Halls',
    x: 508,
    z: -884,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Arena',
    x: -1454,
    z: 1119,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Beach',
    x: -2383,
    z: -1164,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['The Needle', 'N'],
      ["Noor's Crane", 'C'],
      ['Twin Blades', 'B'],
      ['Ring Museum', 'R'],
      ['Golden Frame', 'F'],
      ['White Mosque', 'M'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** The tallest tower: its middle, the radius of its shaft up to the first terrace, and how high that is. */
export const NEEDLE = {x: -589, z: 1973, r: 25, shaft: 322, top: 600} as const;
/** The window cleaners' platform on its south side: half width, depth, and how far the floor reaches under those who fly beside it. */
export const PLATFORM = {
  x: NEEDLE.x,
  z: NEEDLE.z + NEEDLE.r + 7,
  hw: 13,
  hd: 7,
} as const;
export const CRANE = {x: -118, z: 777} as const;
/** The bridge of the metro along the Great Road: its rail, and how high it runs. */
export const RAIL: readonly (readonly [number, number])[] = [
  [-438, 767],
  [-409, 715],
  [-379, 663],
  [-349, 611],
  [-319, 559],
  [-290, 506],
  [-260, 454],
  [-230, 402],
  [-200, 350],
  [-169, 299],
  [-139, 247],
  [-114, 192],
  [-98, 135],
  [-92, 75],
  [-91, 15],
  [-92, -45],
  [-87, -105],
  [-68, -162],
  [-44, -216],
  [-17, -270],
  [10, -324],
  [37, -377],
  [64, -431],
  [90, -485],
  [117, -538],
  [144, -592],
  [171, -646],
  [198, -699],
  [225, -753],
  [251, -807],
  [279, -860],
  [307, -913],
  [340, -963],
  [376, -1011],
  [416, -1056],
  [458, -1099],
];
export const RAIL_Y = 11;
/** By the glass towers, looking at the Needle: the menu's backdrop. */
export const TERRACE = {x: -330, z: 1700, yaw: -0.75};
