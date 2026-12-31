import jet from '../config/jet.json' with {type: 'json'};
import {RegionId} from '../core/enums.ts';
import {Region} from '../core/region.ts';

/** One stage of the jet's laser. It gets a new colour and more power as the couple free the world. */
export interface LaserTier {
  name: string;
  /** Damage, as a multiple of the first laser's. */ power: number;
  /** Red, green and blue; above 1 it glows. */ color: [number, number, number];
  /** Fitted once this place is free. The first one comes with the story. */ after?: RegionId;
}
export const LASERS = jet.weapons.laser.tiers as LaserTier[];
/** The mission during which the first laser is fitted, counted through the whole story. */
export const LASER_FROM = 8;
/** The laser the couple have by this point of the story. */
export const laserFor = (story: number): LaserTier =>
  LASERS.findLast(l => !l.after || story >= Region.of(l.after).end)!;
/** The laser they are given for finishing the mission before `story`, if any. */
export const laserAt = (story: number): LaserTier | null =>
  LASERS.find(l => l.after && story === Region.of(l.after).end) ?? null;
