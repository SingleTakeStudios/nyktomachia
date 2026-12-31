import {RegionId} from '../core/enums.ts';
import {Region} from '../core/region.ts';
import {FIRST, REGION, THEIRS} from '../config.ts';
import {FRONTS, type Front} from './cities.ts';

/** A stop on the way round the world. Without a `region` it has not been made yet. */
export interface Stop {
  id: string;
  name: string;
  lon: number;
  lat: number;
  region?: RegionId;
  /** Somebody else's war: it can be looked at, not flown to. */ front?: Front;
}
/** The cities that other soldiers set free. */
export const ELSEWHERE: Stop[] = FRONTS.map(front => ({
  id: front.id,
  name: front.name,
  lon: front.lon,
  lat: front.lat,
  front,
}));
/** Thalassini is invented; it lies in the empty sea between Milos and Santorini. */
// The last stops are not on the Earth: they are drawn in the empty South Pacific, where nobody has to look under them.
// A place the couple come back to is one stop, whichever visit the story has reached.
export const ROUTE: Stop[] = Region.all
  .filter(r => r.place === r.id)
  .map(r => ({
    id: r.id,
    name: r.name,
    lon: r.spec.lon,
    lat: r.spec.lat,
    region: r.id,
  }));
export const stopAt = (r: RegionId): Stop => {
  const {place} = Region.of(r);
  return ROUTE.find(s => s.region === place)!;
};
/** The stretches between the stops, in the order of the story. `to` is the visit that each one leads to. */
export const LEGS: readonly {a: Stop; b: Stop; to: Region}[] =
  Region.all.flatMap(to =>
    to.previous ? [{a: stopAt(to.previous.id), b: stopAt(to.id), to}] : [],
  );
/** Whether the peace is signed: until then nothing the couple own flies on the other world, and no signal and no ship leaves it. */
export const gifted = (story: number) => story >= FIRST.home;
export const stranded = (story: number) => THEIRS && !gifted(story);
/** Whether the couple can fly to `r`: they have been there, or the way is open. `down` tells which small motherships have fallen. */
export function unlocked(
  r: RegionId,
  story: number,
  down: (ship: string) => boolean,
  here: RegionId = REGION,
): boolean {
  const to = Region.of(r),
    door = to.previous?.door;
  return (
    to.index <= Region.of(here).index ||
    story > to.first ||
    (story === to.first && (!door || down(door.id)))
  );
}
/** The last visit to this place that the couple can make now. */
export const latest = (
  place: RegionId,
  story: number,
  down: (ship: string) => boolean,
  here: RegionId = REGION,
): Region => Region.visit(place, r => unlocked(r.id, story, down, here));

const RAD = Math.PI / 180;
/** Kilometres between two places on the Earth. */
export function kilometres(a: RegionId, b: RegionId): number {
  const p = stopAt(a),
    q = stopAt(b),
    h =
      Math.sin(((q.lat - p.lat) * RAD) / 2) ** 2 +
      Math.cos(p.lat * RAD) *
        Math.cos(q.lat * RAD) *
        Math.sin(((q.lon - p.lon) * RAD) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}
/** The shortest way between two places on the Earth from stop to stop, along the stretches that are open. */
export function way(
  from: RegionId,
  to: RegionId,
  story: number,
  down: (ship: string) => boolean,
): {stops: Stop[]; km: number} {
  const a = stopAt(from),
    b = stopAt(to),
    best = new Map([[a, {stops: [a], km: 0}]]),
    legs = LEGS.filter(
      l =>
        !l.to.spec.theirs &&
        !l.to.previous!.spec.theirs &&
        unlocked(l.to.id, story, down),
    ).map(l => ({...l, km: kilometres(l.a.region!, l.b.region!)}));
  for (let more = true; more;) {
    more = false;
    for (const l of legs)
      for (const [p, q] of [
        [l.a, l.b],
        [l.b, l.a],
      ] as const) {
        const here = best.get(p);
        if (!here || here.km + l.km >= (best.get(q)?.km ?? Infinity)) continue;
        best.set(q, {stops: [...here.stops, q], km: here.km + l.km});
        more = true;
      }
  }
  return best.get(b) ?? {stops: [a, b], km: kilometres(from, to)};
}
/** How things stand there: the mission that comes next and how many there are, or `free`. */
export function standing(
  r: RegionId,
  story: number,
): {free: boolean; next: number; of: number} {
  const {
      spec: {missions: of},
    } = Region.of(r),
    done = Region.of(r).local(story);
  return {free: done === of, next: done + 1, of};
}
