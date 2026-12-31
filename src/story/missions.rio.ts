import {Supply} from '../core/enums.ts';
import {RIO_SITES} from '../world/rio/layout.ts';
import {assault} from './missions.boss.ts';
import type {Mission} from './missions.ts';

const depot = RIO_SITES.find(s => s.id === 'depot')!,
  under = RIO_SITES.find(s => s.id === 'landing')!;
/** The square at the red beach, the workshop in Urca, the door in Botafogo where a man waits for his wife, the yard of the samba school, and the gardens under the ship. */
export const RED_BEACH = [depot.x, depot.z] as const,
  WORKSHOP = [1752, -1182] as const,
  WAITING = [-349, -918] as const,
  SAMBA = [391, 1011] as const,
  GARDENS = [under.x, under.z] as const;

/** The story in Rio. The ship took faces: nobody knows who is who, and some of those in the street are nobody. Drums bring faces back. */
export const RIO_MISSIONS: Mission[] = [
  {
    id: 'r1',
    title: 'Nobody You Know',
    brief: 'A city without faces, a woman who paints them, and a drum.',
    reward: 1800,
    steps: [
      {do: 'time', hour: 9.4},
      {do: 'music', song: 'dread'},
      {do: 'scene', id: 'faceless'},
      {do: 'checkpoint', at: RED_BEACH, yaw: -2.4},
      {do: 'say', lines: ['r1_part', 'r1_jus']},
      {
        do: 'deliver',
        at: WORKSHOP,
        tip: 280,
        text: 'Bring the supplies to Jussara in Urca',
        to: {
          model: 'ped_tee_f',
          role: 'jussara',
          line: 'r1_paint',
          hello: 'r1_hello',
        },
        hint: 'Nobody here has a face, and some of them are not people. Stay near the drums to see who is who.',
      },
      {do: 'wait', s: 1},
      {do: 'enter', tag: 'van', text: 'Get in the van'},
      {do: 'checkpoint'},
      {
        do: 'deliver',
        at: WAITING,
        tip: 310,
        item: 'letter',
        text: 'Bring the letter to the man in Botafogo',
        lines: ['r1_way', 'r1_way2'],
        to: {
          model: 'ped_tweed_m',
          role: 'civ_m',
          line: 'r1_old',
          hello: 'r1_old0',
        },
      },
      {do: 'checkpoint'},
      {do: 'music', song: 'battle'},
      {
        do: 'waves',
        at: WAITING,
        list: [
          {stalker: 3, mite: 3},
          {stalker: 2, lancer: 1, grunt: 2},
        ],
        text: 'Fight off those who are nobody',
        squad: {n: 3, who: 'locals'},
      },
      {do: 'say', lines: ['r1_hum', 'r1_end']},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'r2',
    title: 'Carnival in the Wrong Month',
    brief: 'Three spires, three hundred drums, and one parade.',
    start: {at: SAMBA, text: 'Meet Jussara at the samba yard'},
    reward: 3000,
    steps: [
      {do: 'time', hour: 15.8},
      {do: 'music', song: 'battle'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['r2_jus']},
      {
        do: 'destroy',
        ids: ['spire1', 'spire2', 'spire3'],
        guard: {grunt: 3, brute: 1, stalker: 2},
        text: 'Destroy the spires',
        squad: {n: 4, who: 'locals'},
        lines: ['r2_one', 'r2_two', 'r2_three'],
        hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].',
      },
      {do: 'music', song: 'stealth'},
      {do: 'checkpoint'},
      {do: 'time', hour: 19.6},
      {do: 'goto', at: SAMBA, r: 18, text: 'Drive back to the samba yard'},
      {do: 'checkpoint', at: SAMBA, yaw: 2.6},
      {do: 'music', song: 'battle'},
      {do: 'say', lines: ['r2_hold']},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, SAMBA[0] - 6, SAMBA[1] + 4],
          [Supply.Medkit, SAMBA[0] + 6, SAMBA[1] + 5],
          [Supply.Armor, SAMBA[0] - 4, SAMBA[1] - 7],
          [Supply.Grenade, SAMBA[0] + 7, SAMBA[1] - 4],
        ],
      },
      {
        do: 'defend',
        at: SAMBA,
        r: 42,
        seconds: 90,
        wave: {stalker: 2, grunt: 2, mite: 2},
        every: 17,
        text: 'Hold the yard until the parade is ready',
        squad: {n: 4, who: 'locals'},
      },
      {do: 'scene', id: 'parade'},
      {do: 'scene', id: 'severed'},
      {do: 'say', lines: ['r2_end']},
      {do: 'music', song: 'dread'},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'r3',
    title: 'Behind the Mask',
    brief: 'Shield. Backups. Core. Then look in a mirror.',
    start: {at: GARDENS, text: "Meet Jussara's people under the ship"},
    reward: 20000,
    steps: assault(
      GARDENS,
      ['r3_sgt', 'r3_jus', 'r3_lead'],
      'mirrors',
      'radio_sunny',
    ),
  },
];
