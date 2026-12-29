import { AirStage, DeckPlace, RegionId, Supply } from '../core/enums.ts';
import { BACKUPS, DECK } from '../world/shipDeck.ts';
import { STRIPS, onStrip } from '../world/strip.ts';
import { ATHENS_SITES } from '../world/athens/layout.ts';
import { CAPITAL_SITES, FACTORY_SITES, HARBOUR_SITES } from '../world/theirs/layout.ts';
import type { Mission } from './missions.ts';

type At = readonly [number, number];
const where = (l: readonly { id: string; x: number; z: number }[], id: string): At => { const s = l.find(q => q.id === id)!; return [s.x, s.z]; }, near = ([x, z]: At, a: number, b: number): [number, number] => [x + a, z + b];
/** Syntagma, where the parcel waits, and the airfield north of the city. */
export const PARCEL = where(ATHENS_SITES, 'depot'), FIELD = onStrip(STRIPS.athens.jet + 40, -21, STRIPS.athens);
/** The harbour: the quay where they step out, the yard behind the nets, and the place under the guard ship. */
export const LANDING = where(HARBOUR_SITES, 'depot'), NETS: At = [-651, 192], LAMPYARD: At = [647, 195], RINGROAD: At = [0, -10];
/** The factory: its gate, a crossroads of belts, and the edge of the slipway. */
export const GATE: At = where(FACTORY_SITES, 'depot'), BELTS: At = [-314, 1079], SLIPWAY: At = [0, 270];
/** The capital: the waiting rooms, the foot of the steps, and the open hall at the top. */
export const WAITING = where(CAPITAL_SITES, 'depot'), FOOT: At = [0, 222], HALL: At = [0, 22], OFFICE: At = [-430, 0];
export const STARTS = { harbour: [LANDING, RINGROAD], factory: [GATE, SLIPWAY], capital: [WAITING, FOOT] } as const satisfies Record<string, readonly [At, At]>;

