import {Supply} from '../core/enums.ts';
import {SYDNEY_SITES} from '../world/sydney/layout.ts';
import {assault} from './missions.boss.ts';
import type {Mission} from './missions.ts';

const depot = SYDNEY_SITES.find(s => s.id === 'depot')!,
  HYDE = SYDNEY_SITES.find(s => s.id === 'landing')!,
  CAPTAIN = [496, -1498] as const,
  MIDDLE = [-120, -1078] as const;
/** The quay where the couple arrives, the wharves where Merle waits, the green under the south end of the bridge, and the park under the ship. */
export const QUAYS = [depot.x, depot.z] as const,
  WHARF = [-167, 20] as const,
  PIER = [-189, -759] as const,
  HYDE_PARK = [HYDE.x, HYDE.z] as const;

/** The story in Sydney. The ship took direction: map and arrow lie, and only what never moves can be trusted. */
export const SYDNEY_MISSIONS: Mission[] = [
  {
    id: 'y1',
    title: 'No North',
    brief:
      'The map lies, the compass lies, and the ferry has passed nine times.',
    reward: 1700,
    steps: [
      {do: 'time', hour: 9.1},
      {do: 'music', song: 'dread'},
      {do: 'scene', id: 'nonorth'},
      {do: 'checkpoint', at: QUAYS, yaw: 3.6},
      {do: 'say', lines: ['y1_part', 'y1_merle']},
      {
        do: 'deliver',
        at: WHARF,
        tip: 270,
        text: 'Bring the supplies to Merle',
        to: {
          model: 'ped_green_f',
          role: 'merle',
          line: 'y1_meds',
          hello: 'y1_hello',
        },
        hint: 'The map lies. Look straight at the bridge, the Opera House or a tower until you have a bearing.',
      },
      {do: 'wait', s: 1},
      {do: 'enter', tag: 'van', text: 'Get in the van'},
      {do: 'checkpoint'},
      {
        do: 'goto',
        at: MIDDLE,
        r: 26,
        text: 'Drive across the Harbour Bridge',
        lines: ['y1_bridge'],
        ambush: {drone: 4},
      },
      {
        do: 'deliver',
        at: CAPTAIN,
        tip: 300,
        item: 'letter',
        text: 'Bring the logbook to the captain in Kirribilli',
        to: {
          model: 'ped_worker_m',
          role: 'civ_m',
          line: 'y1_cap',
          hello: 'y1_cap0',
        },
      },
      {do: 'checkpoint'},
      {do: 'music', song: 'battle'},
      {
        do: 'waves',
        at: CAPTAIN,
        list: [
          {grunt: 4, mite: 4},
          {stalker: 2, lancer: 1, grunt: 2},
        ],
        text: "Defend the captain's street",
        squad: {n: 3, who: 'locals'},
      },
      {do: 'say', lines: ['y1_letters', 'y1_end']},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'y2',
    title: 'Forty Boats',
    brief: 'Three spires, two tons of fireworks, and a wrong date.',
    start: {at: WHARF, text: 'Meet Merle at the ferry wharves'},
    reward: 2900,
    steps: [
      {do: 'time', hour: 16.4},
      {do: 'music', song: 'battle'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['y2_merle']},
      {
        do: 'destroy',
        ids: ['spire1', 'spire2', 'spire3'],
        guard: {grunt: 3, brute: 1, lancer: 1},
        text: 'Destroy the spires',
        squad: {n: 4, who: 'locals'},
        lines: ['y2_one', 'y2_two', 'y2_three'],
        hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].',
      },
      {do: 'music', song: 'stealth'},
      {do: 'checkpoint'},
      {do: 'time', hour: 20.4},
      {
        do: 'goto',
        at: PIER,
        r: 18,
        text: 'Drive to the south end of the bridge',
      },
      {do: 'checkpoint', at: PIER, yaw: 0.5},
      {do: 'music', song: 'battle'},
      {do: 'say', lines: ['y2_hold']},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, PIER[0] - 7, PIER[1] + 4],
          [Supply.Medkit, PIER[0] + 6, PIER[1] + 7],
          [Supply.Armor, PIER[0] - 3, PIER[1] + 9],
          [Supply.Grenade, PIER[0] + 8, PIER[1] - 3],
        ],
      },
      {
        do: 'defend',
        at: PIER,
        r: 42,
        seconds: 90,
        wave: {grunt: 3, stalker: 1, mite: 2},
        every: 17,
        text: 'Hold the bridge while they load the fireworks',
        squad: {n: 4, who: 'locals'},
      },
      {do: 'scene', id: 'fireworks'},
      {do: 'scene', id: 'severed'},
      {do: 'say', lines: ['y2_end']},
      {do: 'music', song: 'dread'},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'y3',
    title: 'Which Way Is Up',
    brief: 'Shield. Backups. Core. Then down.',
    start: {at: HYDE_PARK, text: "Meet Merle's people under the ship"},
    reward: 19000,
    steps: assault(
      HYDE_PARK,
      ['y3_sgt', 'y3_merle', 'y3_lead'],
      'southward',
      'radio_sunny',
    ),
  },
];
