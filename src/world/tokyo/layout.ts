import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Tokyo: Shibuya in the west, the red tower in the east, the great cemetery in the middle, and forests round the shrine and the palaces. */
const LANDMARKS: Landmark[] = [
  ['Dog Square', -2060, 556, 70],
  ['Red Tower', 1992, 613, 90],
  ['Forest Shrine', -2009, -1122, 110],
  ['Grand Stadium', -803, -1525, 170],
  ['Twin Roof Hall', -2115, -402, 100],
  ['Parliament', 1935, -1322, 110],
  ['Hill Tower', 525, 394, 80],
  ['Old Cemetery', -177, -196, 170],
  ['Temple by the Tower', 2350, 766, 80],
  ['Imperial Gardens', -1302, -2194, 200],
  ['Parade Ground', -2364, -646, 180],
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
export const TOKYO_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const TOKYO_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Dog Square',
    x: -2060,
    z: 559,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives, and where the lost property office is
  {
    id: 'landing',
    name: 'Old Cemetery',
    x: -178,
    z: -197,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Imperial Gardens',
    x: -1302,
    z: -2194,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Tower Park',
    x: 2052,
    z: 1055,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Ebisu',
    x: -959,
    z: 2315,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Red Tower', 'T'],
      ['Forest Shrine', 'F'],
      ['Grand Stadium', 'G'],
      ['Twin Roof Hall', 'H'],
      ['Parliament', 'D'],
      ['Hill Tower', 'R'],
      ['Temple by the Tower', 'Z'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** On the square with the dog, looking at the neon: the menu's backdrop. */
export const CROSSING = {x: -2058, z: 562, yaw: -1.98};
