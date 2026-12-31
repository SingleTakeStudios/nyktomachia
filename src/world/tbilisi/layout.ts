import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Tbilisi: the river in its gorge, the old town and the fortress above the bend, the mountain in the west, and the cathedral on the hill across the water. */
const LANDMARKS: Landmark[] = [
  ['Freedom Square', 125, 85, 90],
  ['Post Office', -347, -703, 60],
  ['Fortress on the Ridge', 720, 800, 120],
  ['Hilltop Cathedral', 1373, -284, 120],
  ['Glass Bridge', 670, 225, 90],
  ['Crooked Clock Tower', 541, -90, 45],
  ['Sulphur Baths', 935, 730, 90],
  ['Church above the River', 938, 538, 60],
  ['Dry Bridge Market', 205, -647, 80],
  ['Riverside Garden', 869, 37, 160],
  ['Tower on the Mountain', -1191, -89, 330],
  ['Riverbank Airfield', 1862, 1073, 220],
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
export const TBILISI_LAYOUT = cityLayout(
  places as unknown as Places,
  LANDMARKS,
);
export const TBILISI_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Freedom Square',
    x: 125,
    z: 85,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Riverside Garden',
    x: 869,
    z: 37,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Marjanishvili',
    x: -315,
    z: -1651,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Fortress',
    x: 854,
    z: 922,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Cathedral Hill',
    x: 1433,
    z: -187,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Post Office', 'O'],
      ['Fortress on the Ridge', 'F'],
      ['Hilltop Cathedral', 'H'],
      ['Crooked Clock Tower', 'C'],
      ['Sulphur Baths', 'B'],
      ['Tower on the Mountain', 'T'],
      ['Dry Bridge Market', 'M'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** The garden by the river, with the church on its rock and the fortress behind it: the menu's backdrop. */
export const GARDEN = {x: 860, z: 180, yaw: 0.05};
/** The two stations of the cable car: x, z, and how high the cable hangs above the ground there. */
export const CABLE = {low: [-800, -905, 9], top: [-1175, 10, 7]} as const;
