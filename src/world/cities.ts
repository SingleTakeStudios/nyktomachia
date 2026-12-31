import skyline from '../config/skyline.json' with {type: 'json'};
import {RegionId} from '../core/enums.ts';
import {Region} from '../core/region.ts';

/** No ship ever came to Antarctica, and these are Athens for the second and third time, and the other world. */
const ELSEWHERE: readonly string[] = [
  RegionId.Antarctica,
  RegionId.AthensAgain,
  RegionId.Harbour,
  RegionId.Factory,
  RegionId.Capital,
  RegionId.Home,
];
/** A city that other soldiers of the UN army set free while the couple are somewhere else. */
export interface Front {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** It falls when the couple get to this region. */ freed: RegionId;
  /** Who did it, and how. */ how: string;
}
export const FRONTS = skyline as readonly Front[];
export const liberated = (f: Front, story: number) =>
  story >= Region.of(f.freed).first;
/** The news of the front that falls while the couple are in this region, if there is one. */
export const news = (region: RegionId): string | undefined => {
  const f = FRONTS.find(f => f.freed === region);
  return f && `nw_${f.id}`;
};
type City = readonly [name: string, lat: number, lon: number];
const OURS = Region.all.filter(r => !ELSEWHERE.includes(r.id));
/** The places with a mothership over them when the war begins: every place of the game on Earth that has one, and the other fronts. */
export const CITIES: readonly City[] = [
  ...OURS.map(r => r.spec),
  ...FRONTS,
].map(c => [c.name, c.lat, c.lon]);
/** Those that still have it at mission `story`. */
export const held = (story: number): readonly City[] =>
  [
    ...OURS.filter(r => story < r.end).map(r => r.spec),
    ...FRONTS.filter(f => !liberated(f, story)),
  ].map(c => [c.name, c.lat, c.lon]);
