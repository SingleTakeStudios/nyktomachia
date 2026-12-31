import {Supply} from '../core/enums.ts';
import {SANFRANCISCO_SITES} from '../world/sanfrancisco/layout.ts';
import {assault} from './missions.boss.ts';
import type {Mission} from './missions.ts';

const depot = SANFRANCISCO_SITES.find(s => s.id === 'depot')!,
  under = SANFRANCISCO_SITES.find(s => s.id === 'landing')!;
/** The lagoon of the old palace, the turntable of the cable cars, a door that nobody can reach, the toll plaza, the middle of the bridge, and the green under the ship. */
export const ROTUNDA = [depot.x, depot.z] as const,
  TURNTABLE = [2381, -136] as const,
  ACROSS = [1444, 1241] as const,
  PLAZA = [-1959, -329] as const,
  SPAN = [-2330, -1660] as const,
  GREEN = [under.x, under.z] as const;

/** The story in San Francisco. The ship took distance: some streets never end, others lie side by side though they are miles apart. */
export const SANFRANCISCO_MISSIONS: Mission[] = [
  {
    id: 'f1',
    title: 'Across the Street',
    brief:
      'A shop that can be seen and not reached, and a woman who knows ropes.',
    reward: 1900,
    steps: [
      {do: 'time', hour: 8.6},
      {do: 'music', song: 'dread'},
      {do: 'scene', id: 'vertigo'},
      {do: 'checkpoint', at: ROTUNDA, yaw: 1.2},
      {do: 'say', lines: ['f1_part', 'f1_ira']},
      {
        do: 'deliver',
        at: TURNTABLE,
        tip: 290,
        text: 'Bring the rope to Iracema at the cable car turntable',
        to: {
          model: 'ped_green_f',
          role: 'iracema',
          line: 'f1_rope',
          hello: 'f1_hello',
        },
        hint: 'Some streets have grown longer than they look. A ring joins two streets that lie far apart: go through one.',
      },
      {do: 'wait', s: 1},
      {do: 'enter', tag: 'van', text: 'Get in the van'},
      {do: 'checkpoint'},
      {
        do: 'deliver',
        at: ACROSS,
        tip: 320,
        text: 'Bring the bread across the street',
        lines: ['f1_way', 'f1_way2'],
        to: {
          model: 'ped_suit_m',
          role: 'civ_m',
          line: 'f1_bread',
          hello: 'f1_bread0',
        },
      },
      {do: 'checkpoint'},
      {do: 'music', song: 'battle'},
      {
        do: 'waves',
        at: ACROSS,
        list: [
          {grunt: 3, mite: 4},
          {lancer: 2, grunt: 3},
        ],
        text: 'Defend the street',
        squad: {n: 3, who: 'locals'},
      },
      {do: 'say', lines: ['f1_near', 'f1_end']},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'f2',
    title: 'The Longest Bridge in the World',
    brief: 'Three spires, and a bridge that has forgotten where it ends.',
    start: {at: TURNTABLE, text: 'Meet Iracema at the turntable'},
    reward: 3100,
    steps: [
      {do: 'time', hour: 14.8},
      {do: 'music', song: 'battle'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['f2_ira']},
      {
        do: 'destroy',
        ids: ['spire1', 'spire2', 'spire3'],
        guard: {grunt: 4, brute: 1, lancer: 1},
        text: 'Destroy the spires',
        squad: {n: 4, who: 'locals'},
        lines: ['f2_one', 'f2_two', 'f2_three'],
        hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].',
      },
      {do: 'music', song: 'stealth'},
      {do: 'checkpoint'},
      {do: 'time', hour: 17.6},
      {
        do: 'goto',
        at: PLAZA,
        r: 18,
        text: 'Drive to the toll plaza of the bridge',
      },
      {do: 'checkpoint', at: PLAZA, yaw: -2.5},
      {do: 'music', song: 'battle'},
      {do: 'say', lines: ['f2_hold']},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, PLAZA[0] - 6, PLAZA[1] + 4],
          [Supply.Medkit, PLAZA[0] + 6, PLAZA[1] + 5],
          [Supply.Armor, PLAZA[0] - 4, PLAZA[1] - 7],
          [Supply.Grenade, PLAZA[0] + 7, PLAZA[1] - 4],
        ],
      },
      {
        do: 'defend',
        at: PLAZA,
        r: 42,
        seconds: 90,
        wave: {grunt: 3, lancer: 1, mite: 2},
        every: 17,
        text: 'Hold the plaza while the rope is tied',
        squad: {n: 4, who: 'locals'},
      },
      {do: 'checkpoint'},
      {do: 'enter', tag: 'van', text: 'Get in the van'},
      {
        do: 'goto',
        at: SPAN,
        r: 16,
        text: 'Drive out on the bridge',
        lines: ['f2_drive', 'f2_drive2'],
      },
      {do: 'scene', id: 'onestep'},
      {do: 'scene', id: 'severed'},
      {do: 'say', lines: ['f2_end']},
      {do: 'music', song: 'dread'},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'f3',
    title: 'Closer',
    brief: 'Shield. Backups. Core. Then cross the street.',
    start: {at: GREEN, text: "Meet Iracema's people under the ship"},
    reward: 20500,
    steps: assault(
      GREEN,
      ['f3_sgt', 'f3_ira', 'f3_lead'],
      'corner',
      'radio_sunny',
    ),
  },
];
