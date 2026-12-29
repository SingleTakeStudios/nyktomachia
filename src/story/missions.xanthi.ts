import { Supply } from '../core/enums.ts';
import { XANTHI_SITES } from '../world/xanthi/layout.ts';
import { assault } from './missions.boss.ts';
import type { Mission } from './missions.ts';

const depot = XANTHI_SITES.find(s => s.id === 'depot')!, ANTIKA = [16, -548] as const, MANSION = [76, -704] as const, BELL = [71, -801] as const, WORKSHOP = [325, 558] as const, PARK = [-15, -161] as const, BANK = [239, -841] as const, BED = [267, -986] as const, BEAM = [268, -1073] as const, CHARGE = [270, -1011] as const;
/** Where the couple get off at the railway station, and the square under the clock tower where Iordanis waits. */
export const BAND = [depot.x, depot.z] as const, CLOCK = [54, -263] as const;

/** The story in Xanthi. The ship over the river steals sound, and its hunters do nothing but listen. */
export const XANTHI_MISSIONS: Mission[] = [
  { id: 'x1', title: 'Quiet, Please', brief: 'They hunt by ear. Drive like you are late for church.', reward: 700, steps: [
    { do: 'time', hour: 8.2 }, { do: 'music', song: 'dread' }, { do: 'scene', id: 'hush' }, { do: 'checkpoint', at: BAND, yaw: 0 }, { do: 'say', lines: ['x1_lead'] },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'say', lines: ['x1_ior'] },
    { do: 'goto', at: [107, -265], r: 24, text: 'Drive quietly to the clock tower', hush: { stalker: 1, drone: 2 }, hint: 'They listen. Stay under 60 km/h, without nitro, crashes or shots, and the noise bar stays low.' }, { do: 'checkpoint' },
    { do: 'deliver', at: CLOCK, tip: 180, text: 'Bring the supplies to Iordanis', to: { model: 'ped_tweed_m', role: 'iordanis', line: 'x1_meds', hello: 'x1_hello' } }, { do: 'wait', s: 1 }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, CLOCK[0] + 7, CLOCK[1] + 3], [Supply.Medkit, CLOCK[0] - 3, CLOCK[1] + 7]] },
    { do: 'waves', at: CLOCK, list: [{ mite: 6, stalker: 1 }, { grunt: 4, stalker: 1 }, { stalker: 2, brute: 1 }], text: 'Defend the clock tower', squad: { n: 3, who: 'locals' } }, { do: 'say', lines: ['x1_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'x2', title: 'Feedback', brief: 'Three spires, three microphones. Any order.', start: { at: CLOCK, text: 'Meet Iordanis under the clock tower' }, reward: 1100, steps: [
    { do: 'time', hour: 12.4 }, { do: 'music', song: 'battle' }, { do: 'checkpoint' }, { do: 'say', lines: ['x2_ior'] },
    { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, stalker: 2, lancer: 1 }, text: 'Destroy the spires', squad: { n: 4, who: 'locals' }, lines: ['x2_one', 'x2_two', 'x2_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'wait', s: 2 } ] },
  { id: 'x3', title: 'The Clapper', brief: 'On foot. On tiptoe. No jokes.', start: { at: CLOCK, text: 'Meet Iordanis under the clock tower' }, reward: 1300, steps: [
    { do: 'time', hour: 20.6 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['x3_ior', 'x3_part'] },
    { do: 'goto', at: ANTIKA, r: 12, onFoot: true, text: 'Walk up through the old town, quietly', hush: { stalker: 2, mite: 2 }, hint: 'Walk, do not run. If the noise bar fills, they come.' }, { do: 'checkpoint' },
    { do: 'goto', at: MANSION, r: 6, onFoot: true, text: 'Sneak to the merchants\' mansion', hush: { stalker: 3 } }, { do: 'checkpoint' },
    { do: 'take', at: MANSION, flag: 'clapper', prompt: '[E] Take the clapper', text: 'Take the clapper of the cathedral bell' }, { do: 'say', lines: ['x3_take'] }, { do: 'music', song: 'battle' }, { do: 'checkpoint' },
    { do: 'pickup', items: [[Supply.Ammo, BELL[0] + 5, BELL[1] + 5], [Supply.Medkit, BELL[0] - 5, BELL[1] + 4], [Supply.Grenade, BELL[0] + 1, BELL[1] + 8], [Supply.Ammo, BELL[0] - 4, BELL[1] - 4]] },
    { do: 'deliver', at: BELL, tip: 0, item: 'beacon', text: 'Run! Take it to the cathedral' }, { do: 'say', lines: ['x3_bell'] }, { do: 'checkpoint' },
    { do: 'defend', at: BELL, r: 42, seconds: 80, wave: { grunt: 2, stalker: 1, mite: 2 }, every: 19, text: 'Hold the square until the bell hangs again', squad: { n: 4, who: 'locals' } }, { do: 'say', lines: ['x3_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'x4', title: 'Carnival Parade', brief: 'Now be loud. Very loud.', start: { at: WORKSHOP, text: 'Meet Iordanis in the tobacco quarter' }, reward: 1500, steps: [
    { do: 'time', hour: 17.8 }, { do: 'music', song: 'stealth' }, { do: 'spawn', vehicle: 'van', at: [329, 568], yaw: -0.74, tag: 'band' }, { do: 'checkpoint' }, { do: 'say', lines: ['x4_ior', 'x4_part', 'x4_rule'] },
    { do: 'enter', tag: 'band', text: 'Get in the band\'s van' }, { do: 'music', song: 'carnival' }, { do: 'say', lines: ['x4_go'] },
    { do: 'goto', at: [372, 1188], r: 32, text: 'Parade round the station district', din: true, ambush: { drone: 3 }, hint: 'Keep moving. The band only plays while the wheels turn, and the music bar must not run out.' },
    { do: 'say', lines: ['x4_half'] },
    { do: 'goto', at: [14, 70], r: 32, text: 'Parade past Eleftherias Square', din: true, ambush: { drone: 3 } },
    { do: 'goto', at: [-42, -217], r: 34, text: 'Bring the band to Heroes\' Park', din: true }, { do: 'checkpoint' }, { do: 'say', lines: ['x4_stage'] },
    { do: 'pickup', items: [[Supply.Ammo, PARK[0] + 6, PARK[1] + 5], [Supply.Medkit, PARK[0] - 6, PARK[1] + 4], [Supply.Armor, PARK[0] + 2, PARK[1] + 8], [Supply.Grenade, PARK[0] - 4, PARK[1] - 5]] },
    { do: 'defend', at: PARK, r: 46, seconds: 90, wave: { grunt: 3, drone: 1, mite: 2 }, every: 19, text: 'Protect the band until the last encore', squad: { n: 5, who: 'locals' } }, { do: 'music', song: 'farewell' }, { do: 'say', lines: ['x4_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'x5', title: 'The Loudest Parcel', brief: 'One box. A whole town inside it. Do not drop it.', start: { at: CLOCK, text: 'Meet Iordanis under the clock tower' }, reward: 1900, steps: [
    { do: 'time', hour: 6.9 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['x5_ior', 'x5_lead'] }, { do: 'goto', at: BANK, r: 24, onFoot: true, text: 'Carry the box quietly to the river', hush: { stalker: 2, drone: 1 } }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, BED[0] + 7, BED[1] + 4], [Supply.Medkit, BED[0] - 7, BED[1] + 3], [Supply.Armor, BED[0] + 2, BED[1] + 9], [Supply.Ammo, BED[0] - 9, BED[1] - 4]] },
    { do: 'waves', at: BED, list: [{ mite: 6, lancer: 1 }, { grunt: 3, stalker: 2, warden: 1 }], text: 'Clear the riverbank', squad: { n: 5, who: 'locals' } }, { do: 'checkpoint' }, { do: 'music', song: 'titan' }, { do: 'say', lines: ['x5_big'] }, { do: 'pickup', items: [[Supply.Medkit, BED[0] + 12, BED[1] + 9], [Supply.Medkit, BED[0] - 13, BED[1] + 7], [Supply.Armor, BED[0] - 4, BED[1] + 15], [Supply.Ammo, BED[0] + 5, BED[1] + 14]] },
    { do: 'waves', at: BEAM, list: [{ colossus: 1 }], text: 'Bring down the Colossus', squad: { n: 6, who: 'locals' } }, { do: 'checkpoint' },
    { do: 'deliver', at: CHARGE, tip: 0, item: 'beacon', text: 'Leave the box beside the beam' }, { do: 'say', lines: ['x5_run'] }, { do: 'music', song: 'battle' }, { do: 'escape', from: CHARGE, r: 125, seconds: 34, text: 'RUN' },
    { do: 'scene', id: 'severed' }, { do: 'say', lines: ['x5_win'] }, { do: 'music', song: 'dread' }, { do: 'wait', s: 2 } ] },
  { id: 'x6', title: 'Encore', brief: 'Shield. Backups. Core. Fireworks.', start: { at: CLOCK, text: 'Meet Iordanis under the clock tower' }, reward: 8500, steps: assault(CLOCK, ['x6_sgt', 'x6_ior', 'x6_lead'], 'encore', 'carnival') },
];
