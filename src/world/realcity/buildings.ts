import {
  ANTARCTICA,
  CAIRO,
  CAPETOWN,
  PARIS,
  SANFRANCISCO,
  CAPITAL,
  FACTORY,
  THEIRS,
} from '../../config.ts';
import {cityMap} from './map.ts';

/** One square of the city, ready for the graphics card. `facade` is distance along the wall and height above the street in decimetres, surface kind, and a number that differs per building. */
export interface CityTile {
  x: number;
  z: number;
  position: Float32Array;
  normal: Int8Array;
  color: Uint8Array;
  facade: Int16Array;
  index: Uint16Array | Uint32Array;
  lo: number;
  hi: number;
}
export interface CityMesh {
  tiles: CityTile[];
  /** Street level at every building. */ base: Float32Array;
}
export const TILE = 256,
  GROUND_FLOOR = 4,
  FLOOR = 3.1,
  PARAPET = 0.9;
/** Surfaces known to facade.real.color.glsl. */
/** The shells their houses are made of: pale in the capital, rust at the factory, sea-coloured in the harbour. */
const THEIR = [
  [208, 200, 214],
  [188, 182, 204],
  [220, 208, 200],
  [172, 170, 196],
  [200, 186, 206],
  [122, 82, 66],
  [104, 74, 68],
  [142, 98, 70],
  [88, 72, 76],
  [130, 90, 82],
  [96, 138, 134],
  [132, 152, 138],
  [188, 164, 128],
  [78, 112, 124],
  [160, 138, 122],
];
export const SKIN = {
  plain: 0,
  old: 1,
  front: 3,
  back: 4,
  terrace: 5,
  glass: 6,
  stone: 7,
  tiles: 8,
  railing: 9,
  cloth: 10,
  marble: 11,
  rampart: 12,
  quay: 13,
  theirs: 14,
} as const;

const linear = (c: number) =>
    Math.round(
      255 *
        (c / 255 <= 0.04045
          ? c / 255 / 12.92
          : ((c / 255 + 0.055) / 1.055) ** 2.4),
    ),
  rgb = (h: number): [number, number, number] => [
    linear(h >> 16),
    linear((h >> 8) & 255),
    linear(h & 255),
  ];
/** Giza: red brick between grey concrete, and here and there somebody has painted. */
const BRICK = [
  0xb8714e, 0xa8684a, 0xc08a62, 0xcbb491, 0xb99a72, 0xd8c29a, 0xa3604a,
  0xc7a67c,
].map(rgb);
const PLASTER = [
    0xe9e2d2, 0xe4dac4, 0xefeae0, 0xd9d2c4, 0xe6d6b4, 0xdccfb8, 0xcfcac0,
    0xe8d9c6, 0xe2c9a8, 0xd8c7b8, 0xc9c6c0, 0xeadfce,
  ].map(rgb),
  OLD = [
    0xe8c27a, 0xe7a77e, 0xf0dcb0, 0xd98f6e, 0xefe6d2, 0xc9d3cf, 0xe5b98f,
  ].map(rgb),
  ROOF = [0xb9b2a6, 0xa9a49a, 0xc4bcae, 0x9d968a, 0xb8a996].map(rgb),
  CLAY = [0xb8643f, 0xa95a38, 0xc07048].map(rgb),
  /** Pale stone under grey zinc: all of Paris. */ LIME = [
    0xeadfc8, 0xe2d5bb, 0xf0e8d6,
  ].map(rgb),
  ZINC = [0x7c8791, 0x8a949c, 0x6f7a85].map(rgb),
  /** The wooden houses of San Francisco, each in the colour the neighbours did not want. */ LADIES =
    [
      0xf2d3dc, 0xbcd6e4, 0xf4e6b8, 0xb9d3bd, 0xd9c6e2, 0xf3efe4, 0xe7b9a0,
      0x8fb0c4, 0xf6f2ea, 0xc7a7b8,
    ].map(rgb),
  /** Bo-Kaap: whoever was free at last painted the house. */ BOKAAP = [
    0xe86a9a, 0x9ccc4a, 0x3fbfc4, 0xf39a3c, 0xf5d24a, 0x9b7fd0, 0x3f86d8,
  ].map(rgb),
  /** What huts are painted with where everything else is white. */ HUTS = [
    0xd8dadb, 0x8a5a3c, 0x9a6b48, 0x4f7a5c, 0x3f6f94, 0xa8473a, 0xb58a4a,
    0x6f7f88,
  ].map(rgb),
  STONE = [0xe3d7bd, 0xd9ccb0, 0xeadfc8].map(rgb);
