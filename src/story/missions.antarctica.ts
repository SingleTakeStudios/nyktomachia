import { DeckPlace, Supply } from '../core/enums.ts';
import { ANTARCTICA_SITES, STOVES } from '../world/antarctica/layout.ts';
import { BACKUPS, DECK } from '../world/shipDeck.ts';
import type { Mission } from './missions.ts';

const depot = ANTARCTICA_SITES.find(s => s.id === 'depot')!, rig = ANTARCTICA_SITES.find(s => s.id === 'landing')!;
/** The yard of the base, the laboratory where Halvor lives, the door of the explorers' hut, and the hole in the ice. */
export const ICE_YARD = [depot.x, depot.z] as const, LAB = [-133, 54] as const, HUT = [-650, -34] as const, RIG = [rig.x, rig.z] as const, RIDGE = [STOVES[5][0], STOVES[5][1]] as const;

/** The story in Antarctica: one long mission. Nothing was taken here. Something was hidden, by those who did not want this war. */
export const ANTARCTICA_MISSIONS: Mission[] = [
  { id: 'u1', title: 'What the Ice Keeps', brief: 'Every compass points here. Nobody has looked down yet.', reward: 9000, steps: [
    { do: 'time', hour: 13 }, { do: 'music', song: 'stealth' }, { do: 'scene', id: 'white' }, { do: 'checkpoint', at: ICE_YARD, yaw: -1.4 }, { do: 'say', lines: ['u1_part', 'u1_hal'] },
    { do: 'deliver', at: LAB, tip: 320, text: 'Bring the supplies to Halvor', to: { model: 'ped_tweed_m', role: 'halvor', line: 'u1_tea', hello: 'u1_hello' }, hint: 'It is cold. On foot you freeze; the van and the stoves are warm.' }, { do: 'wait', s: 1 },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'checkpoint' }, { do: 'goto', at: HUT, r: 16, text: 'Drive to the explorers\' hut', lines: ['u1_hut'] }, { do: 'checkpoint' },
    { do: 'take', at: HUT, flag: 'drillhead', prompt: 'Take the drill head', text: 'Find the old drill head at the hut' }, { do: 'music', song: 'battle' }, { do: 'say', lines: ['u1_hunt'] },
    { do: 'waves', at: HUT, list: [{ stalker: 3, mite: 4 }, { stalker: 2, lancer: 1, grunt: 3 }], text: 'Fight off the hunters' }, { do: 'say', lines: ['u1_seek', 'u1_seek2'] }, { do: 'wait', s: 1 }, { do: 'music', song: 'stealth' },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'goto', at: RIG, r: 16, text: 'Drive over the frozen sea to the drill', lines: ['u1_ice', 'u1_ice2'], ambush: { drone: 4 } }, { do: 'checkpoint', at: RIG, yaw: Math.PI, phase: 'The drill' }, { do: 'music', song: 'battle' }, { do: 'say', lines: ['u1_drill'] },
    { do: 'pickup', items: [[Supply.Ammo, RIG[0] - 7, RIG[1] + 5], [Supply.Medkit, RIG[0] + 7, RIG[1] + 6], [Supply.Armor, RIG[0] + 9, RIG[1] - 2], [Supply.Grenade, RIG[0] - 9, RIG[1] - 3]] },
    { do: 'defend', at: RIG, r: 44, seconds: 90, wave: { stalker: 2, grunt: 2, mite: 2 }, every: 17, text: 'Keep the drill running', squad: { n: 3, who: 'locals' } },
    { do: 'scene', id: 'shaft' }, { do: 'aboard', place: DeckPlace.Inside }, { do: 'music', song: 'dread' }, { do: 'checkpoint', at: DECK.arrive, yaw: 0, phase: 'Under the ice' }, { do: 'say', lines: ['u1_dark', 'u1_dark2'] },
    { do: 'goto', at: DECK.gate, r: 7, onFoot: true, text: 'Look around the old ship' }, { do: 'say', lines: ['u1_hearts'] },
    ...BACKUPS.map((id): Mission['steps'][number] => ({ do: 'take', at: DECK.backups[id], flag: id, prompt: 'Lay your hand on it', text: 'Wake the three hearts of the ship' })),
    { do: 'say', lines: ['u1_awake'] }, { do: 'goto', at: DECK.plans, r: 6, onFoot: true, text: 'Go through the door that has opened' }, { do: 'scene', id: 'elders' }, { do: 'checkpoint', at: [DECK.hall[0], DECK.hall[1] + 34], yaw: Math.PI, phase: 'The hunters are inside' },
    { do: 'music', song: 'combat' }, { do: 'say', lines: ['u1_inside'] }, { do: 'waves', at: DECK.hall, list: [{ grunt: 3, stalker: 2 }, { lancer: 2, grunt: 2 }], text: 'Defend the crew' },
    { do: 'goto', at: DECK.lift, r: 3.4, onFoot: true, text: 'Get back to the shaft', raid: [{ wave: { grunt: 2, mite: 3 }, at: DECK.hangar }] }, { do: 'scene', id: 'daylight' }, { do: 'aboard', place: null }, { do: 'checkpoint', at: RIG, yaw: Math.PI, phase: 'Buy them time' },
    { do: 'say', lines: ['u1_time', 'u1_time2'] }, { do: 'waves', at: RIG, list: [{ grunt: 4, lancer: 1 }, { brute: 1, stalker: 2 }, { warden: 1, grunt: 3 }], text: 'Hold the ice until the ship is free', squad: { n: 3, who: 'locals' } },
    { do: 'music', song: 'finale' }, { do: 'scene', id: 'icebreak' }, { do: 'invasion', level: 0 }, { do: 'music', song: 'radio_sunny' }, { do: 'say', lines: ['bs_door'] }, { do: 'wait', s: 2 } ] },
];
