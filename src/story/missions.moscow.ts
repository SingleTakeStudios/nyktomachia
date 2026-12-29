import { Supply } from '../core/enums.ts';
import { MOSCOW_SITES, TRAM } from '../world/moscow/layout.ts';
import { assault } from './missions.boss.ts';
import type { Mission } from './missions.ts';

const depot = MOSCOW_SITES.find(s => s.id === 'depot')!, SQUARE = [20, -420] as const, PONDS = [TRAM.x + 28, TRAM.z + 60] as const, BEAM = [-227, 545] as const, CHARGE = [-227, 520] as const;
/** Where the couple get off in the park by the river, the door of Vera's metro station, and the foot of the great clock. */
export const PARK = [depot.x, depot.z] as const, STATION = [-236, -844] as const, CLOCK_M = [128, -330] as const;

/** The story in Moscow. The ship over the river island drinks time: in some streets a second lasts a day, and only the clocks that Vera winds by hand know how much is gone. */
export const MOSCOW_MISSIONS: Mission[] = [
  { id: 'k1', title: 'Next Tuesday', brief: 'You are expected. You were expected yesterday, too.', reward: 900, steps: [
    { do: 'time', hour: 15.2 }, { do: 'music', song: 'dread' }, { do: 'scene', id: 'frozen' }, { do: 'checkpoint', at: PARK, yaw: 0 }, { do: 'say', lines: ['k1_lead'] }, { do: 'still', id: 'still_square', at: SQUARE, r: 26, wave: { grunt: 4, stalker: 1 } },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'say', lines: ['k1_ver'] }, { do: 'goto', at: CLOCK_M, r: 34, text: 'Drive up to the square with the great clock' }, { do: 'checkpoint' }, { do: 'music', song: 'stealth' },
    { do: 'pickup', items: [[Supply.Ammo, CLOCK_M[0] - 8, CLOCK_M[1] - 12], [Supply.Medkit, CLOCK_M[0] - 12, CLOCK_M[1] - 8]] }, { do: 'give', grenades: 4 }, { do: 'say', lines: ['k1_still'] },
    { do: 'unwind', ids: ['still_square'], text: 'Break the spindle inside the still zone', hint: 'Time stands still in there, but not for you. Every hit waits, and lands when the spindle breaks.' }, { do: 'say', lines: ['k1_free'] }, { do: 'checkpoint' },
    { do: 'deliver', at: STATION, tip: 200, text: 'Bring the supplies to Vera at the metro', to: { model: 'ped_hoodie_f', role: 'vera', line: 'k1_meds', hello: 'k1_hello' } }, { do: 'wait', s: 1 }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'waves', at: STATION, list: [{ mite: 7 }, { grunt: 4, stalker: 2 }], text: 'Defend the metro station', squad: { n: 3, who: 'locals' } }, { do: 'say', lines: ['k1_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'k2', title: 'Three Spindles', brief: 'Three spires, and round each of them it is still last month.', start: { at: STATION, text: 'Meet Vera at the metro station' }, reward: 1350, steps: [
    { do: 'time', hour: 12.4 }, { do: 'music', song: 'battle' }, { do: 'checkpoint' }, { do: 'say', lines: ['k2_ver'] }, { do: 'give', grenades: 4 },
    { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 4, stalker: 1, lancer: 2 }, text: 'Destroy the spires', squad: { n: 4, who: 'locals' }, lines: ['k2_one', 'k2_two', 'k2_three'], hint: 'Rockets and grenades hang in the air there. Shoot the spire with the rifle, and they all go off when it breaks.' }, { do: 'wait', s: 2 } ] },
  { id: 'k3', title: 'Wind It Up', brief: 'One spring, one key, one very large clock.', start: { at: STATION, text: 'Meet Vera at the metro station' }, reward: 1550, steps: [
    { do: 'time', hour: 21.3 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['k3_ver', 'k3_lead'] },
    { do: 'take', at: [STATION[0] + 5, STATION[1] + 3], flag: 'spring', prompt: '[E] Take the spring', text: 'Take the spring of the great clock' }, { do: 'enter', tag: 'van', text: 'Get in the van' },
    { do: 'goto', at: CLOCK_M, r: 30, text: 'Take the spring to the great clock', ambush: { mite: 5 } }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, CLOCK_M[0] - 9, CLOCK_M[1] - 6], [Supply.Medkit, CLOCK_M[0] - 12, CLOCK_M[1] + 2], [Supply.Armor, CLOCK_M[0] - 4, CLOCK_M[1] - 13], [Supply.Grenade, CLOCK_M[0] + 4, CLOCK_M[1] - 10]] },
    { do: 'deliver', at: CLOCK_M, tip: 0, item: 'beacon', text: 'Carry the spring to the clock tower' }, { do: 'say', lines: ['k3_wind'] }, { do: 'checkpoint' },
    { do: 'defend', at: CLOCK_M, r: 42, seconds: 85, wave: { grunt: 2, stalker: 1, mite: 2 }, every: 18, text: 'Hold the square until the clock strikes twelve', squad: { n: 5, who: 'locals' } }, { do: 'time', hour: 0 }, { do: 'say', lines: ['k3_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'k4', title: 'The Last Tram', brief: 'It has been one second away from a crash for a month.', start: { at: CLOCK_M, text: 'Meet Vera in front of the great clock' }, reward: 1800, steps: [
    { do: 'time', hour: 17.1 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['k4_ver', 'k4_part'] }, { do: 'still', id: 'still_tram', at: [TRAM.x + 14, TRAM.z - 12], r: 34, wave: { grunt: 4, brute: 1, stalker: 1 } },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'goto', at: PONDS, r: 30, text: 'Drive to the tram at Clean Ponds', ambush: { drone: 3 } }, { do: 'checkpoint' }, { do: 'music', song: 'battle' }, { do: 'give', grenades: 4 }, { do: 'say', lines: ['k4_see'] },
    { do: 'pickup', items: [[Supply.Ammo, PONDS[0] + 5, PONDS[1] + 3], [Supply.Medkit, PONDS[0] - 5, PONDS[1] + 5], [Supply.Armor, PONDS[0], PONDS[1] + 9]] },
    { do: 'unwind', ids: ['still_tram'], text: 'Break the spindle and free the tram', hint: 'Time stands still in there, but not for you. Every hit waits, and lands when the spindle breaks.' }, { do: 'say', lines: ['k4_go'] }, { do: 'checkpoint' },
    { do: 'waves', at: PONDS, list: [{ mite: 8 }, { grunt: 4, lancer: 2 }, { stalker: 2, warden: 1 }], text: 'Protect the passengers', squad: { n: 4, who: 'locals' } }, { do: 'music', song: 'farewell' }, { do: 'say', lines: ['k4_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'k5', title: 'Borrowed Time', brief: 'Give them back every second they took. All of them at once.', start: { at: CLOCK_M, text: 'Meet Vera in front of the great clock' }, reward: 2300, steps: [
    { do: 'time', hour: 8.1 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['k5_ver', 'k5_lead'] }, { do: 'enter', tag: 'van', text: 'Get in the van' },
    { do: 'goto', at: [BEAM[0], BEAM[1]], r: 90, text: 'Cross the ice to the river island', ambush: { drone: 4 } }, { do: 'checkpoint' }, { do: 'music', song: 'battle' }, { do: 'give', grenades: 5 },
    { do: 'pickup', items: [[Supply.Ammo, BEAM[0] + 7, BEAM[1] + 6], [Supply.Medkit, BEAM[0] - 7, BEAM[1] + 7], [Supply.Armor, BEAM[0] + 2, BEAM[1] + 12], [Supply.Ammo, BEAM[0] - 9, BEAM[1] - 3]] },
    { do: 'waves', at: BEAM, list: [{ mite: 7, lancer: 1 }, { grunt: 4, stalker: 2, warden: 1 }], text: 'Clear the island', squad: { n: 5, who: 'locals' } }, { do: 'checkpoint' }, { do: 'music', song: 'titan' }, { do: 'say', lines: ['k5_big'] },
    { do: 'pickup', items: [[Supply.Medkit, BEAM[0] + 14, BEAM[1] + 12], [Supply.Medkit, BEAM[0] - 12, BEAM[1] + 12], [Supply.Ammo, BEAM[0] + 9, BEAM[1] - 9]] }, { do: 'waves', at: BEAM, list: [{ colossus: 1 }], text: 'Bring down the Colossus', squad: { n: 6, who: 'locals' } }, { do: 'checkpoint' },
    { do: 'deliver', at: CHARGE, tip: 0, item: 'beacon', text: 'Leave the box beside the beam' }, { do: 'say', lines: ['k5_run'] }, { do: 'music', song: 'battle' }, { do: 'escape', from: CHARGE, r: 125, seconds: 34, text: 'RUN' },
    { do: 'scene', id: 'severed' }, { do: 'say', lines: ['k5_win'] }, { do: 'music', song: 'dread' }, { do: 'wait', s: 2 } ] },
  { id: 'k6', title: 'Tuesday', brief: 'Shield. Backups. Core. Be on time.', start: { at: CLOCK_M, text: 'Meet Vera in front of the great clock' }, reward: 10500, steps: assault(CLOCK_M, ['k6_sgt', 'k6_ver', 'k6_lead'], 'twelve', 'radio_lofi') },
];
