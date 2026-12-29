import { Supply } from '../core/enums.ts';
import { ATHENS_LAYOUT, ATHENS_SITES } from '../world/athens/layout.ts';
import { assault } from './missions.boss.ts';
import type { Mission } from './missions.ts';

const { door } = ATHENS_LAYOUT, at = (id: string) => ATHENS_SITES.find(s => s.id === id)!, base = at('depot'), museum = at('museum'), zeus = at('zeus'), garden = at('garden'), rock = at('landing');
/** Under Syntagma, where Irini's people live. */
export const HOME = [base.x, base.z] as const;
/** Where the orange van first stops, on the way up from Piraeus. */
export const ARRIVE = [-767, 1478] as const;
/** The foot of the ramp up to the Acropolis, and the middle of the plateau. */
export const RAMP = [-860, 470] as const;

/** The story in Athens. */
export const ATHENS_MISSIONS: Mission[] = [
  { id: 'a1', title: 'First Stop, Syntagma', brief: 'Two couriers, one van, four million people missing.', reward: 400, steps: [
    { do: 'time', hour: 8.2 }, { do: 'music', song: 'athens' }, { do: 'spawn', vehicle: 'van', at: [ARRIVE[0] + 3, ARRIVE[1] + 4], yaw: 0, tag: 'van' }, { do: 'scene', id: 'athens' }, { do: 'checkpoint' }, { do: 'say', lines: ['a1_lead'] },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'say', lines: ['a1_irini'] },
    { do: 'goto', at: HOME, r: 70, text: 'Drive the medicine to Syntagma', lines: ['a1_park'], ambush: { drone: 3 }, hint: 'The gold line on the radar follows the real streets of Athens.' }, { do: 'checkpoint' },
    { do: 'deliver', at: HOME, tip: 150, text: 'Bring the medicine to Irini', to: { model: 'ped_hoodie_f', role: 'irini', line: 'a1_meds', hello: 'gl_3' } }, { do: 'wait', s: 1 }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, base.x + 8, base.z + 5], [Supply.Medkit, base.x - 6, base.z + 7]] },
    { do: 'waves', at: HOME, list: [{ mite: 6 }, { mite: 6, grunt: 2 }, { grunt: 3, brute: 1 }], text: 'Defend the metro entrance', squad: { n: 3, who: 'locals' } },
    { do: 'music', song: 'athens' }, { do: 'say', lines: ['a1_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'a2', title: 'Lights Out', brief: 'Three spires drink the city dry. Any order.', start: { at: HOME, text: 'Meet Irini at Syntagma' }, reward: 700, steps: [
    { do: 'time', hour: 18.6 }, { do: 'checkpoint' }, { do: 'say', lines: ['a2_irini'] },
    { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, stalker: 1, lancer: 1 }, text: 'Destroy the spires', squad: { n: 4, who: 'locals' }, lines: ['a2_one', 'a2_two', 'a2_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' },
    { do: 'wait', s: 2 }, { do: 'scene', id: 'lights' } ] },
  { id: 'a3', title: 'The Letter', brief: 'From the pilot, to his mother.', start: { at: door('exarcheia', 1, 0), text: 'Find the street in Exarcheia written on the letter' }, reward: 800, steps: [
    { do: 'time', hour: 17.4 }, { do: 'music', song: 'farewell' }, { do: 'checkpoint' }, { do: 'say', lines: ['a3_lead', 'a3_part'] },
    { do: 'deliver', at: door('exarcheia', 0, 1), tip: 0, item: 'letter', text: 'Bring the letter to his mother', to: { model: 'ped_green_f', role: 'mother', line: 'a3_mama', hello: 'gl_4' } }, { do: 'wait', s: 2 }, { do: 'say', lines: ['a3_out'] }, { do: 'wait', s: 1 }, { do: 'checkpoint' },
    { do: 'goto', at: [museum.x, museum.z], r: 26, text: 'Get to the Archaeological Museum', ambush: { drone: 2 } }, { do: 'checkpoint' }, { do: 'say', lines: ['a3_muse'] }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, museum.x + 8, museum.z + 6], [Supply.Medkit, museum.x + 8, museum.z - 6], [Supply.Armor, museum.x + 12, museum.z], [Supply.Grenade, museum.x + 10, museum.z + 10]] },
    { do: 'defend', at: [museum.x, museum.z], r: 48, seconds: 80, wave: { grunt: 3, mite: 3, warden: 1 }, every: 19, text: 'Protect the museum', squad: { n: 4, who: 'locals' } },
    { do: 'music', song: 'farewell' }, { do: 'say', lines: ['a3_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'a4', title: 'The Quiet Garden', brief: 'The birds left first.', start: { at: HOME, text: 'Meet Irini at Syntagma' }, reward: 1000, steps: [
    { do: 'time', hour: 20.4 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['a4_prof', 'a4_gard'] },
    { do: 'goto', at: [garden.x, garden.z], r: 14, onFoot: true, text: 'Cross the National Garden on foot', hint: 'Stalkers are almost invisible. Watch for the shimmer, and shoot it.' }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'waves', at: [garden.x, garden.z], list: [{ stalker: 3 }, { stalker: 2, lancer: 1 }], text: 'Survive the garden' }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' },
    { do: 'take', at: [zeus.x, zeus.z], flag: 'instrument', prompt: '[E] Set down the instrument', text: 'Carry the instrument to the Temple of Zeus' }, { do: 'say', lines: ['a4_set'] }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, zeus.x + 6, zeus.z + 6], [Supply.Medkit, zeus.x - 6, zeus.z + 6], [Supply.Ammo, zeus.x - 8, zeus.z - 4]] },
    { do: 'defend', at: [zeus.x, zeus.z], r: 50, seconds: 80, wave: { grunt: 3, lancer: 1, mite: 2 }, every: 19, text: 'Protect the instrument', squad: { n: 4, who: 'locals' } },
    { do: 'say', lines: ['a4_end'] }, { do: 'music', song: 'athens' }, { do: 'wait', s: 2 } ] },
  { id: 'a5', title: 'The Rock', brief: 'One more hill.', start: { at: RAMP, text: 'Go to the foot of the Acropolis' }, reward: 2000, steps: [
    { do: 'time', hour: 6.3 }, { do: 'checkpoint' }, { do: 'say', lines: ['a5_iri', 'a5_lead'] }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, -640, 466], [Supply.Medkit, -640, 474], [Supply.Armor, -634, 470], [Supply.Grenade, -634, 462], [Supply.Ammo, -540, 458], [Supply.Medkit, -540, 466], [Supply.Ammo, -520, 440]] },
    { do: 'goto', at: [-650, 468], r: 14, onFoot: true, text: 'Climb the Acropolis', raid: [{ wave: { grunt: 2 }, at: [-770, 484] }, { wave: { grunt: 3 }, at: [-660, 468] }] }, { do: 'checkpoint' },
    { do: 'waves', at: [-560, 462], list: [{ grunt: 4, warden: 1 }, { lancer: 2, mite: 5 }], text: 'Clear the plateau', squad: { n: 5, who: 'locals' }, hint: 'A Warden protects the others. Shoot it first: it floats above the dome.' }, { do: 'checkpoint' },
    { do: 'music', song: 'titan' }, { do: 'say', lines: ['a5_boss'] }, { do: 'waves', at: [-505, 470], list: [{ colossus: 1, warden: 1 }], text: 'Bring down the Colossus', squad: { n: 5, who: 'locals' } }, { do: 'wait', s: 1 }, { do: 'checkpoint' },
    { do: 'say', lines: ['a5_cut'] }, { do: 'deliver', at: [rock.x - 11, rock.z], tip: 0, item: 'beacon', text: 'Put the charge against the root' }, { do: 'say', lines: ['a5_run'] }, { do: 'music', song: 'battle' },
    { do: 'escape', from: [rock.x, rock.z], r: 125, seconds: 32, text: 'RUN' }, { do: 'say', lines: ['a5_win'] }, { do: 'wait', s: 1 }, { do: 'scene', id: 'severed' }, { do: 'music', song: 'athens' }, { do: 'wait', s: 1 } ] },
  { id: 'a6', title: 'Wrong Address', brief: 'Four generators, three backups, one core.', start: { at: HOME, text: 'Meet Irini at Syntagma' }, reward: 6000, steps: assault(HOME, ['a6_iri', 'a6_lead'], 'freed', 'athens') },
];
