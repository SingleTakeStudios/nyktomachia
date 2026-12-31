import {RegionId} from '../core/enums.ts';
import talks from '../config/talks.json' with {type: 'json'};
import {Region} from '../core/region.ts';
import {STORY, WAR} from '../config.ts';
import type {LineId} from './missions.ts';
import {news} from '../world/cities.ts';

/** Where a talk fits. "road" is anywhere once they are soldiers; "<city>.before" ends when the ship's beam is cut. */
type When =
  | 'calm'
  | 'war'
  | 'road'
  | 'free'
  | `${Exclude<RegionId, RegionId.Island>}`
  | `${Exclude<RegionId, RegionId.Island>}.${'before' | 'after'}`;
export interface Moment {
  region: RegionId;
  /** Counted from the start of the region, like WAR. */ mission: number;
  invaded: boolean;
  /** Missions done in the whole story. */ story?: number;
}

/** What Danae and Nikos tell each other on the road. The first line of each talk also names it in the memory of what was heard. */
export const TALKS = talks as {when: When; lines: LineId[]}[];

/** What the radio has to say: news and bad jokes. Where none reaches, or nothing is left to report, nothing. */
export function broadcast({
  region,
  mission,
  invaded,
  story = 0,
}: Moment): LineId[] {
  if (story >= STORY && !Region.of(region).spec.theirs)
    return ['cw_1', 'cw_2', 'cw_3'];
  if (region === RegionId.Island)
    return invaded
      ? ['r_b1', 'r_b2', 'r_b3', 'r_b4']
      : mission >= WAR.over
        ? ['r_c1', 'r_c2', 'r_c3', 'r_c4']
        : ['r_a1', 'r_a2', 'r_a3', 'r_a4'];
  const radio = Region.of(region).spec.radio;
  return [
    ...((radio?.from && mission >= WAR[radio.from]
      ? radio.after
      : radio?.during) ?? []),
    news(region) ?? [],
  ].flat() as LineId[];
}

export function fits(when: When, {region, mission, invaded}: Moment) {
  const isle = region === RegionId.Island,
    [place, part] = when.split('.');
  switch (when) {
    case 'calm':
      return isle && !invaded && mission < WAR.over;
    case 'war':
      return isle && invaded;
    case 'free':
      return isle && !invaded && mission >= WAR.over;
    case 'road':
      return !isle || mission >= WAR.army;
    default:
      return (
        region === place &&
        (!part || (part === 'after') === mission >= WAR.beam)
      );
  }
}

/** A talk they have not had yet, about this place if there is one. Once all have been heard, the oldest comes round again. */
export function pickTalk(
  now: Moment,
  heard: string[],
  random = Math.random,
): LineId[] | undefined {
  const all = TALKS.filter(k => fits(k.when, now)),
    fresh = all.filter(k => !heard.includes(k.lines[0]!)),
    local = fresh.filter(k => k.when !== 'road'),
    from = local.length && random() < 0.6 ? local : fresh;
  return (
    from.length
      ? from[Math.floor(random() * from.length)]
      : all.sort(
          (a, b) => heard.indexOf(a.lines[0]!) - heard.indexOf(b.lines[0]!),
        )[0]
  )?.lines;
}

/** Which talks have been heard, oldest first. Kept in the browser, not in the save. */
export class TalkMemory {
  private static readonly KEY = 'nyktomachia.talks';
  get heard(): string[] {
    try {
      const l = JSON.parse(
        localStorage.getItem(TalkMemory.KEY) ?? '[]',
      ) as unknown;
      return Array.isArray(l) ? l.filter(x => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }
  add(id: string): void {
    try {
      localStorage.setItem(
        TalkMemory.KEY,
        JSON.stringify([...this.heard.filter(x => x !== id), id]),
      );
    } catch {
      /* private windows may forget */
    }
  }
}
