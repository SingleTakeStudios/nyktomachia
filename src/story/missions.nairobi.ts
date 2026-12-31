import {Supply} from '../core/enums.ts';
import {HORN, NAIROBI_SITES, RALLY} from '../world/nairobi/layout.ts';
import {assault} from './missions.boss.ts';
import type {Mission} from './missions.ts';

const depot = NAIROBI_SITES.find(s => s.id === 'depot')!,
  under = NAIROBI_SITES.find(s => s.id === 'landing')!;
/** The square, the clinic by the museum, the horn among the elephants, and the park under the ship. */
export const CITY_SQUARE = [depot.x, depot.z] as const,
  CLINIC = [-449, -1772] as const,
  ELEPHANTS = [HORN[0], HORN[1]] as const,
  MEADOW = [RALLY[0], RALLY[1]] as const,
  UHURU = [under.x, under.z] as const;

/** The story in Nairobi. The ship took the animals; and for the first time, some of those who came with it stand on our side. */
export const NAIROBI_MISSIONS: Mission[] = [
  {
    id: 'w1',
    title: 'Nobody Barks',
    brief: 'No dog, no bird, no frog at night.',
    reward: 2400,
    steps: [
      {do: 'time', hour: 16.4},
      {do: 'music', song: 'dread'},
      {do: 'scene', id: 'ranks'},
      {do: 'checkpoint', at: CITY_SQUARE, yaw: 4.2},
      {do: 'say', lines: ['w1_kam', 'w1_part']},
      {
        do: 'deliver',
        at: CLINIC,
        tip: 330,
        text: 'Bring the medicine to Kamau, the vet, by the museum',
        lines: ['w1_way', 'w1_way2'],
        to: {
          model: 'ped_tweed_m',
          role: 'kamau',
          line: 'w1_note',
          hello: 'w1_hello',
        },
      },
      {do: 'wait', s: 1},
      {do: 'checkpoint'},
      {
        do: 'goto',
        at: ELEPHANTS,
        r: 70,
        text: 'Drive to the elephants in Central Park',
      },
      {do: 'say', lines: ['w1_see']},
      {do: 'checkpoint'},
      {do: 'music', song: 'battle'},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, HORN[0] + 14, HORN[1] + 26],
          [Supply.Medkit, HORN[0] + 18, HORN[1] + 24],
        ],
      },
      {
        do: 'unwind',
        ids: ['horn'],
        text: 'Break the horn that holds the elephants',
        hint: 'They charge in a straight line, through everything. Step aside, and let the aliens stand in the way.',
      },
      {do: 'say', lines: ['w1_free']},
      {do: 'checkpoint'},
      {
        do: 'waves',
        at: ELEPHANTS,
        list: [{grunt: 5}, {stalker: 2, grunt: 3}, {brute: 2, lancer: 1}],
        text: 'Fight beside the elephants',
      },
      {do: 'scene', id: 'visitors'},
      {do: 'say', lines: ['w1_end']},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'w2',
    title: 'Those Who Put Down the Gun',
    brief: 'And picked it up again, on the other side.',
    start: {at: CITY_SQUARE, text: 'Meet Kamau and the visitors on the square'},
    reward: 3500,
    steps: [
      {do: 'time', hour: 9.2},
      {do: 'music', song: 'battle'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['w2_kam', 'w2_eld']},
      {
        do: 'destroy',
        ids: ['spire1', 'spire2', 'spire3'],
        guard: {grunt: 3, brute: 1, lancer: 1},
        text: 'Destroy the spires',
        squad: {n: 4, who: 'kin'},
        lines: ['w2_one', 'w2_two', 'w2_three'],
        hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].',
      },
      {do: 'checkpoint'},
      {
        do: 'goto',
        at: MEADOW,
        r: 18,
        text: 'Get to Uhuru Park: the herds are coming',
      },
      {do: 'checkpoint', at: MEADOW, yaw: 3.5},
      {do: 'say', lines: ['w2_hold']},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, MEADOW[0] + 4, MEADOW[1] + 5],
          [Supply.Medkit, MEADOW[0] - 4, MEADOW[1] + 6],
          [Supply.Armor, MEADOW[0] + 6, MEADOW[1] + 2],
          [Supply.Grenade, MEADOW[0] - 6, MEADOW[1] + 3],
        ],
      },
      {
        do: 'defend',
        at: MEADOW,
        r: 38,
        seconds: 85,
        wave: {grunt: 4, brute: 1},
        every: 15,
        text: 'Hold the park, with everyone who has teeth',
        squad: {n: 5, who: 'kin'},
      },
      {do: 'scene', id: 'stampede'},
      {do: 'scene', id: 'severed'},
      {do: 'say', lines: ['w2_end']},
      {do: 'music', song: 'dread'},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'w3',
    title: 'The Night Shift',
    brief: 'Shield. Backups. Core. And somebody inside who opens doors.',
    start: {at: UHURU, text: "Meet Eldri's people under the ship"},
    reward: 24000,
    steps: assault(
      UHURU,
      ['w3_sgt', 'w3_eld', 'w3_lead'],
      'frogs',
      'radio_sunny',
    ),
  },
];
