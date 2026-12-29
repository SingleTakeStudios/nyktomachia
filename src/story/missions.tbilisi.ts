import { Supply } from '../core/enums.ts';
import { TBILISI_SITES } from '../world/tbilisi/layout.ts';
import { assault } from './missions.boss.ts';
import type { Mission } from './missions.ts';

const depot = TBILISI_SITES.find(s => s.id === 'depot')!, BALCONY = [-19, 463] as const, BATHS = [921, 741] as const, FOOT = [-831, -922] as const;
/** Where the couple get off on Freedom Square, the door of Lali's post office, the flea market by the river, and the flat top of the mountain. */
export const FREEDOM = [depot.x, depot.z] as const, POST = [-347, -703] as const, MARKET = [205, -647] as const, SUMMIT = [-1300, 55] as const;

/** The story in Tbilisi. The ship over the river drank every written word: no signs, no addresses, no map. Whoever wants to arrive has to ask. */
export const TBILISI_MISSIONS: Mission[] = [
  { id: 'g1', title: 'No Address', brief: 'Three parcels. Not one word on them.', reward: 1100, steps: [
    { do: 'time', hour: 9.3 }, { do: 'music', song: 'dread' }, { do: 'scene', id: 'blank' }, { do: 'checkpoint', at: FREEDOM, yaw: 0 }, { do: 'say', lines: ['g1_lead'] }, { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'say', lines: ['g1_lal'] },
    { do: 'goto', at: POST, r: 24, ask: 'g1_plain1', text: 'Find the post office: up the wide avenue, past the house with the arches, then right at the opera', ambush: { mite: 4 }, hint: 'The map has lost its words. Lali knows the way: listen, and see whether you are getting warmer.' }, { do: 'checkpoint' },
    { do: 'deliver', at: POST, tip: 200, text: 'Bring the supplies to Lali', to: { model: 'grey~ped_suit_f', role: 'lali', line: 'g1_meds', hello: 'g1_hello' } }, { do: 'wait', s: 1 }, { do: 'checkpoint' }, { do: 'say', lines: ['g1_blue'] },
    { do: 'deliver', at: BALCONY, tip: 210, ask: 'g1_plain2', text: 'Find the lady on the hill: back over the square, up towards the fortress, until you smell bread', to: { model: 'ped_green_f', role: 'civ_f', line: 'g1_lady', hello: 'g1_lady0' } }, { do: 'checkpoint' }, { do: 'say', lines: ['g1_steam'] },
    { do: 'deliver', at: BATHS, tip: 220, ask: 'g1_plain3', text: 'Find the man at the baths: down to the river, and follow the smell of eggs', to: { model: 'ped_tweed_m', role: 'civ_m', line: 'g1_man', hello: 'g1_man0' } }, { do: 'checkpoint' }, { do: 'music', song: 'battle' },
    { do: 'waves', at: BATHS, list: [{ mite: 6 }, { grunt: 4, stalker: 2 }], text: 'Defend the baths', squad: { n: 3, who: 'locals' } }, { do: 'say', lines: ['g1_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'g2', title: 'Alphabet', brief: 'Three spires, one cable car, and thirty-three letters.', start: { at: POST, text: 'Meet Lali at the post office' }, reward: 1900, steps: [
    { do: 'time', hour: 14.2 }, { do: 'music', song: 'battle' }, { do: 'checkpoint' }, { do: 'say', lines: ['g2_lal'] },
    { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, stalker: 1, lancer: 2 }, text: 'Destroy the spires', squad: { n: 4, who: 'locals' }, lines: ['g2_one', 'g2_two', 'g2_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'music', song: 'stealth' }, { do: 'checkpoint' }, { do: 'say', lines: ['g2_car'] },
    { do: 'goto', at: FOOT, r: 9, onFoot: true, text: 'Get to the cable car' }, { do: 'scene', id: 'cablecar' }, { do: 'checkpoint', at: SUMMIT, yaw: 0.8 }, { do: 'music', song: 'battle' },
    { do: 'pickup', items: [[Supply.Ammo, SUMMIT[0] + 6, SUMMIT[1] + 4], [Supply.Medkit, SUMMIT[0] - 6, SUMMIT[1] + 5], [Supply.Armor, SUMMIT[0] + 1, SUMMIT[1] + 9], [Supply.Grenade, SUMMIT[0] - 5, SUMMIT[1] - 6]] },
    { do: 'waves', at: SUMMIT, list: [{ drone: 4, mite: 4 }, { grunt: 4, brute: 1 }], text: 'Clear the top of the mountain', squad: { n: 3, who: 'locals' } }, { do: 'scene', id: 'mercy' }, { do: 'say', lines: ['g2_ask', 'g2_dunno'] }, { do: 'checkpoint', at: SUMMIT, yaw: 0.8 },
    { do: 'deliver', at: [-1212, -68], tip: 0, item: 'beacon', text: 'Carry the loudspeaker to the tower' }, { do: 'say', lines: ['g2_read'] }, { do: 'checkpoint' }, { do: 'defend', at: [-1262, 12], r: 46, seconds: 75, wave: { grunt: 2, drone: 1, mite: 2 }, every: 18, text: 'Hold the tower while Lali reads the alphabet', squad: { n: 4, who: 'locals' } },
    { do: 'scene', id: 'severed' }, { do: 'say', lines: ['g2_end'] }, { do: 'music', song: 'dread' }, { do: 'wait', s: 2 } ] },
  { id: 'g3', title: 'Signed, Lali', brief: 'Shield. Backups. Core. Signature.', start: { at: MARKET, text: 'Meet Lali at the Dry Bridge market' }, reward: 11000, steps: assault(MARKET, ['g3_sgt', 'g3_lal', 'g3_lead'], 'signed', 'radio_rebetiko') },
];
