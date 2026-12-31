import armies from '../config/ranks.json' with {type: 'json'};
import {RegionId} from './enums.ts';
import {Region} from './region.ts';

/** One of the two armies the couple serve in, with its ranks, lowest first. */
export class Army {
  /** They join it after training, and leave it as generals. */
  static readonly Greece = new Army(armies.greece, 'greece');
  /** The army of the whole world. It takes everybody on as a private. */
  static readonly World = new Army(armies.world, 'world');

  readonly name: string;
  readonly id: string;
  /** Added to both heroes with every level after the first. */
  readonly perLevel: {health: number; damage: number};
  readonly ranks: readonly string[];
  private readonly badges: readonly string[];
  private readonly first: number;
  private readonly more: number;
  private constructor(spec: typeof armies.greece, id: string) {
    this.id = id;
    this.name = spec.name;
    this.perLevel = spec.perLevel;
    this.ranks = spec.ranks.map(r => r[0]!);
    this.badges = spec.ranks.map(r => r[1]!);
    this.first = spec.firstStep;
    this.more = spec.nextStep;
  }
  get top(): number {
    return this.ranks.length;
  }
  /** XP it takes to get from `level` to the next one. */
  step(level: number): number {
    return this.first + this.more * (level - 1);
  }
  /** Level reached with this much XP, and progress towards the next. The highest rank cannot be earned with XP: the story gives it, with `crowned`. */
  standing(xp: number, crowned = false): Standing {
    const last = this.top - 1;
    let level = crowned ? this.top : 1,
      left = xp;
    while (level < last && left >= this.step(level)) left -= this.step(level++);
    const need = level < last ? this.step(level) : 0;
    return {
      level,
      rank: this.ranks[level - 1]!,
      into: need ? left : 0,
      need,
    };
  }
  /** Shoulder badge as SVG: chevrons and arcs for soldiers, stars for officers, crossed swords for generals. */
  insignia(level: number): string {
    const n = {c: 0, a: 0, s: 0, x: 0, b: 0};
    for (const part of this.badges[level - 1]!.split(' '))
      n[part[0] as keyof typeof n] = +part[1]!;
    const rows = Math.ceil(n.s / 2),
      high =
        (n.c ? 8 + (n.c - 1) * 6 : 0) +
        (n.a ? 4 + n.a * 5 : 0) +
        rows * 14 +
        n.x * 14 +
        n.b * 6;
    let y = 24 - high / 2,
      s = '';
    for (let i = 0; i < n.c; i++)
      s += `<path d="M7 ${y + 8 + i * 6}L20 ${y + i * 6}L33 ${y + 8 + i * 6}"/>`;
    if (n.c) y += 8 + (n.c - 1) * 6;
    for (let i = 0; i < n.a; i++)
      s += `<path d="M7 ${y + 5 + i * 5}Q20 ${y + 12 + i * 5} 33 ${y + 5 + i * 5}"/>`;
    if (n.a) y += 4 + n.a * 5;
    for (let i = 0; i < n.s; i++) {
      const alone = i === n.s - 1 && n.s % 2 === 1;
      s += star(alone ? 20 : i % 2 ? 28 : 12, y + 7 + Math.floor(i / 2) * 14);
    }
    y += rows * 14;
    if (n.x) {
      s += `<path d="M9 ${y + 12}L31 ${y + 2}M9 ${y + 2}L31 ${y + 12}"/>`;
      y += 14;
    }
    for (let i = 0; i < n.b; i++) s += `<path d="M9 ${y + 3 + i * 6}H31"/>`;
    return `<svg class="${this.id}" viewBox="0 0 40 48" aria-hidden="true"><rect x="1.5" y="1.5" width="37" height="45" rx="5"/>${s}</svg>`;
  }
}
const star = (x: number, y: number) =>
  `<polygon points="${Array.from({length: 10}, (_, k) => {
    const a = (k * Math.PI) / 5 - Math.PI / 2,
      q = k % 2 ? 2.9 : 6.8;
    return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`;
  }).join(' ')}"/>`;
export interface Standing {
  level: number;
  rank: string;
  into: number;
  need: number;
}

/** Xanthi is free: Greece makes them generals, and the world takes them on as privates. */
export const RECRUITED = Region.of(RegionId.Istanbul).first;
/** The peace is signed, and there is no higher rank to give. */
export const SIGNED = Region.of(RegionId.Home).first;
/** XP for finishing each mission of the story, and what the fights in it are usually worth. */
export const MISSION_XP: readonly number[] = Region.all.flatMap(r => r.spec.xp);
const FIGHTS: readonly number[] = Region.all.flatMap(r => r.spec.fights);
const earned = (from: number, to: number) => {
  let n = 0;
  for (let i = from; i < to; i++) n += MISSION_XP[i]! + FIGHTS[i]!;
  return n;
};
/** The XP of someone who has played the story up to this mission: what they earned in Greece, and since then. */
export const expected = (story: number) => ({
  xp: earned(0, Math.min(story, RECRUITED)),
  un: earned(RECRUITED, Math.max(story, RECRUITED)),
});
