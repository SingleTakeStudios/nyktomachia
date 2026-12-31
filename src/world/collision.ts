import {clamp} from '../core/math.ts';

export interface Box {
  x: number;
  z: number;
  hw: number;
  hd: number;
  cos: number;
  sin: number;
  y0: number;
  y1: number;
  /** The invisible edge of the map: it stops everyone but aircraft. */ fence?: boolean;
}
export interface Circle {
  x: number;
  z: number;
  r: number;
  y1: number;
}
/** An upright solid with any outline, given as x,z pairs. */
export interface Prism {
  p: Float32Array;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
}
/** How deep people stand in a flood, and vehicles float in it. */
const WAIST = 1.05,
  KEEL = 0.45;
export interface RayHit {
  t: number;
  kind: 'ground' | 'solid';
}

const CELL = 40;
const key = (i: number, j: number) => (i + 512) * 1024 + (j + 512);

/** Static collision: oriented boxes and circles in a spatial hash, plus the heightfield. Vertical prisms are enough for a city. */
export class CollisionWorld {
  private boxes = new Map<number, Box[]>();
  private prisms = new Map<number, Prism[]>();
  private circles = new Map<number, Circle[]>();
  readonly height: (x: number, z: number) => number;
  /** The land itself, without the floors that hang in the air. */
  readonly ground: (x: number, z: number) => number;
  /** How high the water stands. More than 0 is a flood: people wade in it up to the waist, and vehicles float. */
  sea = 0;
  constructor(height: (x: number, z: number) => number, ground = height) {
    this.height = (x, z) => {
      const h = height(x, z);
      return this.sea > WAIST && h > 0.3 && h < this.sea - WAIST
        ? this.sea - WAIST
        : h;
    };
    this.ground = ground;
  }
  /** How much of the gravity is gone, from 0 to 1. */
  light = 0;
  /** What things still weigh. */
  get weight() {
    return 1 - this.light * 0.72;
  }
  /** Whether people can stand on roofs. */
  roofs = false;
  /** What is under the feet of somebody at height `y`: a roof, if there is one just below, or the ground. */
  floor(x: number, z: number, y: number) {
    let h = this.height(x, z);
    if (!this.roofs) return h;
    const k = key(Math.floor(x / CELL), Math.floor(z / CELL)),
      top = y + 0.6;
    for (const b of this.prisms.get(k) ?? [])
      if (
        b.y1 > h &&
        b.y1 <= top &&
        x > b.x0 &&
        x < b.x1 &&
        z > b.z0 &&
        z < b.z1 &&
        contains(b.p, x, z)
      )
        h = b.y1;
    for (const b of this.boxes.get(k) ?? [])
      if (b.y1 > h && b.y1 <= top && !b.fence) {
        const rx = x - b.x,
          rz = z - b.z;
        if (
          Math.abs(rx * b.cos - rz * b.sin) < b.hw &&
          Math.abs(rx * b.sin + rz * b.cos) < b.hd
        )
          h = b.y1;
      }
    return h;
  }
  /** The roof over a point, or the ground where nothing is built. */
  perch(x: number, z: number) {
    return this.roofs ? this.floor(x, z, 1e6) : this.height(x, z);
  }
  /** What carries a vehicle: the ground, or the water once it is deep enough. */
  bed(x: number, z: number) {
    const h = this.height(x, z);
    return this.sea > KEEL ? Math.max(h, this.sea - KEEL) : h;
  }
  /** Metres of water over the ground. */
  depth(x: number, z: number) {
    return Math.max(0, this.sea - this.ground(x, z));
  }

