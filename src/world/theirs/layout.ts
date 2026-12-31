import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import harbour from './harbour.json' with {type: 'json'};
import factory from './factory.json' with {type: 'json'};
import capital from './capital.json' with {type: 'json'};

/** Three places on the world the ships came from. tools/maps/theirs.py invents their streets; nothing here is on any map of ours. */
const site = (
  id: string,
  name: string,
  x: number,
  z: number,
  icon: string,
): Site => ({id, name, x, z, yaw: 0, flat: 0, icon});
const spires = (
  names: readonly [string, string, string],
  at: readonly (readonly [number, number])[],
) => names.map((n, i) => site(`spire${i + 1}`, n, at[i]![0], at[i]![1], 'S'));
const QUAY: Landmark[] = [
    ['First Quay', 0, 215, 110],
    ['The Singing Tower', -470, 330, 60],
  ],
  WORKS: Landmark[] = [['The Slipway', 0, 0, 400]],
  SEAT: Landmark[] = [['The Seat', 0, 0, 260]];

/** The harbour, where those who did not want the war have been hiding under everybody's nose. */
export const HARBOUR_LAYOUT = cityLayout(harbour as unknown as Places, QUAY);
export const HARBOUR_SITES: Site[] = [
  site('depot', 'First Quay', 0, 215, 'Q'),
  site('landing', 'Under the guard ship', 0, -60, 'X'),
  ...spires(
    [
      'Watchtower: Shell Yard',
      'Watchtower: East Pier',
      'Watchtower: Upper Ring',
    ],
    [
      [-1200, 200],
      [1250, 160],
      [-380, -900],
    ],
  ),
];
/** The factory. Every ship over every city was built on this slipway. */
export const FACTORY_LAYOUT = cityLayout(factory as unknown as Places, WORKS);
export const FACTORY_SITES: Site[] = [
  site('depot', 'South Gate', 1, 1624, 'G'),
  site('landing', 'The Slipway', 0, 0, 'X'),
  ...spires(
    ['Furnace: Press Halls', 'Furnace: The Moulds', 'Furnace: Rim Shops'],
    [
      [-945, 910],
      [945, 910],
      [-945, -910],
    ],
  ),
];
/** The capital, built in rings, so that everybody is always on the way to somebody more important. */
export const CAPITAL_LAYOUT = cityLayout(capital as unknown as Places, SEAT);
export const CAPITAL_SITES: Site[] = [
  site('depot', 'The Waiting Rooms', 0, 1040, 'W'),
  site('landing', 'The Seat', 0, 0, 'X'),
  ...spires(
    ['Voice: West Queue', 'Voice: East Queue', 'Voice: The Archive'],
    [
      [-1090, 640],
      [1100, -620],
      [-200, -1690],
    ],
  ),
];
/** The menu's backdrops. */
export const VIEWS = {
  harbour: {x: -120, z: 222, yaw: 0.5},
  factory: {x: 40, z: 318, yaw: Math.PI},
  capital: {x: 6, z: 1050, yaw: Math.PI},
} as const;
/** The ship that will never be finished, and the steps up to the Seat. */
export const SLIP = {r: 230} as const,
  STEPS = {foot: 215, top: 74} as const;