export const plaster = (seed: number) => PLASTER[seed % PLASTER.length]!;

/** Cuts an outline into triangles by clipping ears. Takes and returns positions in `p` (x,z pairs). */
export function triangles(p: ArrayLike<number>): number[] {
  const n = p.length / 2,
    v = Array.from({length: n}, (_, i) => i),
    out: number[] = [],
    cross = (a: number, b: number, c: number) =>
      (p[b * 2]! - p[a * 2]!) * (p[c * 2 + 1]! - p[a * 2 + 1]!) -
      (p[b * 2 + 1]! - p[a * 2 + 1]!) * (p[c * 2]! - p[a * 2]!);
  for (let guard = n * n; v.length > 3 && guard > 0; guard--) {
    let cut = -1;
    for (let i = 0; i < v.length && cut < 0; i++) {
      const a = v[(i + v.length - 1) % v.length]!,
        b = v[i]!,
        c = v[(i + 1) % v.length]!;
      if (cross(a, b, c) <= 1e-6) continue;
      if (
        v.some(
          q =>
            q !== a &&
            q !== b &&
            q !== c &&
            cross(a, b, q) >= 0 &&
            cross(b, c, q) >= 0 &&
            cross(c, a, q) >= 0,
        )
      )
        continue;
      cut = i;
      out.push(a, b, c);
    }
    v.splice(cut < 0 ? 0 : cut, 1);
  }
  if (v.length === 3) out.push(v[0]!, v[1]!, v[2]!);
  return out;
}

/** Grows typed arrays, so that three million corners do not pass through ordinary ones. */
class Pile {
  n = 0;
  k = 0;
  p = new Float32Array(3 * 4096);
  nor = new Int8Array(4 * 4096);
  c = new Uint8Array(4 * 4096);
  f = new Int16Array(4 * 4096);
  i = new Uint32Array(6 * 4096);
  lo = Infinity;
  hi = -Infinity;
  private room(v: number, t: number) {
    if ((this.n + v) * 4 > this.nor.length) {
      const g = <T extends Float32Array | Int8Array | Uint8Array | Int16Array>(
        a: T,
      ) => {
        const b = new (a.constructor as new (n: number) => T)(a.length * 2);
        b.set(a as never);
        return b;
      };
      this.p = g(this.p);
      this.nor = g(this.nor);
      this.c = g(this.c);
      this.f = g(this.f);
    }
    if (this.k + t > this.i.length) {
      const b = new Uint32Array(this.i.length * 2);
      b.set(this.i);
      this.i = b;
    }
  }
  corner(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    col: readonly number[],
    u: number,
    v: number,
    kind: number,
    seed: number,
  ) {
    const n = this.n++;
    this.p.set([x, y, z], n * 3);
    this.nor.set([nx * 127, ny * 127, nz * 127, 0], n * 4);
    this.c.set([col[0]!, col[1]!, col[2]!, 255], n * 4);
    this.f.set([u * 10, v * 10, kind, seed], n * 4);
    if (y < this.lo) this.lo = y;
    if (y > this.hi) this.hi = y;
  }
  wall(
    ax: number,
    az: number,
    bx: number,
    bz: number,
    y0: number,
    y1: number,
    base: number,
    col: readonly number[],
    kind: number,
    seed: number,
  ) {
    const l = Math.hypot(bx - ax, bz - az),
      nx = (bz - az) / l,
      nz = (ax - bx) / l;
    this.room(4, 6);
    const n = this.n;
    this.corner(ax, y0, az, nx, 0, nz, col, 0, y0 - base, kind, seed);
    this.corner(bx, y0, bz, nx, 0, nz, col, l, y0 - base, kind, seed);
    this.corner(bx, y1, bz, nx, 0, nz, col, l, y1 - base, kind, seed);
    this.corner(ax, y1, az, nx, 0, nz, col, 0, y1 - base, kind, seed);
    this.i.set([n, n + 3, n + 2, n, n + 2, n + 1], this.k);
    this.k += 6;
  }
  flat(
    p: ArrayLike<number>,
    tri: number[],
    y: number,
    col: readonly number[],
    kind: number,
    seed: number,
  ) {
    this.room(p.length / 2, tri.length);
    const n = this.n;
    for (let q = 0; q < p.length; q += 2)
      this.corner(
        p[q]!,
        y,
        p[q + 1]!,
        0,
        1,
        0,
        col,
        p[q]! % 1000,
        p[q + 1]! % 1000,
        kind,
        seed,
      );
    for (let q = 0; q < tri.length; q += 3) {
      this.i[this.k++] = n + tri[q]!;
      this.i[this.k++] = n + tri[q + 2]!;
      this.i[this.k++] = n + tri[q + 1]!;
    }
  }
  /** A low tiled roof that rises to the middle. */
  hip(
    p: ArrayLike<number>,
    y: number,
    rise: number,
    col: readonly number[],
    seed: number,
  ) {
    const m = p.length / 2;
    let cx = 0,
      cz = 0;
    for (let q = 0; q < m; q++) {
      cx += p[q * 2]! / m;
      cz += p[q * 2 + 1]! / m;
    }
    this.room(m * 3, m * 3);
    for (let q = 0; q < m; q++) {
      const ax = p[q * 2]!,
        az = p[q * 2 + 1]!,
        bx = p[((q + 1) % m) * 2]!,
        bz = p[((q + 1) % m) * 2 + 1]!,
        l = Math.hypot(bx - ax, bz - az) || 1,
        ox = (bz - az) / l,
        oz = (ax - bx) / l,
        run = Math.max(0.5, (ax - cx) * ox + (az - cz) * oz),
        s = Math.hypot(run, rise),
        n = this.n;
      this.corner(
        ax + ox * 0.35,
        y - 0.1,
        az + oz * 0.35,
        (ox * rise) / s,
        run / s,
        (oz * rise) / s,
        col,
        0,
        0,
        SKIN.tiles,
        seed,
      );
      this.corner(
        bx + ox * 0.35,
        y - 0.1,
        bz + oz * 0.35,
        (ox * rise) / s,
        run / s,
        (oz * rise) / s,
        col,
        l,
        0,
        SKIN.tiles,
        seed,
      );
      this.corner(
        cx,
        y + rise,
        cz,
        (ox * rise) / s,
        run / s,
        (oz * rise) / s,
        col,
        l / 2,
        s,
        SKIN.tiles,
        seed,
      );
      this.i.set([n, n + 2, n + 1], this.k);
      this.k += 3;
    }
  }
}