  addBox(
    x: number,
    z: number,
    w: number,
    d: number,
    yaw: number,
    y0: number,
    y1: number,
  ): Box {
    const b: Box = {
      x,
      z,
      hw: w / 2,
      hd: d / 2,
      cos: Math.cos(yaw),
      sin: Math.sin(yaw),
      y0,
      y1,
    };
    const r = Math.hypot(b.hw, b.hd) + 2;
    for (
      let i = Math.floor((x - r) / CELL);
      i <= Math.floor((x + r) / CELL);
      i++
    )
      for (
        let j = Math.floor((z - r) / CELL);
        j <= Math.floor((z + r) / CELL);
        j++
      )
        push(this.boxes, key(i, j), b);
    return b;
  }
  addPrism(p: Float32Array, y0: number, y1: number): Prism {
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      x0 = Math.min(x0, p[i]!);
      x1 = Math.max(x1, p[i]!);
      z0 = Math.min(z0, p[i + 1]!);
      z1 = Math.max(z1, p[i + 1]!);
    }
    const b: Prism = {p, x0, x1, z0, z1, y0, y1};
    for (
      let i = Math.floor((x0 - 2) / CELL);
      i <= Math.floor((x1 + 2) / CELL);
      i++
    )
      for (
        let j = Math.floor((z0 - 2) / CELL);
        j <= Math.floor((z1 + 2) / CELL);
        j++
      )
        push(this.prisms, key(i, j), b);
    return b;
  }
  /** True when a point is inside a building. */
  indoors(x: number, z: number): boolean {
    return (
      this.prisms.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []
    ).some(
      b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && contains(b.p, x, z),
    );
  }
  /** How high the tallest solid within `pad` metres reaches, by its bounding box. -Infinity over open ground. */
  top(x: number, z: number, pad: number): number {
    let y = -Infinity;
    for (
      let i = Math.floor((x - pad) / CELL);
      i <= Math.floor((x + pad) / CELL);
      i++
    )
      for (
        let j = Math.floor((z - pad) / CELL);
        j <= Math.floor((z + pad) / CELL);
        j++
      ) {
        const k = key(i, j);
        for (const b of this.prisms.get(k) ?? [])
          if (
            b.y1 > y &&
            x > b.x0 - pad &&
            x < b.x1 + pad &&
            z > b.z0 - pad &&
            z < b.z1 + pad
          )
            y = b.y1;
        for (const b of this.boxes.get(k) ?? [])
          if (b.y1 > y && !b.fence) {
            const rx = x - b.x,
              rz = z - b.z;
            if (
              Math.abs(rx * b.cos - rz * b.sin) < b.hw + pad &&
              Math.abs(rx * b.sin + rz * b.cos) < b.hd + pad
            )
              y = b.y1;
          }
        for (const c of this.circles.get(k) ?? [])
          if (c.y1 > y && Math.hypot(x - c.x, z - c.z) < c.r + pad) y = c.y1;
      }
    return y;
  }
  addCircle(x: number, z: number, r: number, y1: number): Circle {
    const c: Circle = {x, z, r, y1};
    push(this.circles, key(Math.floor(x / CELL), Math.floor(z / CELL)), c);
    return c;
  }
  removeCircle(c: Circle) {
    const k = key(Math.floor(c.x / CELL), Math.floor(c.z / CELL)),
      list = this.circles.get(k),
      i = list?.indexOf(c) ?? -1;
    if (i < 0) return;
    if (list!.length === 1) this.circles.delete(k);
    else list!.splice(i, 1);
  }

  /** Pushes a vertical cylinder out of solids. Mutates `p`; returns the contact normal and depth, or null. */
  resolve(
    p: {x: number; y: number; z: number},
    r: number,
    tall: number,
    airborne = false,
  ): {nx: number; nz: number; depth: number} | null {
    let hit: {nx: number; nz: number; depth: number} | null = null;
    const ci = Math.floor(p.x / CELL),
      cj = Math.floor(p.z / CELL);
    for (const b of this.boxes.get(key(ci, cj)) ?? []) {
      if (p.y > b.y1 - 0.05 || p.y + tall < b.y0 || (airborne && b.fence))
        continue;
      const rx = p.x - b.x,
        rz = p.z - b.z;
      const lx = rx * b.cos - rz * b.sin,
        lz = rx * b.sin + rz * b.cos;
      const qx = clamp(lx, -b.hw, b.hw),
        qz = clamp(lz, -b.hd, b.hd);
      let dx = lx - qx,
        dz = lz - qz,
        d = Math.hypot(dx, dz),
        depth: number;
      if (d >= r) continue;
      if (d > 1e-5) {
        dx /= d;
        dz /= d;
        depth = r - d;
      } else {
        // centre is inside: leave by the nearest face
        const ex = b.hw - Math.abs(lx),
          ez = b.hd - Math.abs(lz);
        if (ex < ez) {
          dx = Math.sign(lx) || 1;
          dz = 0;
          depth = ex + r;
        } else {
          dx = 0;
          dz = Math.sign(lz) || 1;
          depth = ez + r;
        }
      }
      const nx = dx * b.cos + dz * b.sin,
        nz = -dx * b.sin + dz * b.cos;
      p.x += nx * depth;
      p.z += nz * depth;
      if (!hit || depth > hit.depth) hit = {nx, nz, depth};
    }
    const near = this.prisms.get(key(ci, cj));
    if (near)
      for (let again = 0, moved = true; moved && again < 3; again++) {
        // a corner between two houses can take more than one push
        moved = false;
        for (const b of near) {
          if (
            p.x < b.x0 - r ||
            p.x > b.x1 + r ||
            p.z < b.z0 - r ||
            p.z > b.z1 + r ||
            p.y > b.y1 - 0.05 ||
            p.y + tall < b.y0
          )
            continue;
          let d = Infinity,
            qx = 0,
            qz = 0;
          for (let i = 0, j = b.p.length - 2; i < b.p.length; j = i, i += 2) {
            const ax = b.p[j]!,
              az = b.p[j + 1]!,
              ex = b.p[i]! - ax,
              ez = b.p[i + 1]! - az,
              t = clamp(
                ((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez),
                0,
                1,
              ),
              x = ax + ex * t,
              z = az + ez * t,
              l = Math.hypot(p.x - x, p.z - z);
            if (l < d) {
              d = l;
              qx = x;
              qz = z;
            }
          }
          const inn = contains(b.p, p.x, p.z);
          if (!inn && d >= r) continue;
          const s = inn ? -1 : 1,
            depth = inn ? d + r : r - d,
            l = d || 1,
            nx = ((p.x - qx) / l) * s,
            nz = ((p.z - qz) / l) * s;
          if (depth < 1e-4) continue;
          p.x += nx * depth;
          p.z += nz * depth;
          moved = true;
          if (!hit || depth > hit.depth) hit = {nx, nz, depth};
        }
      }
    for (let i = ci - 1; i <= ci + 1; i++)
      for (let j = cj - 1; j <= cj + 1; j++)
        for (const c of this.circles.get(key(i, j)) ?? []) {
          const dx = p.x - c.x,
            dz = p.z - c.z,
            d = Math.hypot(dx, dz) || 1e-4;
          if (d >= r + c.r || p.y > c.y1) continue;
          const depth = r + c.r - d;
          p.x += (dx / d) * depth;
          p.z += (dz / d) * depth;
          if (!hit || depth > hit.depth) hit = {nx: dx / d, nz: dz / d, depth};
        }
    return hit;
  }

  /** Nearest hit along a ray (unit direction), or null. */
  raycast(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    max: number,
  ): RayHit | null {
    let best = max,
      kind: RayHit['kind'] | null = null;
    const seen = new Set<Box | Prism>();
    for (let t = 0; t <= Math.min(best, max) + CELL; t += CELL * 0.5) {
      const ci = Math.floor((ox + dx * t) / CELL),
        cj = Math.floor((oz + dz * t) / CELL);
      for (const b of this.prisms.get(key(ci, cj)) ?? []) {
        if (seen.has(b)) continue;
        seen.add(b);
        const h = rayPrism(b, ox, oy, oz, dx, dy, dz, best);
        if (h !== null && h < best) {
          best = h;
          kind = 'solid';
        }
      }
      for (const b of this.boxes.get(key(ci, cj)) ?? []) {
        if (seen.has(b)) continue;
        seen.add(b);
        const h = rayBox(b, ox, oy, oz, dx, dy, dz);
        if (h !== null && h < best) {
          best = h;
          kind = 'solid';
        }
      }
    }
    let prev = 0;
    for (let t = 1; t < best + 4; t += clamp(t * 0.04, 1, 8)) {
      const s = Math.min(t, best);
      if (oy + dy * s < this.height(ox + dx * s, oz + dz * s)) {
        let lo = prev,
          hi = s;
        for (let k = 0; k < 7; k++) {
          const m = (lo + hi) / 2;
          if (oy + dy * m < this.height(ox + dx * m, oz + dz * m)) hi = m;
          else lo = m;
        }
        return {t: hi, kind: 'ground'};
      }
      if (s === best) break;
      prev = s;
    }
    return kind ? {t: best, kind} : null;
  }

  clear(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ): boolean {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      l = Math.hypot(dx, dy, dz);
    return (
      l < 0.5 ||
      this.raycast(ax, ay, az, dx / l, dy / l, dz / l, l - 0.3) === null
    );
  }
}

