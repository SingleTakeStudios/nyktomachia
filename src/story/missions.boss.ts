import {AirStage, DeckPlace, Supply} from '../core/enums.ts';
import {BACKUPS, DECK} from '../world/shipDeck.ts';
import {PAD} from '../world/hullPad.ts';
import type {SceneId} from './cutscenes.ts';
import type {LineId, Step} from './missions.ts';

/** The attack on the big mothership over a city, in four parts: its shield, the backup generators inside, the way out, and the core. */
export const assault = (
  at: readonly [number, number],
  opening: LineId[],
  ending: SceneId | SceneId[],
  song: string,
): Step[] => [
  {do: 'time', hour: 10.5},
  {do: 'checkpoint', at},
  {do: 'say', lines: opening},
  {do: 'wait', s: 1},
  {do: 'scene', id: 'departure'},
  {do: 'music', song: 'combat'},
  {do: 'checkpoint', at, phase: 'The shield'},
  {
    do: 'airstrike',
    stage: AirStage.Shield,
    text: 'Destroy the shield generators on top of the mothership',
    lines: {half: 'm9_half'},
    hint: 'The shield stops the jet, the cannon and rockets. The laser passes through:   [3] laser   [2] rockets   [1] cannon   [Left mouse] fire',
  },
  {do: 'scene', id: 'landing'},
  {do: 'aboard', place: DeckPlace.Inside},
  {do: 'music', song: 'dread'},
  {
    do: 'pickup',
    items: [
      [Supply.Medkit, ...DECK.supplies[0]],
      [Supply.Ammo, ...DECK.supplies[1]],
      [Supply.Armor, ...DECK.supplies[2]],
      [Supply.Grenade, ...DECK.supplies[4]],
    ],
  },
  {do: 'checkpoint', at: DECK.arrive, yaw: 0, phase: 'Inside the mothership'},
  {do: 'say', lines: ['bs_in', 'md_2']},
  {
    do: 'goto',
    at: DECK.gate,
    r: 7,
    onFoot: true,
    text: 'Find the reactor hall',
  },
  {do: 'music', song: 'combat'},
  {
    do: 'sabotage',
    ids: BACKUPS,
    at: DECK.hall,
    waves: [
      {grunt: 3, stalker: 2},
      {grunt: 3, lancer: 1, drone: 1},
      {warden: 1, grunt: 3},
    ],
    text: 'Destroy the backup generators',
    hint: 'Shoot the glowing generators. Grenades and the launcher hurt them most.',
  },
  {
    do: 'checkpoint',
    at: [DECK.hall[0], DECK.hall[1] + 34],
    yaw: Math.PI,
    phase: 'Escape from the mothership',
  },
  {do: 'say', lines: ['bs_out']},
  {
    do: 'goto',
    at: DECK.lift,
    r: 3.4,
    onFoot: true,
    text: 'Fight your way back to the lift',
    raid: [
      {wave: {grunt: 3, mite: 3}, at: DECK.hall},
      {wave: {grunt: 2, brute: 1}, at: DECK.hangar},
    ],
  },
  {do: 'scene', id: 'lift'},
  {do: 'aboard', place: DeckPlace.Hull},
  {do: 'spawn', vehicle: 'jet', at: PAD.jet, yaw: PAD.out, tag: 'jet'},
  {do: 'checkpoint', at: PAD.exit, yaw: Math.PI},
  {
    do: 'enter',
    tag: 'jet',
    text: 'Get to the jet',
    raid: [{wave: {grunt: 2, drone: 2}, at: PAD.fight}],
  },
  {do: 'scene', id: 'launch'},
  {do: 'aboard', place: null},
  {do: 'checkpoint', at, phase: 'The core'},
  {do: 'music', song: 'combat'},
  {
    do: 'airstrike',
    stage: AirStage.Core,
    text: 'Destroy the core under the mothership',
    lines: {core: 'm9_core'},
    hint: '[1] cannon   [2] rockets   [3] laser   [Left mouse] fire   [Shift] afterburner',
  },
  {do: 'music', song: 'finale'},
  {do: 'scene', id: 'shipfall'},
  ...[ending].flat().map((id): Step => ({do: 'scene', id})),
  {do: 'invasion', level: 0},
  {do: 'music', song},
  {do: 'say', lines: ['bs_door']},
  {do: 'wait', s: 2},
];
