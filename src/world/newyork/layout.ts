import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in New York: midtown between two rivers, the park at the top, the square that never goes dark, and more floors than anybody has counted. */
const LANDMARKS: Landmark[] = [
  ['Empire State Building', -56, 173, 150],
  ['Chrysler Building', 816, -180, 90],
  ['Times Square', -60, -870, 140],
  ['Grand Central', 615, -287, 110],
  ['Bryant Park', 156, -409, 110],
  ['Madison Square', -254, 881, 120],
  ['Union Square', -469, 1561, 120],
  ['Washington Square', -1079, 2101, 130],
  ['Central Park', 912, -2361, 330],
  ['Columbus Circle', 262, -2000, 90],
  ['United Nations', 1450, 60, 170],
  ['Rockefeller Center', 452, -1016, 100],
  ['Hudson Yards', -1449, -422, 120],
  ['The Intrepid', -1338, -1636, 140],
  ['Tompkins Square', 81, 1801, 110],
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
export const NEWYORK_LAYOUT = cityLayout(
  places as unknown as Places,
  LANDMARKS,
);
export const NEWYORK_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Bryant Park',
    x: 156,
    z: -409,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Madison Square',
    x: -254,
    z: 881,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Central Park',
    x: 641,
    z: -1879,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: United Nations',
    x: 1558,
    z: -182,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Union Square',
    x: -469,
    z: 1561,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Empire State Building', 'E'],
      ['Times Square', 'T'],
      ['Grand Central', 'G'],
      ['Rockefeller Center', 'R'],
      ['The Intrepid', 'I'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** Where the ironworkers set up their jacks, under the three highest roofs that still stand straight. */
export const JACKS = [
  [-245, 61],
  [-60, -870],
  [573, -183],
] as const;
/** Across the East River, looking at the wall of midtown: the menu's backdrop. */
export const PIER = {x: 1985, z: 1140, yaw: -2.02};
