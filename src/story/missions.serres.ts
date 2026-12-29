import { Supply } from '../core/enums.ts';
import { LAP, SERRES_SITES } from '../world/serres/layout.ts';
import { assault } from './missions.boss.ts';
import type { Mission, Step } from './missions.ts';

const depot = SERRES_SITES.find(s => s.id === 'depot')!, PADDOCK = [-2050, 1450] as const, GRID = [-2025, 1482] as const, PITS = [-1922, 1596] as const, DOMES = [866, -336] as const, BOILER = [-296, 1490] as const, HILL = [1015, -1012] as const, CHARGE = [1030, -1000] as const;
/** Where the couple stand at the old station, and Fotini's oven on Eleftherias Square. */
export const STATION = [depot.x, depot.z] as const, OVEN = [896, -349] as const;
/** One lap, as stretches of track that each have to be driven in time. */
const lap: Step[] = [36, 72, 108, 144, 3].map((i, k) => ({ do: 'goto', at: LAP[i]!, r: 17, timer: [36, 32, 34, 32, 38][k]!, text: ['Lead the drones round the track', 'Through the hairpins', 'Keep the engine hot', 'Down the back of the track', 'Back to the finishing line'][k]!, ...(k === 0 ? { ambush: { drone: 4 }, hint: 'Hold [Shift] for nitro on the straights. Every stretch has its own time.' } : k === 2 ? { ambush: { drone: 3 } } : {}) }) as const);

