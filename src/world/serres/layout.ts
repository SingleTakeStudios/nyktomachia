import {SERRES} from '../../config.ts';
import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Serres: the town under its citadel, and the race track out on the plain. */
const LANDMARKS: Landmark[] = [
  ["Orestes' Tower", 926, -1048, 70],
  ['Bezesteni', 829, -324, 34],
  ['Eleftherias Square', 890, -343, 70],
  ['Tzincirli Mosque', 1196, -4, 45],
  ['Mehmet Bey Mosque', 1689, -398, 60],
  ['Taxiarches Cathedral', 892, -506, 40],
  ['Agioi Theodoroi', 1222, -720, 45],
  ['Municipal Stadium', 592, 372, 110],
  ['Old Station', -272, 1560, 120],
  ['Serres Racing Circuit', -1940, 1760, 480],
];
const named = (name: string, icon: string): Site => {
  const l = LANDMARKS.find(v => v[0] === name)!;
  return {
    id: name.toLowerCase().replace("'", '').replaceAll(' ', '-'),
    name,
    x: l[1],
    z: l[2],
    yaw: 0,
    flat: 0,
    icon,
  };
};
export const SERRES_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const SERRES_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Old Station',
    x: -272,
    z: 1530,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'The Citadel',
    x: 1095,
    z: -955,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Stadium',
    x: 640,
    z: 335,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: West Pitch',
    x: -1055,
    z: -43,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Race Track',
    x: -2010,
    z: 1760,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ["Orestes' Tower", 'K'],
      ['Bezesteni', 'B'],
      ['Tzincirli Mosque', 'T'],
      ['Mehmet Bey Mosque', 'M'],
      ['Taxiarches Cathedral', 'C'],
      ['Agioi Theodoroi', 'A'],
      ['Serres Racing Circuit', 'R'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** The race track in driving order; the first point is on the starting line. */
export const LAP = places.circuit as unknown as readonly (readonly [
  number,
  number,
])[];
/** No traffic and no wrecks here. */
export const onTrack = (x: number, z: number) =>
  SERRES && LAP.some(p => Math.hypot(p[0] - x, p[1] - z) < 26);
/** Eleftherias Square, with the citadel and the beam ahead: the menu's backdrop. */
export const PLATEIA = {x: 926, z: -300, yaw: 2.86};
