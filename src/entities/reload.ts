import type { WeaponId } from '../combat/weapons.ts';
import { clamp, lerp, smoothstep } from '../core/math.ts';

type P3 = readonly [number, number, number];
/** Places the left hand visits. `belt` is on the body, the rest are on the gun. */
export type Place = 'fore' | 'belt' | 'port' | 'out' | 'bolt' | 'pulled';
export type Grasp = 'under' | 'over' | 'side';
type Track = readonly (readonly [time: number, value: number])[];
export interface ReloadPlan {
  /** How the gun is held meanwhile: muzzle down, muzzle left, underside left (radians). */ tilt: P3;
  /** Where the right hand holds it, from between the shoulders. Long guns are tucked in so the left arm reaches the front. */ hold: P3;
  /** Palm on the thing that goes in, once it is home, and how it is gripped. */ port: P3; grasp: Grasp;
  /** Which way it slides out. */ out: P3; /** Palm on the slide or charging handle. */ bolt?: P3;
  hand: readonly (readonly [time: number, place: Place])[];
  /** While the item rides in the hand. */ held: readonly (readonly [from: number, to: number])[];
  /** Between these times there is nothing in the gun. Left out when the item is never seen at rest. */ empty?: readonly [from: number, to: number];
  /** The old one falls to the ground. */ drop?: number;
  /** Slide or pump, 0 to 1, and how far that is. */ slide?: Track; travel?: number; /** Sixths of a turn. */ drum?: Track;
  cues: readonly (readonly [time: number, sound: string])[];
}
/** Every reload as data. Times run from 0 to 1 over the weapon's own reload time. */
export const RELOADS: Record<WeaponId, ReloadPlan> = {
  pistol: { tilt: [-0.45, 0.35, 0.35], hold: [-0.05, -0.07, 0.36], port: [0.01, -0.075, -0.012], grasp: 'under', out: [0.01, -0.13, -0.02], bolt: [0.012, 0.082, -0.02], travel: 0.034, drop: 0.13, empty: [0.13, 0.66], held: [[0.34, 0.66]],
    hand: [[0, 'fore'], [0.06, 'fore'], [0.32, 'belt'], [0.37, 'belt'], [0.56, 'out'], [0.66, 'port'], [0.7, 'port'], [0.79, 'bolt'], [0.85, 'pulled'], [0.89, 'pulled'], [1, 'fore']], slide: [[0.79, 0], [0.85, 1], [0.88, 1], [0.91, 0]], cues: [[0.12, 'mag_out'], [0.66, 'mag_in'], [0.86, 'bolt']] },
  rifle: { tilt: [-0.3, 0.42, 0.42], hold: [-0.17, -0.19, 0.19], port: [0.012, -0.098, 0.168], grasp: 'under', out: [0.03, -0.17, -0.03], bolt: [0.05, 0.12, 0.13], drop: 0.24, empty: [0.24, 0.66], held: [[0.13, 0.24], [0.42, 0.66]],
    hand: [[0, 'fore'], [0.12, 'port'], [0.24, 'out'], [0.4, 'belt'], [0.44, 'belt'], [0.57, 'out'], [0.66, 'port'], [0.7, 'port'], [0.8, 'bolt'], [0.86, 'pulled'], [0.89, 'pulled'], [1, 'fore']], cues: [[0.14, 'mag_out'], [0.66, 'mag_in'], [0.86, 'bolt']] },
  shotgun: { tilt: [-0.2, 0.62, 0.35], hold: [-0.2, -0.19, 0.17], port: [0.01, -0.005, 0.05], grasp: 'under', out: [0.02, -0.09, 0.0], travel: 0.085, held: [[0.14, 0.27], [0.38, 0.49], [0.6, 0.71]],
    hand: [[0, 'fore'], [0.13, 'belt'], [0.24, 'out'], [0.27, 'port'], [0.37, 'belt'], [0.46, 'out'], [0.49, 'port'], [0.59, 'belt'], [0.68, 'out'], [0.71, 'port'], [0.8, 'fore'], [1, 'fore']], slide: [[0.82, 0], [0.87, 1], [0.93, 0]], cues: [[0.27, 'shell'], [0.49, 'shell'], [0.71, 'shell'], [0.84, 'pump']] },
  launcher: { tilt: [0.12, 0.45, -0.25], hold: [-0.13, -0.17, 0.25], port: [0.105, -0.01, -0.03], grasp: 'side', out: [0.06, 0, -0.13], held: [[0.13, 0.27], [0.38, 0.52], [0.63, 0.77]],
    hand: [[0, 'fore'], [0.13, 'belt'], [0.23, 'out'], [0.27, 'port'], [0.38, 'belt'], [0.48, 'out'], [0.52, 'port'], [0.63, 'belt'], [0.73, 'out'], [0.77, 'port'], [0.86, 'port'], [1, 'fore']], drum: [[0.28, 0], [0.35, 1], [0.53, 1], [0.6, 2], [0.78, 2], [0.86, 3]], cues: [[0.27, 'shell'], [0.32, 'mag_out'], [0.52, 'shell'], [0.57, 'mag_out'], [0.77, 'shell'], [0.84, 'bolt']] },
  arc: { tilt: [-0.05, 0.4, -0.45], hold: [-0.14, -0.17, 0.22], port: [0.0, 0.165, 0.05], grasp: 'over', out: [0.06, 0.13, 0], drop: 0.25, empty: [0.25, 0.68], held: [[0.13, 0.25], [0.43, 0.68]],
    hand: [[0, 'fore'], [0.13, 'port'], [0.25, 'out'], [0.41, 'belt'], [0.45, 'belt'], [0.6, 'out'], [0.68, 'port'], [0.78, 'port'], [1, 'fore']], cues: [[0.15, 'mag_out'], [0.68, 'cell']] },
};
/** Value of a track at time t, easing between its points. */
export function track(k: Track, t: number): number { for (let i = k.length - 1; i >= 0; i--) if (t >= k[i]![0]) { const b = k[i + 1]; return b ? lerp(k[i]![1], b[1], smoothstep(k[i]![0], b[0], t)) : k[i]![1]; } return k[0]![1]; }
/** Which two places the hand is between, and how far along. */
export function between(p: ReloadPlan, t: number): [Place, Place, number] { const k = p.hand; for (let i = k.length - 2; i >= 0; i--) if (t >= k[i]![0]) return [k[i]![1], k[i + 1]![1], smoothstep(k[i]![0], k[i + 1]![0], t)]; return ['fore', 'fore', 0]; }
/** How far the gun has moved from its usual hold into the reload hold. */
export const lift = (t: number) => (t < 0 ? 0 : smoothstep(0, 0.12, clamp(t, 0, 1)) * (1 - smoothstep(0.88, 1, clamp(t, 0, 1))));
