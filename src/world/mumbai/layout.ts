import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Mumbai: a bay in the west with a road like a necklace, the docks in the east, and between them the maidans, the great station, and houses upon houses. */
const LANDMARKS: Landmark[] = [
  ['Gate by the Water', 585, 1995, 90],
  ['Palace Hotel', 427, 2003, 70],
  ['Great Terminus', 640, -20, 150],
  ['Clock Tower', 109, 1140, 60],
  ['Bay Stadium', -340, 120, 160],
  ['Oval Maidan', -4, 1153, 150],
  ['Cross Maidan', 73, 527, 150],
  ['Town Hall', 755, 905, 60],
  ['Bazaar', -99, -899, 90],
  ['Chowpatty Beach', -1700, -1650, 170],
  ['Malabar Hill', -2450, -1900, 260],
  ['Harbour Airstrip', 1388, 92, 220],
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
export const MUMBAI_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const MUMBAI_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Gate by the Water',
    x: 571,
    z: 1946,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Cross Maidan',
    x: 73,
    z: 527,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Dongri',
    x: 983,
    z: -2189,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Nariman Point',
    x: -519,
    z: 1421,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Marine Drive',
    x: -722,
    z: -1036,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Great Terminus', 'T'],
      ['Palace Hotel', 'H'],
      ['Clock Tower', 'C'],
      ['Bay Stadium', 'B'],
      ['Bazaar', 'M'],
      ['Town Hall', 'R'],
      ['Chowpatty Beach', 'W'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** On the square by the gate, looking at the palace over the water in the streets: the menu's backdrop. */
export const QUAY = {x: 560, z: 1935, yaw: -2.2};
/** Where the last train stands, and which way it leaves: x, z, and the end of the line. */
export const LINE = {from: [655, -150], to: [668, -900]} as const;
