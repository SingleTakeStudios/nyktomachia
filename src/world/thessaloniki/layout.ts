import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in the centre of Thessaloniki. The sights are places to see; the story uses the spots below. */
const LANDMARKS: Landmark[] = [
  ['White Tower', 32, 797, 60],
  ['Umbrellas', 291, 1289, 60],
  ['Arch of Galerius', 322, 144, 40],
  ['Rotunda', 415, 22, 55],
  ['Hagia Sophia', -78, 80, 55],
  ['Hagios Demetrios', -10, -575, 55],
  ['Trigonion Tower', 1027, -796, 60],
  ['Heptapyrgion', 1210, -1200, 130],
  ['Aristotelous Square', -590, 100, 80],
  ['Roman Forum', -180, -470, 80],
  ['Aristotle University', 880, 330, 260],
  ['Port of Thessaloniki', -1050, 0, 330],
  ['OTE Tower', 554, 806, 60],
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
export const THESSALONIKI_LAYOUT = cityLayout(
  places as unknown as Places,
  LANDMARKS,
);
export const THESSALONIKI_SITES: Site[] = [
  {id: 'depot', name: 'White Tower', x: 93, z: 748, yaw: 0, flat: 0, icon: 'P'}, // where the couple arrives
  {
    id: 'landing',
    name: 'Thermaic Gulf',
    x: -560,
    z: 480,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Port',
    x: -1006,
    z: 28,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Fair Grounds',
    x: 448,
    z: 846,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Yedi Kule',
    x: 1262,
    z: -1182,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  // labels on the map; the sights that share a name with a neighbourhood are left out
  ...(
    [
      ['Umbrellas', 'U'],
      ['Hagia Sophia', 'H'],
      ['Trigonion Tower', 'T'],
      ['Heptapyrgion', 'E'],
      ['Roman Forum', 'F'],
      ['OTE Tower', 'O'],
      ['Aristotle University', 'V'],
      ['Port of Thessaloniki', 'L'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** The promenade south-east of the White Tower, with the tower and the gulf ahead: the menu's backdrop. */
export const PROMENADE = {x: 122, z: 868, yaw: -2.3};
