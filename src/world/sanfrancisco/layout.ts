import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in San Francisco: the red bridge in the corner, the old airfield on the bay, the woods of the Presidio, and streets that go straight up. */
const LANDMARKS: Landmark[] = [
  ['Golden Gate Bridge', -2270, -1110, 400],
  ['Toll Plaza', -1960, -330, 160],
  ['Fort Point', -2211, -722, 80],
  ['Palace of Fine Arts', 318, 120, 120],
  ['Crissy Field', -1092, 10, 260],
  ['Marina Green', 1101, -222, 200],
  ['Fort Mason', 2060, -202, 200],
  ['Cable Car Turntable', 2381, -136, 70],
  ['Alta Plaza', 1251, 1397, 130],
  ['Lafayette Park', 2207, 1397, 140],
  ['Lyon Street Steps', 455, 901, 70],
  ['Mountain Lake', -1499, 1843, 160],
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
export const SANFRANCISCO_LAYOUT = cityLayout(
  places as unknown as Places,
  LANDMARKS,
);
/** Streets that touch, though they lie far apart: each ring leads to its twin. */
export const RINGS: [
  name: string,
  a: readonly [number, number],
  b: readonly [number, number],
][] = [
  ['Ring: Marina and Presidio', [800, -190], [-660, 500]],
  ['Ring: Lombard Street and the bridge', [1200, 480], [-1880, -310]],
  ['Ring: Pacific Heights and the Wharf', [1500, 1070], [2370, -20]],
  ['Ring: Richmond and Japantown', [-1200, 2150], [1750, 2100]],
  ['Ring: Crissy Field and Lafayette Park', [-300, -10], [2280, 1300]],
];
export const SANFRANCISCO_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Palace of Fine Arts',
    x: 421,
    z: 61,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Marina Green',
    x: 1101,
    z: -222,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Fort Mason',
    x: 2060,
    z: -202,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Lafayette Park',
    x: 2207,
    z: 1397,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Mountain Lake',
    x: -1499,
    z: 1843,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Golden Gate Bridge', 'G'],
      ['Toll Plaza', 'T'],
      ['Cable Car Turntable', 'C'],
      ['Alta Plaza', 'V'],
    ] as const
  ).map(([n, i]) => named(n, i)),
  ...RINGS.flatMap(([name, a, b], i) =>
    [a, b].map((p, k) => ({
      id: `ring${i}${k}`,
      name,
      x: p[0],
      z: p[1],
      yaw: 0,
      flat: 0,
      icon: 'R',
    })),
  ),
];
/** Where the streets have grown: x, z and how far round it. */
export const LONG = [
  [950, 520, 190],
  [1950, 330, 190],
  [-1420, 300, 220],
  [-640, 1100, 220],
  [480, 1750, 200],
  [-300, 2080, 200],
  [1400, 1900, 190],
  [1750, 950, 190],
] as const;
/** On the edge of the bay, looking at the bridge: the menu's backdrop. */
export const BLUFF = {x: -1130, z: -140, yaw: -2.3};
