import {AnimalKind} from '../../core/enums.ts';
import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Nairobi: a city at seventeen hundred metres, with parks down its middle and lions at the end of the bus line. */
const LANDMARKS: Landmark[] = [
  ['Conference Centre', 370, -145, 90],
  ['Uhuru Park', -351, 81, 260],
  ['Central Park', -560, -540, 260],
  ['Jamia Mosque', 93, -743, 70],
  ['Holy Family Basilica', 76, -309, 60],
  ['National Museum', -520, -1766, 120],
  ['Railway Station', 691, 301, 170],
  ['Nyayo Stadium', 520, 1543, 190],
  ['City Market', -69, -704, 60],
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
export const NAIROBI_LAYOUT = cityLayout(
  places as unknown as Places,
  LANDMARKS,
);
export const NAIROBI_SITES: Site[] = [
  {
    id: 'depot',
    name: 'City Square',
    x: 405,
    z: -259,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Uhuru Park',
    x: -351,
    z: 81,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Ngara',
    x: 521,
    z: -1419,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Upper Hill',
    x: -633,
    z: 796,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Railway Yard',
    x: 1551,
    z: 180,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['National Museum', 'M'],
      ['Central Park', 'C'],
      ['Railway Station', 'R'],
      ['Conference Centre', 'K'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** The herds: who they are, how many, where they were told to stand, and what tells them. */
export const HERDS: readonly {
  kind: AnimalKind;
  n: number;
  x: number;
  z: number;
  master: 'horn' | 'spire1' | 'spire2' | 'spire3' | 'beam';
}[] = [
  {kind: AnimalKind.Elephant, n: 9, x: -640, z: -600, master: 'horn'},
  {kind: AnimalKind.Zebra, n: 14, x: 426, z: -1285, master: 'spire1'},
  {kind: AnimalKind.Lion, n: 9, x: -700, z: 862, master: 'spire2'},
  {kind: AnimalKind.Rhino, n: 8, x: 1482, z: 220, master: 'spire3'},
  {kind: AnimalKind.Giraffe, n: 8, x: -372, z: 32, master: 'beam'},
];
/** The horn in Central Park, and where everybody comes together. */
export const HORN = [-586, -532] as const,
  RALLY = [-329, 131] as const;
/** On the hill over the park, with the city behind it: the menu's backdrop. */
export const HILLTOP = {x: -416, z: 325, yaw: 2.2};
