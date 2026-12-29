import { Supply } from '../core/enums.ts';
import { ISTANBUL_SITES } from '../world/istanbul/layout.ts';
import { assault } from './missions.boss.ts';
import type { Mission } from './missions.ts';

const depot = ISTANBUL_SITES.find(s => s.id === 'depot')!, BAZAAR = [-818.9, 937] as const, FIRE_TOWER = [-1008, 658] as const, QUAY = [-564, 70] as const, FENER = [-2352, -1196] as const, PIER = [-62, 352] as const, BEAM = [-48, 360] as const, CHARGE = [-50, 334] as const;
/** Where the couple get off on Beyazıt Square, and the foot of Galata Tower, where Captain Leyla waits. */
export const SQUARE_B = [depot.x, depot.z] as const, GALATA = [-256, -750] as const;

/** The story in Istanbul. The ship over the Golden Horn drinks light, and what is left behind is fog: each shore believes that it is the last one. */
export const ISTANBUL_MISSIONS: Mission[] = [
  { id: 'i1', title: 'Zero Visibility', brief: 'Both hands on the wheel. First, find the wheel.', reward: 800, steps: [
    { do: 'time', hour: 7.4 }, { do: 'music', song: 'dread' }, { do: 'scene', id: 'fogbound' }, { do: 'checkpoint', at: SQUARE_B, yaw: 0 }, { do: 'say', lines: ['i1_lead'] },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'say', lines: ['i1_ley', 'i1_ear', 'i1_ear2'] },
    { do: 'goto', at: [-236, -372], r: 26, text: 'Drive down to the water and over Galata Bridge', ambush: { mite: 4 }, hint: 'You can only see what is close. The line on the map knows the way.' }, { do: 'checkpoint' },
    { do: 'deliver', at: GALATA, tip: 190, text: 'Bring the supplies to Captain Leyla', to: { model: 'ped_suit_f', role: 'leyla', line: 'i1_meds', hello: 'i1_hello' } }, { do: 'wait', s: 1 }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, GALATA[0] + 5, GALATA[1] + 4], [Supply.Medkit, GALATA[0] - 4, GALATA[1] - 7]] },
    { do: 'waves', at: GALATA, list: [{ mite: 7 }, { grunt: 4, stalker: 1 }, { stalker: 2, brute: 1 }], text: 'Defend Galata Tower', squad: { n: 3, who: 'locals' } }, { do: 'say', lines: ['i1_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'i2', title: 'Skyline', brief: 'Three spires breathe out the fog. Any order.', start: { at: GALATA, text: 'Meet Captain Leyla at Galata Tower' }, reward: 1250, steps: [
    { do: 'time', hour: 13.2 }, { do: 'music', song: 'battle' }, { do: 'checkpoint' }, { do: 'say', lines: ['i2_ley'] },
    { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, stalker: 1, lancer: 2 }, text: 'Destroy the spires', squad: { n: 4, who: 'locals' }, lines: ['i2_one', 'i2_two', 'i2_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'wait', s: 2 } ] },
  { id: 'i3', title: 'The Lens', brief: 'One lens. Four thousand shops. No signs.', start: { at: SQUARE_B, text: 'Meet Captain Leyla on Beyazıt Square' }, reward: 1450, steps: [
    { do: 'time', hour: 19.6 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['i3_ley', 'i3_part'] },
    { do: 'goto', at: BAZAAR, r: 9, onFoot: true, text: 'Find the shop in the Grand Bazaar', raid: [{ wave: { mite: 5 }, at: [-900, 985] }, { wave: { stalker: 2 }, at: [-830, 911] }] }, { do: 'checkpoint' },
    { do: 'take', at: BAZAAR, flag: 'lens', prompt: '[E] Take the lens', text: 'Take the great lens' }, { do: 'say', lines: ['i3_take'] }, { do: 'music', song: 'battle' }, { do: 'checkpoint' },
    { do: 'pickup', items: [[Supply.Ammo, FIRE_TOWER[0] + 6, FIRE_TOWER[1] + 4], [Supply.Medkit, FIRE_TOWER[0] - 5, FIRE_TOWER[1] + 5], [Supply.Grenade, FIRE_TOWER[0] + 2, FIRE_TOWER[1] - 7], [Supply.Armor, FIRE_TOWER[0] - 6, FIRE_TOWER[1] - 4]] },
    { do: 'deliver', at: FIRE_TOWER, tip: 0, item: 'beacon', text: 'Run! Take it to the fire tower' }, { do: 'say', lines: ['i3_tower'] }, { do: 'checkpoint' },
    { do: 'defend', at: FIRE_TOWER, r: 40, seconds: 80, wave: { grunt: 2, stalker: 1, mite: 2 }, every: 19, text: 'Hold the tower until the lamp burns', squad: { n: 4, who: 'locals' } }, { do: 'say', lines: ['i3_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'i4', title: 'Lanterns for Lantern', brief: 'Forty small lights, and something that hates every one of them.', start: { at: GALATA, text: 'Meet Captain Leyla at Galata Tower' }, reward: 1700, steps: [
    { do: 'time', hour: 21.4 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['i4_ley', 'i4_lead'] },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'music', song: 'battle' }, { do: 'say', lines: ['i4_go'] },
    { do: 'goto', at: [-1262, -446], r: 30, text: 'Take the lanterns over Atatürk Bridge', ambush: { drone: 4 } }, { do: 'checkpoint' },
    { do: 'goto', at: [-2322, -1196], r: 28, text: 'Follow the water to Fener', ambush: { drone: 3, mite: 3 } }, { do: 'checkpoint' },
    { do: 'pickup', items: [[Supply.Ammo, FENER[0] + 7, FENER[1] + 5], [Supply.Medkit, FENER[0] - 6, FENER[1] + 6], [Supply.Armor, FENER[0] + 1, FENER[1] - 8], [Supply.Grenade, FENER[0] - 5, FENER[1] - 6]] },
    { do: 'deliver', at: FENER, tip: 260, text: 'Hand out the lanterns' }, { do: 'say', lines: ['i4_fener'] }, { do: 'checkpoint' },
    { do: 'defend', at: FENER, r: 44, seconds: 90, wave: { grunt: 3, drone: 1, mite: 2 }, every: 19, text: 'Keep the lanterns burning', squad: { n: 5, who: 'locals' } }, { do: 'music', song: 'farewell' }, { do: 'say', lines: ['i4_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'i5', title: 'Lighthouse in a Box', brief: 'Every lamp in the city, one lens, one box. Do not look into it.', start: { at: QUAY, text: 'Meet Captain Leyla on the quay by the New Mosque' }, reward: 2100, steps: [
    { do: 'time', hour: 6.7 }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['i5_ley', 'i5_lead'] }, { do: 'goto', at: [-251, 402], r: 16, onFoot: true, text: 'Carry the box along the water to Sirkeci', raid: [{ wave: { grunt: 3, stalker: 1 }, at: [-291, 253] }] }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, PIER[0] + 7, PIER[1] + 4], [Supply.Medkit, PIER[0] - 7, PIER[1] + 3], [Supply.Armor, PIER[0] + 2, PIER[1] + 11], [Supply.Ammo, PIER[0] - 9, PIER[1] - 4]] },
    { do: 'waves', at: PIER, list: [{ mite: 6, lancer: 1 }, { grunt: 3, stalker: 2, warden: 1 }], text: 'Clear the waterfront', squad: { n: 5, who: 'locals' } }, { do: 'checkpoint' }, { do: 'music', song: 'titan' }, { do: 'say', lines: ['i5_big'] }, { do: 'pickup', items: [[Supply.Medkit, PIER[0] + 18, PIER[1] + 14], [Supply.Medkit, PIER[0] - 16, PIER[1] + 10], [Supply.Armor, PIER[0] - 6, PIER[1] + 20], [Supply.Ammo, PIER[0] + 8, PIER[1] + 18]] },
    { do: 'waves', at: BEAM, list: [{ colossus: 1 }], text: 'Bring down the Colossus', squad: { n: 6, who: 'locals' } }, { do: 'checkpoint' },
    { do: 'deliver', at: CHARGE, tip: 0, item: 'beacon', text: 'Leave the box beside the beam' }, { do: 'say', lines: ['i5_run'] }, { do: 'music', song: 'battle' }, { do: 'escape', from: CHARGE, r: 125, seconds: 34, text: 'RUN' },
    { do: 'scene', id: 'severed' }, { do: 'say', lines: ['i5_win'] }, { do: 'music', song: 'dread' }, { do: 'wait', s: 2 } ] },
  { id: 'i6', title: 'Clear Skies', brief: 'Shield. Backups. Core. Tea.', start: { at: GALATA, text: 'Meet Captain Leyla at Galata Tower' }, reward: 9500, steps: assault(GALATA, ['i6_sgt', 'i6_ley', 'i6_lead'], 'bothshores', 'radio_rebetiko') },
];
