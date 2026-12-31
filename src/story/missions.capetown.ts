import {Supply} from '../core/enums.ts';
import {CAPETOWN_SITES} from '../world/capetown/layout.ts';
import {assault} from './missions.boss.ts';
import type {Mission} from './missions.ts';

const depot = CAPETOWN_SITES.find(s => s.id === 'depot')!,
  under = CAPETOWN_SITES.find(s => s.id === 'landing')!;
/** The parade ground, the workshop with the kites among the coloured houses, the gun on the hill that says when it is noon, and the garden under the ship. */
export const PARADE_GROUND = [depot.x, depot.z] as const,
  KITEMAKER = [-326, -736] as const,
  NOON_GUN = [-605, -1428] as const,
  HARBOUR = [481, -2142] as const,
  GARDEN_PATH = [under.x, under.z] as const;

/** The story in Cape Town. The ship took the wind, and nothing that has wings can use them. */
export const CAPETOWN_MISSIONS: Mission[] = [
  {
    id: 'c1',
    title: 'Dead Calm',
    brief: 'The gulls are walking to work.',
    reward: 2300,
    steps: [
      {do: 'time', hour: 10.6},
      {do: 'music', song: 'dread'},
      {do: 'scene', id: 'becalmed'},
      {do: 'checkpoint', at: PARADE_GROUND, yaw: 3.4},
      {do: 'say', lines: ['c1_tha', 'c1_part']},
      {
        do: 'deliver',
        at: KITEMAKER,
        tip: 320,
        text: 'Bring the silk to Thandi in Bo-Kaap',
        lines: ['c1_way', 'c1_way2'],
        to: {
          model: 'ped_hoodie_f',
          role: 'thandi',
          line: 'c1_silk',
          hello: 'c1_hello',
        },
        hint: 'The last wind of the city is tied to these kites. It throws you up, and you glide where you look.',
      },
      {do: 'wait', s: 1},
      {do: 'checkpoint'},
      {
        do: 'deliver',
        at: NOON_GUN,
        tip: 360,
        item: 'letter',
        text: 'Bring the fuses to the gunner on the hill: take hold of the kite',
        to: {
          model: 'ped_worker_m',
          role: 'civ_m',
          line: 'c1_gunner',
          hello: 'c1_gunner0',
        },
      },
      {do: 'checkpoint'},
      {do: 'music', song: 'battle'},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, NOON_GUN[0] + 4, NOON_GUN[1] + 5],
          [Supply.Medkit, NOON_GUN[0] - 4, NOON_GUN[1] + 6],
        ],
      },
      {
        do: 'waves',
        at: NOON_GUN,
        list: [
          {grunt: 4, stalker: 2},
          {lancer: 2, grunt: 3},
        ],
        text: 'Defend the gun',
        squad: {n: 3, who: 'locals'},
      },
      {do: 'say', lines: ['c1_end', 'c1_end2']},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'c2',
    title: 'The Cape Doctor',
    brief: 'He comes from the south-east, and he has been held up.',
    start: {at: PARADE_GROUND, text: 'Meet Thandi on the parade ground'},
    reward: 3400,
    steps: [
      {do: 'time', hour: 9.4},
      {do: 'music', song: 'battle'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['c2_tha']},
      {
        do: 'destroy',
        ids: ['spire1', 'spire2', 'spire3'],
        guard: {grunt: 3, brute: 1, lancer: 1},
        text: 'Destroy the spires',
        squad: {n: 4, who: 'locals'},
        lines: ['c2_one', 'c2_two', 'c2_three'],
        hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].',
      },
      {do: 'music', song: 'stealth'},
      {do: 'checkpoint'},
      {do: 'time', hour: 11.5},
      {
        do: 'goto',
        at: NOON_GUN,
        r: 16,
        text: 'Get to the Noon Gun before twelve',
      },
      {do: 'checkpoint', at: NOON_GUN, yaw: 0.4},
      {do: 'music', song: 'battle'},
      {do: 'say', lines: ['c2_hold']},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, NOON_GUN[0] + 4, NOON_GUN[1] + 5],
          [Supply.Medkit, NOON_GUN[0] - 4, NOON_GUN[1] + 6],
          [Supply.Armor, NOON_GUN[0] + 6, NOON_GUN[1] + 2],
          [Supply.Grenade, NOON_GUN[0] - 6, NOON_GUN[1] + 3],
        ],
      },
      {
        do: 'defend',
        at: NOON_GUN,
        r: 34,
        seconds: 90,
        wave: {grunt: 3, stalker: 2},
        every: 17,
        text: 'Hold the hill until noon',
        squad: {n: 4, who: 'locals'},
      },
      {do: 'scene', id: 'doctor'},
      {do: 'scene', id: 'severed'},
      {do: 'say', lines: ['c2_end']},
      {do: 'music', song: 'dread'},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'c3',
    title: 'Clear for Take-Off',
    brief: 'Shield. Backups. Core. And wind from behind.',
    start: {at: GARDEN_PATH, text: "Meet Thandi's people under the ship"},
    reward: 23500,
    steps: assault(
      GARDEN_PATH,
      ['c3_sgt', 'c3_tha', 'c3_lead'],
      'kites',
      'radio_sunny',
    ),
  },
];