/** The story in Serres. The ship over the citadel steals heat, and its hunters see nothing else. */
export const SERRES_MISSIONS: Mission[] = [
  { id: 's1', title: 'The Last Warm Oven', brief: 'They hunt by heat. Keep moving.', reward: 600, steps: [
    { do: 'time', hour: 8.6 }, { do: 'music', song: 'dread' }, { do: 'scene', id: 'frost' }, { do: 'checkpoint', at: STATION, yaw: 0 }, { do: 'say', lines: ['s1_lead'] },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'say', lines: ['s1_fot'] },
    { do: 'goto', at: OVEN, r: 70, text: 'Drive to Eleftherias Square', ambush: { drone: 3 } }, { do: 'checkpoint' },
    { do: 'deliver', at: OVEN, tip: 160, text: 'Bring the supplies to Fotini', to: { model: 'ped_tee_f', role: 'fotini', line: 's1_meds', hello: 's1_hello' } }, { do: 'wait', s: 1 }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, OVEN[0] + 8, OVEN[1] + 4], [Supply.Medkit, OVEN[0] - 7, OVEN[1] + 6]] },
    { do: 'waves', at: OVEN, list: [{ mite: 7, grunt: 1 }, { grunt: 3, stalker: 1 }, { grunt: 3, brute: 1 }], text: 'Defend the oven', squad: { n: 3, who: 'locals' } }, { do: 'say', lines: ['s1_end'] }, { do: 'wait', s: 2 } ] },
  { id: 's2', title: 'Frostbite', brief: 'Three spires drink the heat of the earth. Any order.', start: { at: OVEN, text: 'Meet Fotini at Eleftherias Square' }, reward: 1000, steps: [
    { do: 'time', hour: 13.2 }, { do: 'music', song: 'battle' }, { do: 'checkpoint' }, { do: 'say', lines: ['s2_fot'] },
    { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, stalker: 1, lancer: 1 }, text: 'Destroy the spires', squad: { n: 4, who: 'locals' }, lines: ['s2_one', 's2_two', 's2_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'wait', s: 2 } ] },
  { id: 's3', title: 'Hot Lap', brief: 'One lap. Every drone in town behind you.', start: { at: PADDOCK, text: 'Meet Fotini at the race track' }, reward: 1200, steps: [
    { do: 'time', hour: 16.2 }, { do: 'music', song: 'stealth' }, { do: 'spawn', vehicle: 'sport', at: GRID, yaw: 1.07, tag: 'racer' }, { do: 'checkpoint', at: PADDOCK, yaw: 0.6 }, { do: 'say', lines: ['s3_fot', 's3_part', 's3_rule'] },
    { do: 'enter', tag: 'racer', text: 'Get in Fotini\'s racing car' }, { do: 'music', song: 'combat' }, ...lap.slice(0, 2), { do: 'say', lines: ['s3_half'] }, ...lap.slice(2),
    { do: 'checkpoint' }, { do: 'music', song: 'battle' }, { do: 'say', lines: ['s3_pit'] }, { do: 'pickup', items: [[Supply.Ammo, PITS[0] + 6, PITS[1] + 5], [Supply.Medkit, PITS[0] - 7, PITS[1] + 4], [Supply.Armor, PITS[0] + 2, PITS[1] + 9], [Supply.Grenade, PITS[0] - 5, PITS[1] - 6]] },
    { do: 'defend', at: PITS, r: 46, seconds: 80, wave: { grunt: 3, drone: 1, mite: 2 }, every: 19, text: 'Hold the pits until the last bus is out', squad: { n: 4, who: 'locals' } }, { do: 'music', song: 'farewell' }, { do: 'say', lines: ['s3_end'] }, { do: 'wait', s: 2 } ] },
  { id: 's4', title: 'Six Domes', brief: 'A whole summer, kept in a cellar.', start: { at: DOMES, text: 'Go to the Bezesteni' }, reward: 1400, steps: [
    { do: 'time', hour: 18.4 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['s4_prof'] },
    { do: 'waves', at: DOMES, list: [{ stalker: 2, mite: 4 }, { warden: 1, lancer: 1, grunt: 2 }], text: 'Clear the Bezesteni', hint: 'A Warden protects the others. Shoot it first: it floats above the domes.' }, { do: 'checkpoint' },
    { do: 'take', at: [850, -326], flag: 'cell', prompt: '[E] Take the heat cell', text: 'Take the heat cell from the Bezesteni' }, { do: 'say', lines: ['s4_take', 's4_fot'] }, { do: 'checkpoint' },
    { do: 'goto', at: BOILER, r: 55, timer: 190, text: 'Drive the heat cell to the old station before it cools', ambush: { drone: 3 } }, { do: 'checkpoint' },
    { do: 'deliver', at: BOILER, tip: 0, item: 'beacon', text: 'Put the heat cell in the boiler' }, { do: 'music', song: 'battle' }, { do: 'checkpoint' }, { do: 'pickup', items: [[Supply.Ammo, BOILER[0] + 6, BOILER[1] + 5], [Supply.Medkit, BOILER[0] - 6, BOILER[1] + 4], [Supply.Grenade, BOILER[0] + 2, BOILER[1] - 7], [Supply.Ammo, BOILER[0] - 8, BOILER[1] - 4]] },
    { do: 'defend', at: BOILER, r: 48, seconds: 85, wave: { grunt: 3, stalker: 1, mite: 2 }, every: 19, text: 'Protect the boiler until it is hot', squad: { n: 4, who: 'locals' } }, { do: 'say', lines: ['s4_end'] }, { do: 'wait', s: 2 } ] },
  { id: 's5', title: 'Uphill', brief: 'One parcel. Contents hot.', start: { at: OVEN, text: 'Meet Fotini at Eleftherias Square' }, reward: 1800, steps: [
    { do: 'time', hour: 7.1 }, { do: 'checkpoint' }, { do: 'say', lines: ['s5_fot'] }, { do: 'goto', at: HILL, r: 26, onFoot: true, text: 'Take the second cell up to Orestes\' Tower', ambush: { drone: 3 } }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, HILL[0] + 6, HILL[1] + 2], [Supply.Medkit, HILL[0] - 6, HILL[1] - 2], [Supply.Armor, HILL[0] + 2, HILL[1] - 6], [Supply.Ammo, HILL[0] - 9, HILL[1] - 6]] },
    { do: 'waves', at: HILL, list: [{ mite: 6, lancer: 1 }, { grunt: 4, warden: 1 }], text: 'Clear the citadel', squad: { n: 5, who: 'locals' } }, { do: 'checkpoint' }, { do: 'music', song: 'titan' }, { do: 'say', lines: ['s5_big'] },
    { do: 'waves', at: HILL, list: [{ colossus: 1, mite: 3 }], text: 'Bring down the Colossus', squad: { n: 5, who: 'locals' } }, { do: 'checkpoint' },
    { do: 'deliver', at: CHARGE, tip: 0, item: 'beacon', text: 'Leave the cell beside the beam' }, { do: 'say', lines: ['s5_run'] }, { do: 'music', song: 'battle' }, { do: 'escape', from: CHARGE, r: 125, seconds: 34, text: 'RUN' },
    { do: 'scene', id: 'severed' }, { do: 'say', lines: ['s5_win'] }, { do: 'music', song: 'dread' }, { do: 'wait', s: 2 } ] },
  { id: 's6', title: 'Thaw', brief: 'Shield. Backups. Core. Breakfast.', start: { at: OVEN, text: 'Meet Fotini at Eleftherias Square' }, reward: 8000, steps: assault(OVEN, ['s6_sgt', 's6_lead'], 'thaw', 'radio_rebetiko') },
];
