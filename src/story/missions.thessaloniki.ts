import { Supply } from '../core/enums.ts';
import { THESSALONIKI_SITES } from '../world/thessaloniki/layout.ts';
import { assault } from './missions.boss.ts';
import type { Mission } from './missions.ts';

const tower = THESSALONIKI_SITES.find(s => s.id === 'depot')!, SEA = [-352, 264] as const, QUAY = [-424, 336] as const, YEDI = [1262, -1160] as const, WALLS = [1002, -654] as const, ROTUNDA = [390, 46] as const, UNI = [666, 508] as const;
/** Where the couple stand at the White Tower, and Stratos's corner of Aristotelous Square. */
export const WHITE_TOWER = [tower.x, tower.z] as const, SQUARE = [-628, 140] as const;

/** The story in Thessaloniki. */
export const THESSALONIKI_MISSIONS: Mission[] = [
  { id: 't1', title: 'No Permission to Land', brief: 'The sea is going the wrong way.', reward: 500, steps: [
    { do: 'time', hour: 9.2 }, { do: 'music', song: 'dread' }, { do: 'scene', id: 'gulf' }, { do: 'checkpoint', at: WHITE_TOWER, yaw: -2.3 }, { do: 'say', lines: ['t1_lead'] },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'say', lines: ['t1_str'] },
    { do: 'goto', at: SQUARE, r: 70, text: 'Drive to Aristotelous Square', ambush: { drone: 3 } }, { do: 'checkpoint' },
    { do: 'deliver', at: SQUARE, tip: 150, text: 'Bring the supplies to Stratos', to: { model: 'ped_worker_m', role: 'stratos', line: 't1_meds', hello: 't1_hello' } }, { do: 'wait', s: 1 }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, SQUARE[0] + 8, SQUARE[1] + 4], [Supply.Medkit, SQUARE[0] - 7, SQUARE[1] + 6]] },
    { do: 'waves', at: SQUARE, list: [{ mite: 6, grunt: 1 }, { grunt: 3, lancer: 1 }, { grunt: 3, brute: 1 }], text: 'Defend Aristotelous Square', squad: { n: 3, who: 'locals' } }, { do: 'say', lines: ['t1_end'] }, { do: 'wait', s: 2 } ] },
  { id: 't2', title: 'Thirst', brief: 'Three spires drink the gulf. Any order.', start: { at: SQUARE, text: 'Meet Stratos at Aristotelous Square' }, reward: 900, steps: [
    { do: 'time', hour: 15.5 }, { do: 'music', song: 'battle' }, { do: 'checkpoint' }, { do: 'say', lines: ['t2_str'] },
    { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, stalker: 1, lancer: 1 }, text: 'Destroy the spires', squad: { n: 4, who: 'locals' }, lines: ['t2_one', 't2_two', 't2_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'wait', s: 2 } ] },
  { id: 't3', title: 'Yedi Kule', brief: 'Sixty passengers. One van.', start: { at: SQUARE, text: 'Meet Stratos at Aristotelous Square' }, reward: 1100, steps: [
    { do: 'time', hour: 20.6 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['t3_str', 't3_part'] },
    { do: 'goto', at: YEDI, r: 16, onFoot: true, text: 'Reach the old prison in Ano Poli', hint: 'Stalkers are almost invisible. Watch for the shimmer, and shoot it.' }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'waves', at: YEDI, list: [{ stalker: 3 }, { stalker: 2, grunt: 3 }], text: 'Clear the yard of the prison' }, { do: 'checkpoint' }, { do: 'say', lines: ['t3_walls'] },
    { do: 'goto', at: WALLS, r: 24, text: 'Get to the Trigonion Tower' }, { do: 'checkpoint' }, { do: 'pickup', items: [[Supply.Ammo, WALLS[0] + 5, WALLS[1] + 4], [Supply.Medkit, WALLS[0] - 5, WALLS[1] + 3], [Supply.Armor, WALLS[0], WALLS[1] - 6]] },
    { do: 'defend', at: WALLS, r: 46, seconds: 85, wave: { grunt: 3, mite: 3, lancer: 1 }, every: 19, text: 'Hold the walls while they escape', squad: { n: 4, who: 'locals' } }, { do: 'music', song: 'farewell' }, { do: 'say', lines: ['t3_end'] }, { do: 'wait', s: 2 } ] },
  { id: 't4', title: 'Under the Dome', brief: 'Seventeen centuries, one new tenant.', start: { at: ROTUNDA, text: 'Go to the Rotunda' }, reward: 1300, steps: [
    { do: 'time', hour: 18.8 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['t4_prof'] },
    { do: 'waves', at: ROTUNDA, list: [{ stalker: 2, mite: 4 }, { warden: 1, lancer: 1, grunt: 2 }], text: 'Clear the Rotunda', hint: 'A Warden protects the others. Shoot it first: it floats above the dome.' }, { do: 'checkpoint' },
    { do: 'take', at: [366, 82], flag: 'relay', prompt: '[E] Take the transmitter', text: 'Take the alien transmitter' }, { do: 'say', lines: ['t4_take', 't4_dec'] }, { do: 'checkpoint' },
    { do: 'goto', at: UNI, r: 20, text: 'Take the transmitter to the university', ambush: { drone: 3 } }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, UNI[0] + 6, UNI[1] + 5], [Supply.Medkit, UNI[0] - 6, UNI[1] + 4], [Supply.Grenade, UNI[0] + 2, UNI[1] - 7], [Supply.Ammo, UNI[0] - 8, UNI[1] - 4]] },
    { do: 'defend', at: UNI, r: 48, seconds: 90, wave: { grunt: 3, stalker: 1, mite: 2 }, every: 19, text: 'Protect the professor\'s signal', squad: { n: 4, who: 'locals' } }, { do: 'say', lines: ['t4_end'] }, { do: 'wait', s: 2 } ] },
  { id: 't5', title: 'High Water', brief: 'One parcel. Handle with extreme care.', start: { at: SQUARE, text: 'Meet Stratos at Aristotelous Square' }, reward: 1600, steps: [
    { do: 'time', hour: 6.8 }, { do: 'checkpoint' }, { do: 'say', lines: ['t5_str'] }, { do: 'goto', at: SEA, r: 24, text: 'Take the charge to Nikis Avenue' }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, SEA[0] + 6, SEA[1] + 2], [Supply.Medkit, SEA[0] - 6, SEA[1] - 2], [Supply.Armor, SEA[0] + 2, SEA[1] - 6], [Supply.Ammo, SEA[0] - 9, SEA[1] - 6]] },
    { do: 'waves', at: SEA, list: [{ mite: 6, lancer: 1 }, { grunt: 4, warden: 1 }], text: 'Clear the waterfront', squad: { n: 5, who: 'locals' } }, { do: 'checkpoint' }, { do: 'music', song: 'titan' }, { do: 'say', lines: ['t5_big'] },
    { do: 'waves', at: SEA, list: [{ colossus: 1, mite: 3 }], text: 'Bring down the Colossus', squad: { n: 5, who: 'locals' } }, { do: 'checkpoint' },
    { do: 'deliver', at: QUAY, tip: 0, item: 'beacon', text: 'Put the charge on the quay' }, { do: 'say', lines: ['t5_run'] }, { do: 'music', song: 'battle' }, { do: 'escape', from: QUAY, r: 125, seconds: 34, text: 'RUN' },
    { do: 'scene', id: 'severed' }, { do: 'say', lines: ['t5_win'] }, { do: 'music', song: 'dread' }, { do: 'wait', s: 2 } ] },
  { id: 't6', title: 'Return Flight', brief: 'Shield. Backups. Core.', start: { at: WHITE_TOWER, text: 'Get to the White Tower' }, reward: 7000, steps: assault(WHITE_TOWER, ['t6_sgt', 't6_lead'], 'horns', 'radio_rebetiko') },
];
