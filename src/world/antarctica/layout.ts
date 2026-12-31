import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are at the end of the world: a base of huts and tanks on the last bare ground, a wooden hut older than all of them, and the frozen sea, on which one can drive and land. */
const LANDMARKS: Landmark[] = [
  ['Snow Chapel', -195, 134, 40],
  ["Explorers' Hut", -672, -24, 50],
  ['Memorial Hill', 484, 815, 150],
  ['White Domes', -200, -1790, 110],
  ['Wind Turbines', 1180, -760, 160],
  ['Ice Runway', -1900, 700, 220],
  ['Drill Site', -700, 1900, 90],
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
export const ANTARCTICA_LAYOUT = cityLayout(
  places as unknown as Places,
  LANDMARKS,
);
/** No spires here, and no ship in the sky. The one that matters lies under the drill site. */
export const ANTARCTICA_SITES: Site[] = [
  {id: 'depot', name: 'Ice Base', x: 111, z: 61, yaw: 0, flat: 0, icon: 'P'}, // where the couple arrives
  {
    id: 'landing',
    name: 'Drill Site',
    x: -700,
    z: 1914,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // above the old ship
  ...(
    [
      ['Snow Chapel', 'C'],
      ["Explorers' Hut", 'H'],
      ['Memorial Hill', 'M'],
      ['White Domes', 'D'],
      ['Wind Turbines', 'W'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** Stoves, and the lamps at the drill: whoever stands beside one gets warm. x, z. */
export const STOVES = [
  [-181, 152],
  [-652, -38],
  [-692, 1908],
  [-712, 1890],
  [-1886, 660],
  [2281, 400],
] as const;
/** On the slope of the hill with the cross, looking over the base and the frozen sea: the menu's backdrop. */
export const SLOPE = {x: 330, z: 610, yaw: -2.4};
