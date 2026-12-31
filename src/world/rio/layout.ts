import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Rio de Janeiro: the bay with the Sugarloaf at its mouth, the long beach on the other side of the hills, the lagoon in the corner, and the statue on its mountain just beyond the map. */
const LANDMARKS: Landmark[] = [
  ['Sugarloaf', 2440, -735, 220],
  ['Cable Car', 1332, -12, 80],
  ['Urca Hill', 1530, -552, 160],
  ['Botafogo Beach', -80, -1010, 220],
  ['Copacabana Beach', -100, 1650, 260],
  ['Leme Rock', 1812, 812, 180],
  ['Flamengo Park', 900, -2200, 240],
  ['The Lagoon', -2300, 2250, 200],
  ['Beach Runway', 465, 1258, 200],
  ['Samba Yard', 391, 1011, 60],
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
export const RIO_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const RIO_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Praia Vermelha',
    x: 1331,
    z: -59,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Botafogo Gardens',
    x: -214,
    z: -999,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Flamengo Park',
    x: 851,
    z: -2149,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: The Lagoon',
    x: -2059,
    z: 2261,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Leme',
    x: 1421,
    z: 688,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Sugarloaf', 'O'],
      ['Cable Car', 'C'],
      ['Copacabana Beach', 'B'],
      ['Samba Yard', 'D'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** Where somebody drums. As far as one hears it, faces come back. */
export const DRUMS = [
  [1352, -84],
  [1752, -1168],
  [-340, -925],
  [-214, -985],
  [391, 1024],
  [-95, -2140],
  [-1040, 1500],
  [-1300, -520],
  [700, -260],
  [-2045, 2240],
  [1405, 676],
  [862, -2130],
] as const;
/** On the sand of Botafogo, looking over the bay at the Sugarloaf: the menu's backdrop. */
export const SAND = {x: -95, z: -1030, yaw: 1.29};
