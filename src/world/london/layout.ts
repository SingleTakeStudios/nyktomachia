import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in London: the bend of the river, the clock at one end of it and the bridge that opens at the other. */
const LANDMARKS: Landmark[] = [
  ['Big Ben', -1045, 533, 90],
  ['Palace of Westminster', -1046, 690, 130],
  ['Westminster Abbey', -1242, 678, 90],
  ['The London Eye', -706, 240, 100],
  ['Trafalgar Square', -1290, -245, 100],
  ['Buckingham Palace', -2302, 519, 170],
  ['Green Park', -2196, 269, 230],
  ["St Paul's Cathedral", 768, -922, 120],
  ['The Shard', 1603, 125, 90],
  ['Tower of London', 2328, -291, 150],
  ['Tower Bridge', 2370, -4, 130],
  ['Tate Modern', 702, -215, 100],
  ["Lincoln's Inn Fields", -479, -1219, 120],
  ['Waterloo Station', -266, 394, 160],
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
export const LONDON_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const LONDON_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Trafalgar Square',
    x: -1298,
    z: -239,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'South Bank Gardens',
    x: -559,
    z: 121,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Bloomsbury',
    x: -1283,
    z: -1642,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: "Spire: Lincoln's Inn Fields",
    x: -479,
    z: -1219,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Bermondsey',
    x: 1513,
    z: 693,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Big Ben', 'B'],
      ["St Paul's Cathedral", 'C'],
      ['Tower Bridge', 'T'],
      ['The Shard', 'H'],
      ['Buckingham Palace', 'K'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** On the south bank below Westminster Bridge, looking across at the clock: the menu's backdrop. */
export const HALFWAY = {x: -712, z: 480, yaw: -1.45};
