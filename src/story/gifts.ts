import {RegionId, WeaponId} from '../core/enums.ts';
import gifts from '../config/gifts.json' with {type: 'json'};
import {Region} from '../core/region.ts';
import {WEAPONS, type WeaponSpec} from '../combat/weapons.ts';
import type {LineId} from './missions.ts';

/** What gifts can do besides making a gun better. */
export const NOTHING = {
  /** More health for both. */ health: 0,
  /** Share of the damage the van no longer takes. */ plating: 0,
  /** How much faster the van gets. */ engine: 0,
  /** How much faster Bond fills. */ bond: 0,
  /** Grenades they can carry. */ pockets: 8,
  /** How badly a parcel takes a bump. */ bumps: 1,
};
type Perks = typeof NOTHING;
type Tuning = Partial<
  Pick<
    WeaponSpec,
    'damage' | 'rate' | 'mag' | 'maxAmmo' | 'spread' | 'range' | 'reload'
  >
>;
/** Something a friend gives the couple once their city is free. The numbers of `guns` are multiplied. */
export interface Gift {
  from: RegionId;
  who: string;
  name: string;
  text: string;
  /** What the friend says to it. The translator has a scene of its own, and so have the aircraft. */ line?: LineId;
  guns?: Partial<Record<WeaponId | 'all', Tuning>>;
  perks?: Partial<Perks>;
}
export const GIFTS = gifts as unknown as Gift[];
const after = (r: RegionId) => Region.of(r).end;
/** Everything the couple have been given by this point of the story. Nothing of it is saved: it follows from how far they have come. */
export const received = (story: number) =>
  GIFTS.filter(g => story >= after(g.from));
/** What they are given for finishing the mission before `story`. */
export const givenAt = (story: number) =>
  GIFTS.filter(g => story === after(g.from));

const PLAIN = structuredClone(WEAPONS);
/** What the gifts they own add up to. */
export const perks: Perks = {...NOTHING};
/** Fits the guns and the couple out with what they own by now. */
export function outfit(story: number) {
  Object.assign(perks, NOTHING);
  for (const id of Object.keys(PLAIN) as WeaponId[])
    for (const k of [
      'damage',
      'rate',
      'mag',
      'maxAmmo',
      'spread',
      'range',
      'reload',
    ] as const)
      WEAPONS[id][k] = PLAIN[id][k];
  for (const g of received(story)) {
    for (const [k, n] of Object.entries(g.perks ?? {}) as [
      keyof Perks,
      number,
    ][])
      if (k === 'pockets' || k === 'bumps') perks[k] = n;
      else perks[k] += n;
    for (const [id, tune] of Object.entries(g.guns ?? {}))
      for (const w of id === 'all'
        ? Object.values(WEAPONS)
        : [WEAPONS[id as WeaponId]])
        for (const [k, n] of Object.entries(tune) as [keyof Tuning, number][])
          w[k] =
            k === 'mag' || k === 'maxAmmo' ? Math.round(w[k] * n) : w[k] * n;
  }
}
