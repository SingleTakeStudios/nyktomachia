import {Supply} from '../core/enums.ts';
import {LONDON_SITES} from '../world/london/layout.ts';
import {assault} from './missions.boss.ts';
import type {Mission} from './missions.ts';

const depot = LONDON_SITES.find(s => s.id === 'depot')!,
  under = LONDON_SITES.find(s => s.id === 'landing')!;
/** The square with the column, the bus garage by the station, the flat in Covent Garden where the telephone rings, the green in front of the clock, and the gardens under the ship. */
export const COLUMN = [depot.x, depot.z] as const,
  GARAGE = [319, 1049] as const,
  KETTLE = [-893, -759] as const,
  CLOCKTOWER = [-1189, 561] as const,
  EMBANKMENT = [under.x, under.z] as const;

/** The story in London. The ship took trust: it speaks on the radio in the voices of friends, and nobody believes anybody any more. */
export const LONDON_MISSIONS: Mission[] = [
  {
    id: 'l1',
    title: 'The Magic Word',
    brief:
      'A bus driver who never says please, and a telephone that always does.',
    reward: 2100,
    steps: [
      {do: 'time', hour: 9.2},
      {do: 'music', song: 'dread'},
      {do: 'scene', id: 'please'},
      {do: 'checkpoint', at: COLUMN, yaw: 2.6},
      {do: 'say', lines: ['l1_vin', 'l1_part']},
      {
        do: 'deliver',
        at: GARAGE,
        tip: 310,
        text: 'Bring the brake pads to Vinnie at the bus garage',
        to: {
          model: 'ped_denim_m',
          role: 'vinnie',
          line: 'l1_pads',
          hello: 'l1_hello',
        },
        hint: 'The ship speaks in the voices of friends. It knows every word but no manners: whoever says please is not who they say they are.',
      },
      {do: 'wait', s: 1},
      {do: 'enter', tag: 'van', text: 'Get in the van'},
      {do: 'checkpoint'},
      {
        do: 'deliver',
        at: KETTLE,
        tip: 340,
        item: 'letter',
        text: 'Bring the letter to Edith in Covent Garden',
        lines: ['l1_way', 'l1_way2'],
        to: {
          model: 'ped_suit_f',
          role: 'civ_f',
          line: 'l1_edith',
          hello: 'l1_edith0',
        },
      },
      {do: 'checkpoint'},
      {do: 'music', song: 'battle'},
      {
        do: 'waves',
        at: KETTLE,
        list: [
          {stalker: 3, grunt: 2},
          {lancer: 2, grunt: 3},
        ],
        text: 'Defend the street',
        squad: {n: 3, who: 'locals'},
      },
      {do: 'say', lines: ['l1_tea', 'l1_end']},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'l2',
    title: 'The Only Honest Voice',
    brief: 'Three spires, thirteen tons of bronze, and one very long queue.',
    start: {at: COLUMN, text: 'Meet Vinnie at the column'},
    reward: 3300,
    steps: [
      {do: 'time', hour: 15.4},
      {do: 'music', song: 'battle'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['l2_vin']},
      {
        do: 'destroy',
        ids: ['spire1', 'spire2', 'spire3'],
        guard: {grunt: 3, stalker: 2, lancer: 1},
        text: 'Destroy the spires',
        squad: {n: 4, who: 'locals'},
        lines: ['l2_one', 'l2_two', 'l2_three'],
        hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].',
      },
      {do: 'music', song: 'stealth'},
      {do: 'checkpoint'},
      {do: 'time', hour: 20.6},
      {do: 'goto', at: CLOCKTOWER, r: 18, text: 'Drive to the great clock'},
      {do: 'checkpoint', at: CLOCKTOWER, yaw: 1.6},
      {do: 'music', song: 'battle'},
      {do: 'say', lines: ['l2_hold']},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, CLOCKTOWER[0] - 6, CLOCKTOWER[1] + 4],
          [Supply.Medkit, CLOCKTOWER[0] + 6, CLOCKTOWER[1] + 5],
          [Supply.Armor, CLOCKTOWER[0] - 4, CLOCKTOWER[1] - 7],
          [Supply.Grenade, CLOCKTOWER[0] + 7, CLOCKTOWER[1] - 4],
        ],
      },
      {
        do: 'defend',
        at: CLOCKTOWER,
        r: 42,
        seconds: 90,
        wave: {grunt: 2, stalker: 2, mite: 2},
        every: 17,
        text: 'Hold the green until the bell is free',
        squad: {n: 4, who: 'locals'},
      },
      {do: 'scene', id: 'bell'},
      {do: 'scene', id: 'severed'},
      {do: 'say', lines: ['l2_end']},
      {do: 'music', song: 'dread'},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'l3',
    title: 'Over and Out',
    brief: 'Shield. Backups. Core. Nobody has to say please.',
    start: {at: EMBANKMENT, text: "Meet Vinnie's people under the ship"},
    reward: 22000,
    steps: assault(
      EMBANKMENT,
      ['l3_sgt', 'l3_vin', 'l3_lead'],
      'queue',
      'radio_lofi',
    ),
  },
];
