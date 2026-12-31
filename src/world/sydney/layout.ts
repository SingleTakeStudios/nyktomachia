import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Sydney: the harbour across the middle, the bridge over it, the sails on their point, the towers behind, and the fun fair on the far shore. */
const LANDMARKS: Landmark[] = [
  ['Opera House', 290, -545, 120],
  ['Harbour Bridge', -120, -1078, 300],
  ['Needle Tower', -287, 932, 60],
  ['Fort Denison', 1258, -787, 60],
  ['Fun Fair', -300, -1955, 120],
  ['Observatory Hill', -662, -267, 110],
  ['Hyde Park', -70, 1257, 180],
  ['Ferry Wharves', -167, 20, 110],
  ["Lady Macquarie's Point", 851, -149, 130],
  ['Sandstone Cathedral', 131, 1024, 70],
  ['Garden Runway', 707, 255, 190],
  ['Fish Market', -1988, 1384, 110],
];
const named = (name: string, icon: string): Site => {
  const l = LANDMARKS.find(v => v[0] === name)!;
  return {
    id: name.toLowerCase().replaceAll(' ', '-').replace("'", ''),
    name,
    x: l[1],
    z: l[2],
    yaw: 0,
    flat: 0,
    icon,
  };
};
export const SYDNEY_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const SYDNEY_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Circular Quay',
    x: -12,
    z: 90,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Hyde Park',
    x: -70,
    z: 1257,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Fun Fair',
    x: -215,
    z: -1891,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Wentworth Park',
    x: -1764,
    z: 1730,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Rushcutters Bay',
    x: 1600,
    z: 1400,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Opera House', 'O'],
      ['Harbour Bridge', 'B'],
      ['Needle Tower', 'T'],
      ['Fort Denison', 'F'],
      ['Observatory Hill', 'H'],
      ['Sandstone Cathedral', 'C'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** What can be seen from far away and never moves. Looking at one steadies the compass. */
export const BEARINGS: readonly {
  name: string;
  x: number;
  y: number;
  z: number;
  /** How far from it another building may begin to hide it. */ r: number;
}[] = [
  {name: 'Opera House', x: 290, y: 45, z: -545, r: 90},
  {name: 'Harbour Bridge', x: -120, y: 95, z: -1078, r: 60},
  {name: 'Needle Tower', x: -287, y: 270, z: 932, r: 45},
  {name: 'Fort Denison', x: 1258, y: 13, z: -787, r: 45},
  {name: 'Fun Fair', x: -330, y: 16, z: -1969, r: 30},
  {name: 'Sandstone Cathedral', x: 131, y: 60, z: 1060, r: 60},
];
/** Under the trees of the point, looking at the sails with the bridge behind them: the menu's backdrop. */
export const POINT = {x: 851, z: -149, yaw: -2.2};