/** Athens again: a parcel, a jet that has learned to do without air, and the last ship of the fleet. */
export const LIFTOFF_MISSIONS: Mission[] = [
  { id: 'v1', title: 'Signature Required', brief: 'One parcel, four light years, no return address.', reward: 9000, onward: RegionId.Harbour, steps: [
    { do: 'time', hour: 11 }, { do: 'music', song: 'athens' }, { do: 'scene', id: 'summons' }, { do: 'checkpoint', at: near(PARCEL, 0, 4) }, { do: 'say', lines: ['va_part', 'va_lead'] },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'goto', at: FIELD, r: 22, text: 'Drive the parcel to the airfield', lines: ['va_road', 'va_road2'], ambush: { drone: 3 } }, { do: 'checkpoint', at: FIELD, phase: 'The airfield' }, { do: 'music', song: 'battle' }, { do: 'say', lines: ['va_field'] },
    { do: 'pickup', items: [[Supply.Ammo, ...near(FIELD, 4, 3)], [Supply.Medkit, ...near(FIELD, -4, 4)], [Supply.Armor, ...near(FIELD, 5, -4)]] },
    { do: 'waves', at: FIELD, list: [{ grunt: 4, drone: 2 }, { lancer: 2, stalker: 2 }, { brute: 1, grunt: 3 }], text: 'Defend the jet', squad: { n: 4, who: 'kin' } }, { do: 'wait', s: 1 },
    { do: 'scene', id: 'lightspeed' }, { do: 'orbit', on: true }, { do: 'checkpoint', at: FIELD, phase: 'The battle in space' }, { do: 'music', song: 'combat' }, { do: 'say', lines: ['vs_1', 'vs_2'] },
    { do: 'airstrike', stage: AirStage.Fighters, text: 'Shoot down the alien jets', hint: '[1] cannon   [2] rockets   [3] laser   [Left mouse] fire   [Shift] afterburner' }, { do: 'checkpoint', at: FIELD, phase: 'The last ship of the fleet' }, { do: 'say', lines: ['vs_3'] },
    { do: 'airstrike', stage: AirStage.Shield, text: 'Destroy the shield generators of the last ship', lines: { half: 'vs_half' }, hint: 'The shield stops the jet, the cannon and rockets. The laser passes through:   [3] laser   [2] rockets   [1] cannon   [Left mouse] fire' }, { do: 'checkpoint', at: FIELD, phase: 'The core of the last ship' },
    { do: 'airstrike', stage: AirStage.Core, text: 'Destroy the core of the last ship', lines: { core: 'vs_core' }, hint: '[1] cannon   [2] rockets   [3] laser   [Left mouse] fire   [Shift] afterburner' },
    { do: 'music', song: 'finale' }, { do: 'scene', id: 'touchdown' }, { do: 'orbit', on: false }, { do: 'wait', s: 1 } ] },
];
/** The harbour: nobody here has ever had a parcel. */
export const HARBOUR_MISSIONS: Mission[] = [
  { id: 'q1', title: 'Nobody Orders Here', brief: 'A harbour full of people who are not supposed to exist.', reward: 5000, steps: [
    { do: 'time', hour: 10 }, { do: 'music', song: 'dread' }, { do: 'say', lines: ['qa_fall', 'qa_fall2'] }, { do: 'drop', at: near(LANDING, 0, 10), yaw: Math.PI, up: 900, text: 'Get down to the harbour alive' }, { do: 'music', song: 'stealth' }, { do: 'scene', id: 'strangers' }, { do: 'checkpoint', at: LANDING, yaw: Math.PI }, { do: 'say', lines: ['qa_note', 'qa_sig', 'qa_sig2'] },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'goto', at: NETS, r: 14, text: 'Drive round the bay to the net yard', lines: ['qa_drive', 'qa_drive2'], ambush: { drone: 3 } }, { do: 'checkpoint', at: NETS }, { do: 'music', song: 'battle' }, { do: 'say', lines: ['qa_guard'] },
    { do: 'pickup', items: [[Supply.Ammo, ...near(NETS, 4, 5)], [Supply.Medkit, ...near(NETS, -4, 5)]] }, { do: 'waves', at: NETS, list: [{ grunt: 4, mite: 3 }, { stalker: 2, lancer: 1, grunt: 2 }], text: 'Fight off the harbour guard', squad: { n: 3, who: 'kin' } },
    { do: 'take', at: NETS, flag: 'lantern', prompt: 'Take the lantern', text: 'Take the lantern from the net yard' }, { do: 'say', lines: ['qa_lamp'] }, { do: 'music', song: 'stealth' }, { do: 'enter', tag: 'van', text: 'Get in the van' },
    { do: 'goto', at: LAMPYARD, r: 14, text: 'Bring the lantern to the other side of the bay' }, { do: 'checkpoint', at: LAMPYARD, phase: 'The lantern' }, { do: 'music', song: 'battle' }, { do: 'pickup', items: [[Supply.Ammo, ...near(LAMPYARD, 4, 5)], [Supply.Medkit, ...near(LAMPYARD, -4, 5)], [Supply.Grenade, ...near(LAMPYARD, -7, 2)]] },
    { do: 'defend', at: LAMPYARD, r: 40, seconds: 75, wave: { grunt: 3, stalker: 1, mite: 2 }, every: 16, text: 'Hold the yard until everybody has seen the light', squad: { n: 4, who: 'kin' } }, { do: 'music', song: 'radio_rebetiko' }, { do: 'scene', id: 'lanterns' } ] },
  { id: 'q2', title: 'Three Eyes', brief: 'The watchtowers see everything. Any order.', start: { at: RINGROAD, text: 'Meet Ome behind the first ring' }, reward: 5500, steps: [
    { do: 'time', hour: 18 }, { do: 'checkpoint' }, { do: 'say', lines: ['qb_ome', 'qb_part'] }, { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, stalker: 2, lancer: 1 }, text: 'Destroy the watchtowers', squad: { n: 4, who: 'kin' }, lines: ['qb_one', 'qb_two', 'qb_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'wait', s: 2 }, { do: 'scene', id: 'boats' } ] },
  { id: 'q3', title: 'The Guard Ship', brief: 'It has hung over the harbour for so long that children think it is weather.', start: { at: RINGROAD, text: 'Meet Eldri and Ome under the guard ship' }, reward: 9500, onward: RegionId.Factory, steps: [ // without a jet: up with the evening's catch, and down again the same way
    { do: 'time', hour: 17 }, { do: 'checkpoint' }, { do: 'say', lines: ['qc_eldri', 'qc_lead'] }, { do: 'music', song: 'battle' }, { do: 'pickup', items: [[Supply.Ammo, ...near(RINGROAD, 5, 4)], [Supply.Medkit, ...near(RINGROAD, -5, 4)], [Supply.Grenade, ...near(RINGROAD, 8, 2)]] },
    { do: 'waves', at: RINGROAD, list: [{ grunt: 4, lancer: 1 }, { stalker: 2, grunt: 2 }, { brute: 1, mite: 4 }], text: 'Clear the place where the catch is pulled up', squad: { n: 5, who: 'kin' } }, { do: 'wait', s: 1 },
    { do: 'scene', id: 'catch' }, { do: 'aboard', place: DeckPlace.Inside }, { do: 'music', song: 'dread' }, { do: 'pickup', items: [[Supply.Medkit, ...DECK.supplies[0]], [Supply.Ammo, ...DECK.supplies[1]], [Supply.Armor, ...DECK.supplies[2]], [Supply.Grenade, ...DECK.supplies[4]]] }, { do: 'checkpoint', at: DECK.arrive, yaw: 0, phase: 'Inside the guard ship' }, { do: 'say', lines: ['qc_in'] },
    { do: 'goto', at: DECK.gate, r: 7, onFoot: true, text: 'Find the reactor hall' }, { do: 'music', song: 'combat' }, { do: 'sabotage', ids: BACKUPS, at: DECK.hall, waves: [{ grunt: 3, stalker: 2 }, { grunt: 3, lancer: 1, drone: 1 }, { warden: 1, grunt: 3 }], text: 'Destroy the three reactors', hint: 'Shoot the glowing generators. Grenades and the launcher hurt them most.' },
    { do: 'checkpoint', at: [DECK.hall[0], DECK.hall[1] + 34], yaw: Math.PI, phase: 'Out of the guard ship' }, { do: 'say', lines: ['qc_out'] }, { do: 'goto', at: DECK.lift, r: 3.4, onFoot: true, text: 'Fight your way back to the lift', raid: [{ wave: { grunt: 3, mite: 3 }, at: DECK.hall }, { wave: { grunt: 2, brute: 1 }, at: DECK.hangar }] },
    { do: 'music', song: 'finale' }, { do: 'scene', id: 'adrift' }, { do: 'aboard', place: null }, { do: 'scene', id: 'weather' }, { do: 'invasion', level: 0 }, { do: 'music', song: 'radio_rebetiko' }, { do: 'wait', s: 2 } ] },
];
/** The factory: the ships were built by people who were told what they were for, and not told the truth. */
export const FACTORY_MISSIONS: Mission[] = [
  { id: 'z1', title: 'Shift Change', brief: 'Every ship was built here. So was every excuse.', reward: 5500, steps: [
    { do: 'time', hour: 8 }, { do: 'music', song: 'dread' }, { do: 'scene', id: 'belts' }, { do: 'checkpoint', at: GATE, yaw: Math.PI }, { do: 'say', lines: ['za_part', 'za_lead'] }, { do: 'enter', tag: 'van', text: 'Get in the van' },
    { do: 'goto', at: BELTS, r: 14, text: 'Drive to the crossing of the belts', lines: ['za_road', 'za_road2'], ambush: { drone: 4 } }, { do: 'checkpoint', at: BELTS }, { do: 'music', song: 'battle' }, { do: 'pickup', items: [[Supply.Ammo, ...near(BELTS, 5, 3)], [Supply.Medkit, ...near(BELTS, -5, 3)], [Supply.Armor, ...near(BELTS, 0, 6)]] },
    { do: 'waves', at: BELTS, list: [{ grunt: 5 }, { warden: 1, grunt: 2 }, { brute: 1, lancer: 2 }], text: 'Fight off the overseers', squad: { n: 3, who: 'kin' } }, { do: 'say', lines: ['za_tak', 'za_tak2'] }, { do: 'wait', s: 1 }, { do: 'checkpoint', at: BELTS, phase: 'The whistle' },
    { do: 'defend', at: BELTS, r: 40, seconds: 80, wave: { grunt: 3, lancer: 1, drone: 1 }, every: 17, text: 'Protect the workers who are walking out', squad: { n: 5, who: 'kin' } }, { do: 'music', song: 'radio_lofi' }, { do: 'scene', id: 'whistle' } ] },
  { id: 'z2', title: 'Cold Furnaces', brief: 'No fire, no hulls. Any order.', start: { at: SLIPWAY, text: 'Meet Tak at the edge of the slipway' }, reward: 6000, steps: [
    { do: 'time', hour: 15 }, { do: 'checkpoint' }, { do: 'say', lines: ['zb_tak', 'zb_part'] }, { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 3, lancer: 2, warden: 1 }, text: 'Put out the furnaces', squad: { n: 5, who: 'kin' }, lines: ['zb_one', 'zb_two', 'zb_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'wait', s: 2 }, { do: 'say', lines: ['zb_end'] }, { do: 'wait', s: 2 } ] },
  { id: 'z3', title: 'The Last Ship', brief: 'It has no name yet. It will not need one.', start: { at: SLIPWAY, text: 'Meet Tak at the edge of the slipway' }, reward: 9800, onward: RegionId.Capital, steps: [
    { do: 'time', hour: 17 }, { do: 'checkpoint' }, { do: 'say', lines: ['zc_tak', 'zc_lead'] }, { do: 'music', song: 'battle' }, { do: 'waves', at: SLIPWAY, list: [{ grunt: 4, stalker: 1 }, { warden: 1, lancer: 2 }], text: 'Clear the way into the ship', squad: { n: 4, who: 'kin' } },
    { do: 'scene', id: 'boarding' }, { do: 'aboard', place: DeckPlace.Inside }, { do: 'music', song: 'dread' }, { do: 'pickup', items: [[Supply.Medkit, ...DECK.supplies[0]], [Supply.Ammo, ...DECK.supplies[1]], [Supply.Armor, ...DECK.supplies[2]], [Supply.Grenade, ...DECK.supplies[4]]] }, { do: 'checkpoint', at: DECK.arrive, yaw: 0, phase: 'Inside the last ship' }, { do: 'say', lines: ['zc_in', 'zc_in2'] },
    { do: 'goto', at: DECK.gate, r: 7, onFoot: true, text: 'Find the reactor hall' }, { do: 'music', song: 'combat' }, { do: 'sabotage', ids: BACKUPS, at: DECK.hall, waves: [{ grunt: 4, stalker: 1 }, { grunt: 2, lancer: 2 }, { warden: 1, brute: 1 }], text: 'Destroy the three reactors', hint: 'Shoot the glowing generators. Grenades and the launcher hurt them most.' },
    { do: 'checkpoint', at: [DECK.hall[0], DECK.hall[1] + 34], yaw: Math.PI, phase: 'Out of the last ship' }, { do: 'say', lines: ['zc_out'] }, { do: 'goto', at: DECK.lift, r: 3.4, onFoot: true, text: 'Fight your way back to the lift', raid: [{ wave: { grunt: 3, mite: 3 }, at: DECK.hall }, { wave: { grunt: 2, brute: 1 }, at: DECK.hangar }] },
    { do: 'scene', id: 'scrap' }, { do: 'aboard', place: null }, { do: 'invasion', level: 0 }, { do: 'music', song: 'radio_lofi' }, { do: 'wait', s: 2 } ] },
];
/** The capital: the end of the queue. */
export const CAPITAL_MISSIONS: Mission[] = [
  { id: 'o1', title: 'No Appointment', brief: 'The capital is a queue with houses round it.', reward: 6000, steps: [
    { do: 'time', hour: 9 }, { do: 'music', song: 'stealth' }, { do: 'scene', id: 'rings' }, { do: 'checkpoint', at: WAITING, yaw: Math.PI }, { do: 'say', lines: ['oa_part', 'oa_lead'] }, { do: 'enter', tag: 'van', text: 'Get in the van' },
    { do: 'goto', at: OFFICE, r: 14, text: 'Drive to the office for deliveries', lines: ['oa_road', 'oa_road2'], ambush: { drone: 4 } }, { do: 'checkpoint', at: OFFICE }, { do: 'say', lines: ['oa_form', 'oa_form2'] }, { do: 'music', song: 'battle' }, { do: 'pickup', items: [[Supply.Ammo, ...near(OFFICE, 5, 4)], [Supply.Medkit, ...near(OFFICE, -5, 4)], [Supply.Armor, ...near(OFFICE, 0, 7)]] },
    { do: 'waves', at: OFFICE, list: [{ grunt: 5, lancer: 1 }, { stalker: 3, warden: 1 }, { brute: 2, grunt: 3 }], text: 'Disagree with the guards', squad: { n: 4, who: 'kin' } }, { do: 'music', song: 'stealth' }, { do: 'say', lines: ['oa_end', 'oa_end2'] }, { do: 'wait', s: 2 } ] },
  { id: 'o2', title: 'Three Voices', brief: 'They tell everybody what everybody thinks. Any order.', start: { at: FOOT, text: 'Meet Eldri at the foot of the steps' }, reward: 6500, steps: [
    { do: 'time', hour: 14 }, { do: 'checkpoint' }, { do: 'say', lines: ['ob_voice', 'ob_eldri'] }, { do: 'destroy', ids: ['spire1', 'spire2', 'spire3'], guard: { grunt: 4, lancer: 2, warden: 1 }, text: 'Silence the voices', squad: { n: 5, who: 'kin' }, lines: ['ob_one', 'ob_two', 'ob_three'], hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].' }, { do: 'wait', s: 2 }, { do: 'scene', id: 'unspoken' } ] },
  { id: 'o3', title: 'The Last Delivery', brief: 'Sign here, please.', start: { at: FOOT, text: 'Bring the parcel to the steps of the Seat' }, reward: 12000, onward: RegionId.Home, steps: [
    { do: 'time', hour: 17.6 }, { do: 'checkpoint', at: FOOT, yaw: Math.PI }, { do: 'say', lines: ['oc_part', 'oc_lead'] }, { do: 'music', song: 'combat' }, { do: 'pickup', items: [[Supply.Ammo, ...near(FOOT, 5, 6)], [Supply.Medkit, ...near(FOOT, -5, 6)], [Supply.Armor, ...near(FOOT, 0, 9)], [Supply.Grenade, ...near(FOOT, 8, 2)]] },
    { do: 'waves', at: [0, 180], list: [{ grunt: 5, lancer: 2 }, { warden: 2, stalker: 2 }], text: 'Fight your way up the steps', squad: { n: 5, who: 'kin' } }, { do: 'checkpoint', at: [0, 170], yaw: Math.PI, phase: 'The guard of the Seat' }, { do: 'say', lines: ['oc_guard'] }, { do: 'pickup', items: [[Supply.Ammo, 5, 172], [Supply.Medkit, -5, 172]] },
    { do: 'waves', at: [0, 120], list: [{ titan: 1, grunt: 3 }], text: 'Defeat the guard of the Seat', squad: { n: 5, who: 'kin' } }, { do: 'music', song: 'dread' }, { do: 'checkpoint', at: [0, 104], yaw: Math.PI, phase: 'The signature' }, { do: 'say', lines: ['oc_quiet'] },
    { do: 'goto', at: HALL, r: 7, onFoot: true, text: 'Carry the parcel into the hall' }, { do: 'music', song: 'finale' }, { do: 'scene', id: 'signature' }, { do: 'invasion', level: 0 }, { do: 'scene', id: 'gifts' }, { do: 'wait', s: 1 } ] },
];
/** Home. */
export const HOME_MISSIONS: Mission[] = [
  { id: 'fin', title: 'No Further Deliveries', brief: 'The sun is late. It has a good excuse.', reward: 1, steps: [
    { do: 'time', hour: 9 }, { do: 'music', song: 'farewell' }, { do: 'scene', id: 'sunrise' }, { do: 'checkpoint', at: near(PARCEL, 0, 4) }, { do: 'music', song: 'radio_rebetiko' }, { do: 'say', lines: ['ha_part', 'ha_lead', 'ha_wall', 'ha_wall2'] },
    { do: 'enter', tag: 'van', text: 'Get in the van' }, { do: 'goto', at: [-767, 1478], r: 16, text: 'Drive to the party', lines: ['ha_road', 'ha_road2', 'ha_road3'] }, { do: 'time', hour: 19.2 }, { do: 'music', song: 'radio_sunny' }, { do: 'scene', id: 'party' } ] },
];
