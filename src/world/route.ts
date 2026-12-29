import { RegionId } from '../core/enums.ts';
import { Region } from '../core/region.ts';
import { FIRST, REGION, THEIRS } from '../config.ts';

/** A stop on the way round the world. Without a `region` it has not been made yet. */
export interface Stop { id: string; name: string; lon: number; lat: number; region?: RegionId }
/** Thalassini is invented; it lies in the empty sea between Milos and Santorini. */
// The last stops are not on the Earth: they are drawn in the empty South Pacific, where nobody has to look under them.
export const ROUTE: Stop[] = Region.all.map(r => ({ id: r.id, name: r.name, lon: r.spec.lon, lat: r.spec.lat, region: r.id }));
/** Whether the peace is signed: until then nothing the couple own flies on the other world, and no signal and no ship leaves it. */
export const gifted = (story: number) => story >= FIRST.home;
export const stranded = (story: number) => THEIRS && !gifted(story);
/** Whether the couple can fly to `r`: they have been there, or the way is open. `down` tells which small motherships have fallen. */
export function unlocked(r: RegionId, story: number, down: (ship: string) => boolean, here: RegionId = REGION): boolean {
  const to = Region.of(r), door = to.previous?.door; return to.index <= Region.of(here).index || story > to.first || (story === to.first && (!door || down(door.id)));
}
/** How things stand there: the mission that comes next and how many there are, or `free`. */
export function standing(r: RegionId, story: number): { free: boolean; next: number; of: number } { const { spec: { missions: of } } = Region.of(r), done = Region.of(r).local(story); return { free: done === of, next: done + 1, of }; }
