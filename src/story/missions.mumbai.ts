import { Supply } from '../core/enums.ts';
import { MUMBAI_SITES } from '../world/mumbai/layout.ts';
import { assault } from './missions.boss.ts';
import type { Mission } from './missions.ts';

const depot = MUMBAI_SITES.find(s => s.id === 'depot')!, BAZAAR = [-98, -898] as const, SCHOOL = [-1178, -1595] as const;
/** The square by the gate where the couple arrives, the court in front of the great station, and the field under the ship. They stay dry at high tide. */
export const GATE = [depot.x, depot.z] as const, COURT = [600, 39] as const, FIELD = [74, 528] as const;

/** The story in Mumbai. The ship took the dry land: it rains, the sea stands in the streets, and it comes and goes with the tide. The van floats. */
export const MUMBAI_MISSIONS: Mission[] = [
  { id: 'b1', title: 'High Water', brief: 'Two lunch boxes, one month late. The van floats. Probably.', reward: 1300, steps: [
    { do: 'time', hour: 8.2 }, { do: 'music', song: 'dread' }, { do: 'scene', id: 'monsoon' }, { do: 'checkpoint', at: GATE, yaw: 3.1 }, { do: 'say', lines: ['b1_part'] }, { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'say', lines: ['b1_asha'] },
    { do: 'goto', at: COURT, r: 30, text: 'Drive through the water to the great station', ambush: { drone: 3 }, hint: 'The van floats. On foot the water slows you down, and it slows them down, too.' }, { do: 'deliver', at: COURT, tip: 240, text: 'Bring the supplies to Asha', to: { model: 'ped_suit_f', role: 'asha', line: 'b1_meds', hello: 'b1_hello' } }, { do: 'wait', s: 1 }, { do: 'checkpoint' }, { do: 'say', lines: ['b1_red'] },
    { do: 'deliver', at: BAZAAR, tip: 250, text: 'Take the red lunch box to the bazaar', to: { model: 'ped_tweed_m', role: 'civ_m', line: 'b1_man', hello: 'b1_man0' } }, { do: 'checkpoint' }, { do: 'say', lines: ['b1_blue'] },
    { do: 'goto', at: SCHOOL, r: 30, text: 'Take the blue lunch box to Girgaon', ambush: { drone: 4 } }, { do: 'deliver', at: SCHOOL, tip: 260, text: 'Give the lunch box to the teacher', to: { model: 'ped_green_f', role: 'civ_f', line: 'b1_lady', hello: 'b1_lady0' } }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'waves', at: SCHOOL, list: [{ mite: 6 }, { grunt: 4, stalker: 2 }], text: 'Defend the school', squad: { n: 3, who: 'locals' } }, { do: 'say', lines: ['b1_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'b2', title: 'The Eight Twelve', brief: 'Nine hundred people, three goats, and one train.', start: { at: COURT, text: 'Meet Asha at the station' }, reward: 2300, steps: [
    { do: 'time', hour: 7.1 }, { do: 'music', song: 'battle' }, { do: 'checkpoint' }, { do: 'say', lines: ['b2_asha'] },
    { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, stalker: 1, lancer: 2 }, text: 'Destroy the spires', squad: { n: 4, who: 'locals' }, lines: ['b2_one', 'b2_two', 'b2_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' },
    { do: 'goto', at: COURT, r: 16, text: 'Get back to the station' }, { do: 'checkpoint', at: COURT, yaw: 2 }, { do: 'music', song: 'battle' }, { do: 'say', lines: ['b2_hold'] },
    { do: 'pickup', items: [[Supply.Ammo, COURT[0] - 8, COURT[1] + 4], [Supply.Medkit, COURT[0] - 9, COURT[1] - 5], [Supply.Armor, COURT[0] - 3, COURT[1] + 10], [Supply.Grenade, COURT[0] - 5, COURT[1] - 10]] },
    { do: 'defend', at: COURT, r: 44, seconds: 90, wave: { grunt: 3, stalker: 1, mite: 2 }, every: 17, text: 'Hold the station while they board', squad: { n: 4, who: 'locals' } },
    { do: 'scene', id: 'lasttrain' }, { do: 'scene', id: 'severed' }, { do: 'say', lines: ['b2_end'] }, { do: 'music', song: 'dread' }, { do: 'wait', s: 2 } ] },
  { id: 'b3', title: 'Special Delivery', brief: 'Shield. Backups. Core. Take a towel.', start: { at: FIELD, text: 'Meet Asha\'s people under the ship' }, reward: 14000, steps: assault(FIELD, ['b3_sgt', 'b3_asha', 'b3_lead'], 'ebb', 'radio_rebetiko') },
];
