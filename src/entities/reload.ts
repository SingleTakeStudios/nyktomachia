import {Grasp, HandPlace, WeaponId} from '../core/enums.ts';
import reloads from '../config/reloads.json' with {type: 'json'};
import {clamp, lerp, smoothstep} from '../core/math.ts';

type P3 = readonly [number, number, number];
type Track = readonly (readonly [time: number, value: number])[];
export interface ReloadPlan {
  /** How the gun is held meanwhile: muzzle down, muzzle left, underside left (radians). */
  tilt: P3;
  /** Where the right hand holds it, from between the shoulders. Long guns are tucked in so the left arm reaches the front. */
  hold: P3;
  /** Palm on the thing that goes in, once it is home, and how it is gripped. */
  port: P3;
  grasp: Grasp;
  /** Which way it slides out. */
  out: P3;
  /** Palm on the slide or charging handle. */ bolt?: P3;
  hand: readonly (readonly [time: number, place: HandPlace])[];
  /** While the item rides in the hand. */
  held: readonly (readonly [from: number, to: number])[];
  /** Between these times there is nothing in the gun. Left out when the item is never seen at rest. */
  empty?: readonly [from: number, to: number];
  /** The old one falls to the ground. */
  drop?: number;
  /** Slide or pump, 0 to 1, and how far that is. */
  slide?: Track;
  travel?: number;
  /** Sixths of a turn. */ drum?: Track;
  cues: readonly (readonly [time: number, sound: string])[];
}
/** Every reload as data. Times run from 0 to 1 over the weapon's own reload time. */
export const RELOADS = reloads as unknown as Record<WeaponId, ReloadPlan>;
/** Value of a track at time t, easing between its points. */
export function track(k: Track, t: number): number {
  for (let i = k.length - 1; i >= 0; i--)
    if (t >= k[i]![0]) {
      const b = k[i + 1];
      return b ? lerp(k[i]![1], b[1], smoothstep(k[i]![0], b[0], t)) : k[i]![1];
    }
  return k[0]![1];
}
/** Which two places the hand is between, and how far along. */
export function between(
  p: ReloadPlan,
  t: number,
): [HandPlace, HandPlace, number] {
  const k = p.hand;
  for (let i = k.length - 2; i >= 0; i--)
    if (t >= k[i]![0])
      return [k[i]![1], k[i + 1]![1], smoothstep(k[i]![0], k[i + 1]![0], t)];
  return [HandPlace.Fore, HandPlace.Fore, 0];
}
/** How far the gun has moved from its usual hold into the reload hold. */
export const lift = (t: number) =>
  t < 0
    ? 0
    : smoothstep(0, 0.12, clamp(t, 0, 1)) *
      (1 - smoothstep(0.88, 1, clamp(t, 0, 1)));
