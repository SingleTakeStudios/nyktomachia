import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Istanbul: the old city on its hills in the south, Galata across the Golden Horn, and the Bosphorus in the east. */
const LANDMARKS: Landmark[] = [
  ['Galata Tower', -270, -740, 50],
  ['Hagia Sophia', 198, 1155, 75],
  ['Blue Mosque', -70, 1510, 75],
  ['Hippodrome', -190, 1460, 90],
  ['Süleymaniye Mosque', -1150, 306, 95],
  ['New Mosque', -458, 226, 60],
  ['Beyazıt Square', -1120, 965, 60],
  ['Fire Tower', -1050, 680, 80],
  ['Aqueduct of Valens', -1890, 310, 110],
  ['Taksim Square', 620, -1990, 70],
  ['Topkapı Palace', 520, 720, 190],
  ['Sirkeci Station', -40, 420, 90],
  ["Maiden's Tower", 2237, -230, 60],
  ['Dolmabahçe Palace', 1943, -2217, 220],
  ['Rally Ground', -2300, 2150, 260],
  ['Galata Bridge', -363, -115, 150],
  ['Atatürk Bridge', -1040, -577, 170],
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
export const ISTANBUL_LAYOUT = cityLayout(
  places as unknown as Places,
  LANDMARKS,
);
export const ISTANBUL_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Beyazıt Square',
    x: -1120,
    z: 972,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Sirkeci Waterfront',
    x: -48,
    z: 360,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Taksim Square',
    x: 624,
    z: -1985,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Hippodrome',
    x: -112,
    z: 1368,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Aqueduct',
    x: -1920,
    z: 570,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Galata Tower', 'G'],
      ['Hagia Sophia', 'H'],
      ['Blue Mosque', 'B'],
      ['Süleymaniye Mosque', 'M'],
      ['New Mosque', 'N'],
      ['Fire Tower', 'F'],
      ['Aqueduct of Valens', 'V'],
      ['Topkapı Palace', 'T'],
      ["Maiden's Tower", 'L'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** The waterfront by the New Mosque, with the bridge and Galata Tower across the water: the menu's backdrop. */
export const QUAYSIDE = {x: -560, z: 52, yaw: 2.78};
/** Lamps that are lit again as the story goes on: x, z, height above the ground, and the mission from which each one shines. */
export const LAMPS: readonly (readonly [
  x: number,
  z: number,
  up: number,
  from: number,
])[] = [
  [-1060, 690, 72, 3],
  [-277, -737, 60, 4],
  [2237, -229, 24, 6],
];
