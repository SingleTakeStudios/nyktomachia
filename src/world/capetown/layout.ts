import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Cape Town: a bowl between a flat mountain, a lion made of rock, and two oceans. */
const LANDMARKS: Landmark[] = [
  ['Grand Parade', 595, -357, 110],
  ['Castle of Good Hope', 889, -235, 140],
  ['City Hall', 536, -287, 60],
  ["Company's Garden", -102, -19, 230],
  ['Noon Gun', -597, -1429, 140],
  ['Signal Hill', -1450, -1090, 420],
  ['Clock Tower', 384, -2387, 90],
  ['Cape Town Station', 784, -622, 250],
  ['De Waal Park', -434, 1001, 230],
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
export const CAPETOWN_LAYOUT = cityLayout(
  places as unknown as Places,
  LANDMARKS,
);
export const CAPETOWN_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Grand Parade',
    x: 595,
    z: -357,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: "Company's Garden",
    x: -128,
    z: -45,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Foreshore',
    x: 947,
    z: -1006,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: De Waal Park',
    x: -434,
    z: 1001,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: District Six',
    x: 1501,
    z: 301,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Castle of Good Hope', 'C'],
      ['Noon Gun', 'G'],
      ['Clock Tower', 'T'],
      ['Signal Hill', 'H'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** Where Thandi's kites are tied down, each with the last bit of wind of its street. */
export const KITES: readonly (readonly [number, number])[] = [
  [-331, -728],
  [725, -186],
  [-440, 990],
  [1128, 262],
  [-1293, 525],
  [301, 889],
  [-1905, -2332],
  [488, -2138],
  [930, -1000],
  [-596, -1418],
];
/** On the slope above the city, looking at the mountain: the menu's backdrop. */
export const HILLSIDE = {x: -605, z: -1428, yaw: 0.2};
