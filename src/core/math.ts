export const TAU = Math.PI * 2;
export const clamp = (v: number, lo: number, hi: number) =>
  v < lo ? lo : v > hi ? hi : v;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent exponential approach: `rate` is roughly "per second". */
export const damp = (a: number, b: number, rate: number, dt: number) =>
  lerp(a, b, 1 - Math.exp(-rate * dt));
export const wrapAngle = (a: number) => {
  a = (a + Math.PI) % TAU;
  return (a < 0 ? a + TAU : a) - Math.PI;
};
export const dampAngle = (a: number, b: number, rate: number, dt: number) =>
  a + wrapAngle(b - a) * (1 - Math.exp(-rate * dt));
export const dist2 = (ax: number, az: number, bx: number, bz: number) =>
  Math.hypot(ax - bx, az - bz);

/** Deterministic PRNG (mulberry32). Everything in the world derives from seeds, so every player gets the same island. */
export class Rng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) {
    return a + (b - a) * this.next();
  }
  int(n: number) {
    return Math.floor(this.next() * n);
  }
  pick<T>(list: readonly T[]): T {
    return list[this.int(list.length)]!;
  }
  chance(p: number) {
    return this.next() < p;
  }
}

export const hash2 = (x: number, y: number, seed = 0) => {
  let h =
    Math.imul(x, 374761393) ^
    Math.imul(y, 668265263) ^
    Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};

/** 2D gradient noise in roughly [-1, 1]. */
export function noise2(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10),
    v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = grad(hash2(xi, yi, seed), xf, yf),
    b = grad(hash2(xi + 1, yi, seed), xf - 1, yf);
  const c = grad(hash2(xi, yi + 1, seed), xf, yf - 1),
    d = grad(hash2(xi + 1, yi + 1, seed), xf - 1, yf - 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.4;
}
function grad(h: number, x: number, y: number) {
  switch (h & 7) {
    case 0:
      return x + y;
    case 1:
      return x - y;
    case 2:
      return y - x;
    case 3:
      return -x - y;
    case 4:
      return x * 1.41;
    case 5:
      return -x * 1.41;
    case 6:
      return y * 1.41;
    default:
      return -y * 1.41;
  }
}
export function fbm(x: number, y: number, octaves: number, seed = 0): number {
  let sum = 0,
    amp = 0.5,
    f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += noise2(x * f, y * f, seed + i) * amp;
    f *= 2.03;
    amp *= 0.5;
  }
  return sum;
}
