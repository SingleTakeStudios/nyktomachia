import { CRANE, DUBAI_SITES } from '../world/dubai/layout.ts';
import { assault } from './missions.boss.ts';
import type { Mission } from './missions.ts';

const depot = DUBAI_SITES.find(s => s.id === 'depot')!, WORKS = DUBAI_SITES.find(s => s.id === 'landing')!, HOOK = [CRANE.x + 12, CRANE.z + 14] as const, FOOT = [-566, 2023] as const, PLUG = [WORKS.x, WORKS.z] as const, STATION = [-440, 846] as const;
/** Where the couple get out of the storm, the foot of Noor's crane, and the place under the ship. */
export const CARPARK = [depot.x, depot.z] as const, CRANE_FOOT = HOOK, WORKS_AT = PLUG;

/** The story in Dubai. The ship ground the desert to dust and keeps it in the air: the street is gone, and people live upstairs. */
export const DUBAI_MISSIONS: Mission[] = [
  { id: 'd1', title: 'Forty Floors Up', brief: 'Find a lamp in a sandstorm. It hangs a hundred metres above you.', reward: 1200, steps: [
    { do: 'time', hour: 10.2 }, { do: 'music', song: 'dread' }, { do: 'scene', id: 'upstairs' }, { do: 'checkpoint', at: CARPARK, yaw: 0.5 }, { do: 'say', lines: ['d1_part'] }, { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'say', lines: ['d1_noor'] },
    { do: 'goto', at: HOOK, r: 22, text: 'Drive to the foot of Noor\'s crane', ambush: { grunt: 3, mite: 4 }, hint: 'In a sandstorm nobody sees further than 30 metres. That goes for them, too.' }, { do: 'checkpoint' },
    { do: 'deliver', at: HOOK, tip: 220, text: 'Bring the supplies to the hook of the crane', to: { model: 'ped_worker_m', role: 'civ_m', line: 'd1_hook', hello: 'd1_hello' } }, { do: 'wait', s: 1 }, { do: 'music', song: 'battle' }, { do: 'say', lines: ['d1_look'] },
    { do: 'waves', at: HOOK, list: [{ grunt: 5, mite: 4 }, { stalker: 3, grunt: 3 }], text: 'Defend the foot of the crane', squad: { n: 3, who: 'locals' } }, { do: 'say', lines: ['d1_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'd2', title: 'Sand in the Gears', brief: 'Three spires make the wind. Turn it off.', start: { at: HOOK, text: 'Meet Noor\'s crew at the crane' }, reward: 1700, steps: [
    { do: 'time', hour: 13.4 }, { do: 'music', song: 'battle' }, { do: 'checkpoint' }, { do: 'say', lines: ['d2_noor'] }, { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, stalker: 2, lancer: 1 }, text: 'Destroy the spires', squad: { n: 4, who: 'locals' }, lines: ['d2_one', 'd2_two', 'd2_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'say', lines: ['d2_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'd3', title: 'The Outside of the Needle', brief: 'Three hundred metres on a window cleaners\' platform.', start: { at: HOOK, text: 'Meet Noor\'s crew at the crane' }, reward: 2100, steps: [
    { do: 'time', hour: 17.6 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['d3_noor', 'd3_lead'] }, { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'goto', at: FOOT, r: 16, onFoot: true, text: 'Get to the foot of the Needle' }, { do: 'checkpoint' }, { do: 'give', grenades: 4 }, { do: 'music', song: 'combat' }, { do: 'say', lines: ['d3_up'] },
    { do: 'climb', stops: [[62, { drone: 3 }], [128, { stalker: 2, mite: 2 }], [204, { drone: 3, grunt: 2 }], [300, { warden: 1, drone: 2, brute: 1 }]], text: 'Ride up the outside of the Needle', lines: ['d3_wind'] }, { do: 'scene', id: 'beacon' }, { do: 'say', lines: ['d3_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'd4', title: 'Last Train to the Trade Centre', brief: 'It does not stop at any station. It does not stop at all.', start: { at: STATION, text: 'Meet Noor\'s crew under the metro bridge' }, reward: 2100, steps: [
    { do: 'time', hour: 9.1 }, { do: 'music', song: 'stealth' }, { do: 'say', lines: ['d4_noor', 'd4_part'] }, { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'checkpoint' }, { do: 'music', song: 'combat' },
    { do: 'train', every: 24, wave: { drone: 3 }, text: 'Shoot the clamps off the train before the rails end', lines: ['d4_go'], hint: 'Let your partner drive, and shoot from the window. The clamps glow on the roofs.' }, { do: 'say', lines: ['d4_brake', 'd4_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'd5', title: 'Eye of the Storm', brief: 'In the middle it is quiet. That is where the drain is.', start: { at: HOOK, text: 'Meet Noor\'s crew at the crane' }, reward: 2600, steps: [
    { do: 'time', hour: 15.2 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['d5_noor', 'd5_lead'] }, { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'goto', at: PLUG, r: 34, text: 'Drive into the eye of the storm', ambush: { brute: 1, grunt: 3 } }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'waves', at: PLUG, list: [{ grunt: 4, lancer: 1 }], text: 'Clear the ground under the ship', squad: { n: 4, who: 'locals' } }, { do: 'deliver', at: PLUG, tip: 0, item: 'beacon', text: 'Put the pump under the beam' }, { do: 'say', lines: ['d5_pump'] }, { do: 'checkpoint' },
    { do: 'defend', at: PLUG, r: 42, seconds: 80, wave: { grunt: 3, stalker: 1, mite: 2 }, every: 16, text: 'Protect the pump until the beam chokes', squad: { n: 4, who: 'locals' } }, { do: 'scene', id: 'severed' }, { do: 'say', lines: ['d5_end'] }, { do: 'music', song: 'dread' }, { do: 'wait', s: 2 } ] },
  { id: 'd6', title: 'Down to Earth', brief: 'Shield. Backups. Core. And then the lift, all the way down.', start: { at: PLUG, text: 'Meet Noor\'s crew under the ship' }, reward: 16500, steps: assault(PLUG, ['d6_sgt', 'd6_noor', 'd6_lead'], 'dust', 'radio_rebetiko') },
];