const convex = (p: ArrayLike<number>) => {
  const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const a = i * 2,
      b = ((i + 1) % n) * 2,
      c = ((i + 2) % n) * 2;
    if (
      (p[b]! - p[a]!) * (p[c + 1]! - p[b + 1]!) -
        (p[b + 1]! - p[a + 1]!) * (p[c]! - p[b]!) <
      -0.05
    )
      return false;
  }
  return true;
};
/** Every building of the map as walls and roofs. Walls that a neighbour hides are left out. */
export function buildCity(
  height: (x: number, z: number) => number,
  progress: (f: number) => void = () => {},
): CityMesh {
  const m = cityMap(),
    n = m.bld.length / 3,
    base = new Float32Array(n),
    piles = new Map<number, Pile>();
  for (let i = 0, at = 0; i < n; i++) {
    const c = m.bld[i * 3]!,
      tall = m.tall[i]!,
      kind = m.bld[i * 3 + 2]!,
      seed = (i * 7919) % 997,
      p = new Float32Array(c * 2);
    let low = Infinity,
      x = 0,
      z = 0;
    for (let k = 0; k < c * 2; k++) p[k] = m.corner[at * 2 + k]! / 10;
    for (let k = 0; k < c; k++) {
      low = Math.min(low, height(p[k * 2]!, p[k * 2 + 1]!));
      x += p[k * 2]! / c;
      z += p[k * 2 + 1]! / c;
    }
    base[i] = low;
    const top = low + tall,
      key =
        Math.floor((x + m.size / 2) / TILE) * 64 +
        Math.floor((z + m.size / 2) / TILE);
    let t = piles.get(key);
    if (!t) piles.set(key, (t = new Pile()));
    const drum = c > 12,
      col = THEIRS
        ? THEIR[(CAPITAL ? 0 : FACTORY ? 5 : 10) + (seed % 5)]!
        : ANTARCTICA
          ? drum
            ? HUTS[0]!
            : HUTS[seed % HUTS.length]!
          : SANFRANCISCO && kind !== 2 && kind !== 5 && tall < 16
            ? LADIES[seed % LADIES.length]!
            : kind === 1 && !PARIS
              ? (CAPETOWN ? BOKAAP : OLD)[seed % 7]!
              : kind === 2 || kind === 5
                ? STONE[seed % 3]!
                : PARIS && tall < 34
                  ? LIME[seed % 3]!
                  : CAIRO
                    ? BRICK[seed % 8]!
                    : PLASTER[seed % PLASTER.length]!,
      zinc = PARIS && tall > 9 && tall < 34 && c <= 8 && convex(p),
      clay =
        zinc ||
        (!THEIRS &&
          !SANFRANCISCO &&
          !PARIS &&
          !CAPETOWN &&
          !CAIRO &&
          (kind === 1 || (kind === 2 && tall < 14)) &&
          c <= 8 &&
          convex(p)),
      rim = clay || kind === 4 ? 0 : PARAPET;
    for (let k = 0; k < c; k++) {
      const w = m.wall[at + k]!,
        hide = (w >> 1) / 2;
      if (hide >= tall - 0.3) continue;
      const a = k * 2,
        b = ((k + 1) % c) * 2;
      if (Math.hypot(p[b]! - p[a]!, p[b + 1]! - p[a + 1]!) < 0.05) continue;
      t.wall(
        p[a]!,
        p[a + 1]!,
        p[b]!,
        p[b + 1]!,
        hide ? low + hide - 1 : low - 1.5,
        top + rim,
        low,
        col,
        THEIRS
          ? SKIN.theirs
          : ANTARCTICA
            ? drum
              ? SKIN.plain
              : SKIN.back
            : kind === 1
              ? SKIN.old
              : kind === 2
                ? SKIN.stone
                : kind === 3
                  ? SKIN.glass
                  : kind === 5
                    ? SKIN.rampart
                    : (w & 1 && kind === 0) || kind === 4
                      ? SKIN.front
                      : SKIN.back,
        seed,
      );
    }
    if (clay)
      t.hip(
        p,
        top,
        zinc ? 3.4 : kind === 2 ? 2.4 : 1.7,
        zinc ? ZINC[seed % 3]! : CLAY[seed % 3]!,
        seed,
      );
    else
      t.flat(
        p,
        triangles(p),
        top,
        PARIS ? ZINC[seed % 3]! : ROOF[seed % ROOF.length]!,
        SKIN.terrace,
        seed,
      );
    if (THEIRS) {
      t.flat(p, triangles(p), top + 0.02, col, SKIN.plain, seed);
    } else if (kind === 0 && tall > 12) {
      const s = 1.5 + (seed % 5) * 0.25,
        a = Math.atan2(p[3]! - p[1]!, p[2]! - p[0]!),
        C = Math.cos(a) * s,
        S = Math.sin(a) * s,
        q = [
          x - C + S,
          z - S - C,
          x + C + S,
          z + S - C,
          x + C - S,
          z + S + C,
          x - C - S,
          z - S + C,
        ];
      for (let k = 0; k < 8; k += 2)
        t.wall(
          q[k]!,
          q[k + 1]!,
          q[(k + 2) % 8]!,
          q[(k + 3) % 8]!,
          top,
          top + 2.6,
          top,
          col,
          SKIN.plain,
          seed,
        );
      t.flat(
        q,
        [0, 1, 2, 0, 2, 3],
        top + 2.6,
        ROOF[(seed + 2) % ROOF.length]!,
        SKIN.plain,
        seed,
      );
    } // the head of the stairs
    at += c;
    if (i % 6000 === 0) progress(i / n);
  }
  const tiles: CityTile[] = [];
  for (const [k, t] of piles)
    tiles.push({
      x: (Math.floor(k / 64) + 0.5) * TILE - m.size / 2,
      z: ((k % 64) + 0.5) * TILE - m.size / 2,
      position: t.p.slice(0, t.n * 3),
      normal: t.nor.slice(0, t.n * 4),
      color: t.c.slice(0, t.n * 4),
      facade: t.f.slice(0, t.n * 4),
      index:
        t.n < 65536 ? new Uint16Array(t.i.subarray(0, t.k)) : t.i.slice(0, t.k),
      lo: t.lo,
      hi: t.hi,
    });
  progress(1);
  return {tiles, base};
}
