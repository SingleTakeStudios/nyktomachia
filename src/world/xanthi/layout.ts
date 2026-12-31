import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Xanthi: the lanes of the old town on the slope, the river behind it, and the new town on the plain. */
const LANDMARKS: Landmark[] = [
  ['Clock Tower', 35, -290, 60],
  ["Merchants' Mansion", 57, -728, 32],
  ['Mitropoleos Square', 80, -812, 45],
  ['Antika Square', 16, -552, 40],
  ['Achrian Mosque', -36, -997, 40],
  ['Chinar Mosque', 625, -220, 45],
  ['Agia Sofia', -47, -184, 35],
  ["Heroes' Park", -14, -140, 55],
  ['Old Stadium', 587, -768, 100],
  ['Alexander Park', 485, 93, 70],
  ['Railway Station', 496, 1440, 110],
  ['Samakov Riverbank', 262, -960, 150],
  ['Castle Hill', -321, -1383, 160],
  ['University', 2200, -520, 260],
];
const named = (name: string, icon: string): Site => {
  const l = LANDMARKS.find(v => v[0] === name)!;
  return {
    id: name.toLowerCase().replaceAll("'", '').replaceAll(' ', '-'),
    name,
    x: l[1],
    z: l[2],
    yaw: 0,
    flat: 0,
    icon,
  };
};
export const XANTHI_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const XANTHI_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Railway Station',
    x: 495,
    z: 1429,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Samakov Riverbank',
    x: 268,
    z: -1073,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Old Stadium',
    x: 586,
    z: -768,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Kypselis Park',
    x: -496,
    z: 913,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: University',
    x: 2149,
    z: -441,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Clock Tower', 'T'],
      ["Merchants' Mansion", 'M'],
      ['Mitropoleos Square', 'C'],
      ['Achrian Mosque', 'A'],
      ['Chinar Mosque', 'H'],
      ['Agia Sofia', 'F'],
      ['Castle Hill', 'K'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** The straw king that is burned by the river on the last night of the carnival. */
export const PYRE = {x: 261, z: -831};
/** The square under the clock tower: the menu's backdrop. */
export const CLOCK_SQUARE = {x: 58, z: -258, yaw: -2.52};
/** Lines of flags over the squares, from pole to pole. */
export const FLAGS: readonly (readonly [number, number, number, number])[] = [
  [42, -272, 78, -262],
  [42, -272, 62, -242],
  [62, -242, 78, -262],
  [-26, -172, 4, -150],
  [4, -150, -22, -134],
  [-26, -172, -22, -134],
  [64, -784, 78, -804],
  [76, 46, 98, 70],
  [250, -818, 274, -826],
  [274, -826, 268, -846],
];
/** Boulders on the riverbank: x, z, radius, height. */
export const BOULDERS: readonly (readonly [number, number, number, number])[] =
  [
    [252, -976, 2, 2.6],
    [283, -983, 2.2, 2.8],
    [248, -996, 2.1, 2.7],
    [287, -968, 1.8, 2.4],
    [243, -962, 1.6, 2.2],
  ];