function rayBox(
  b: Box,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
): number | null {
  const rx = ox - b.x,
    rz = oz - b.z;
  const o = [rx * b.cos - rz * b.sin, oy, rx * b.sin + rz * b.cos],
    d = [dx * b.cos - dz * b.sin, dy, dx * b.sin + dz * b.cos];
  const lo = [-b.hw, b.y0, -b.hd],
    hi = [b.hw, b.y1, b.hd];
  let t0 = 0,
    t1 = Infinity;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]!) < 1e-8) {
      if (o[k]! < lo[k]! || o[k]! > hi[k]!) return null;
      continue;
    }
    const a = (lo[k]! - o[k]!) / d[k]!,
      c = (hi[k]! - o[k]!) / d[k]!;
    t0 = Math.max(t0, Math.min(a, c));
    t1 = Math.min(t1, Math.max(a, c));
  }
  return t0 <= t1 ? t0 : null;
}
function contains(p: Float32Array, x: number, z: number): boolean {
  let on = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const az = p[j + 1]!,
      bz = p[i + 1]!;
    if (
      az > z !== bz > z &&
      x < ((p[i]! - p[j]!) * (z - az)) / (bz - az) + p[j]!
    )
      on = !on;
  }
  return on;
}
function rayPrism(
  b: Prism,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  max: number,
): number | null {
  let t0 = 0,
    t1 = max;
  for (const [o, d, lo, hi] of [
    [ox, dx, b.x0, b.x1],
    [oz, dz, b.z0, b.z1],
    [oy, dy, b.y0, b.y1],
  ] as const) {
    if (Math.abs(d) < 1e-8) {
      if (o < lo || o > hi) return null;
      continue;
    }
    const a = (lo - o) / d,
      c = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, c));
    t1 = Math.min(t1, Math.max(a, c));
  }
  if (t0 > t1) return null;
  let best: number | null = null;
  const p = b.p;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ex = p[i]! - p[j]!,
      ez = p[i + 1]! - p[j + 1]!,
      k = dx * ez - dz * ex;
    if (Math.abs(k) < 1e-9) continue;
    const wx = p[j]! - ox,
      wz = p[j + 1]! - oz,
      t = (wx * ez - wz * ex) / k,
      u = (wx * dz - wz * dx) / k;
    if (t < 0 || u < 0 || u > 1 || (best !== null && t >= best)) continue;
    const y = oy + dy * t;
    if (y >= b.y0 && y <= b.y1) best = t;
  }
  if (dy < 0 && oy > b.y1) {
    const t = (b.y1 - oy) / dy;
    if (t < (best ?? max) && contains(p, ox + dx * t, oz + dz * t)) best = t;
  }
  return best;
}
function push<T>(m: Map<number, T[]>, k: number, v: T) {
  const l = m.get(k);
  if (l) l.push(v);
  else m.set(k, [v]);
}
