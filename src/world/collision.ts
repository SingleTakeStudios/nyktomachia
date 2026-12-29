import { clamp } from '../core/math.ts';

export interface Box { x: number; z: number; hw: number; hd: number; cos: number; sin: number; y0: number; y1: number }
export interface Circle { x: number; z: number; r: number; y1: number }
export interface RayHit { t: number; kind: 'ground' | 'solid' }

const CELL = 40;
const key = (i: number, j: number) => (i + 512) * 1024 + (j + 512);

/** Static collision: oriented boxes and circles in a spatial hash, plus the heightfield. Vertical prisms are enough for a city. */
export class CollisionWorld {
  private boxes = new Map<number, Box[]>();
  private circles = new Map<number, Circle[]>();
  readonly height: (x: number, z: number) => number;
  /** The land itself, without the floors that hang in the air. */
  readonly ground: (x: number, z: number) => number;
  constructor(height: (x: number, z: number) => number, ground = height) { this.height = height; this.ground = ground; }

  addBox(x: number, z: number, w: number, d: number, yaw: number, y0: number, y1: number): Box {
    const b: Box = { x, z, hw: w / 2, hd: d / 2, cos: Math.cos(yaw), sin: Math.sin(yaw), y0, y1 };
    const r = Math.hypot(b.hw, b.hd) + 2;
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) push(this.boxes, key(i, j), b);
    return b;
  }
  addCircle(x: number, z: number, r: number, y1: number): Circle {
    const c: Circle = { x, z, r, y1 };
    push(this.circles, key(Math.floor(x / CELL), Math.floor(z / CELL)), c);
    return c;
  }
  removeCircle(c: Circle) {
    const k = key(Math.floor(c.x / CELL), Math.floor(c.z / CELL)), list = this.circles.get(k), i = list?.indexOf(c) ?? -1; if (i < 0) return;
    if (list!.length === 1) this.circles.delete(k); else list!.splice(i, 1);
  }

  /** Pushes a vertical cylinder out of solids. Mutates `p`; returns the contact normal and depth, or null. */
  resolve(p: { x: number; y: number; z: number }, r: number, tall: number): { nx: number; nz: number; depth: number } | null {
    let hit: { nx: number; nz: number; depth: number } | null = null;
    const ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL);
    for (const b of this.boxes.get(key(ci, cj)) ?? []) {
      if (p.y > b.y1 - 0.05 || p.y + tall < b.y0) continue;
      const rx = p.x - b.x, rz = p.z - b.z;
      const lx = rx * b.cos - rz * b.sin, lz = rx * b.sin + rz * b.cos;
      const qx = clamp(lx, -b.hw, b.hw), qz = clamp(lz, -b.hd, b.hd);
      let dx = lx - qx, dz = lz - qz, d = Math.hypot(dx, dz), depth: number;
      if (d >= r) continue;
      if (d > 1e-5) { dx /= d; dz /= d; depth = r - d; }
      else { // centre is inside: leave by the nearest face
        const ex = b.hw - Math.abs(lx), ez = b.hd - Math.abs(lz);
        if (ex < ez) { dx = Math.sign(lx) || 1; dz = 0; depth = ex + r; } else { dx = 0; dz = Math.sign(lz) || 1; depth = ez + r; }
      }
      const nx = dx * b.cos + dz * b.sin, nz = -dx * b.sin + dz * b.cos;
      p.x += nx * depth; p.z += nz * depth;
      if (!hit || depth > hit.depth) hit = { nx, nz, depth };
    }
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const c of this.circles.get(key(i, j)) ?? []) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1e-4;
      if (d >= r + c.r || p.y > c.y1) continue;
      const depth = r + c.r - d;
      p.x += (dx / d) * depth; p.z += (dz / d) * depth;
      if (!hit || depth > hit.depth) hit = { nx: dx / d, nz: dz / d, depth };
    }
    return hit;
  }

  /** Nearest hit along a ray (unit direction), or null. */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): RayHit | null {
    let best = max, kind: RayHit['kind'] | null = null;
    const seen = new Set<Box>();
    for (let t = 0; t <= Math.min(best, max) + CELL; t += CELL * 0.5) {
      const ci = Math.floor((ox + dx * t) / CELL), cj = Math.floor((oz + dz * t) / CELL);
      for (const b of this.boxes.get(key(ci, cj)) ?? []) {
        if (seen.has(b)) continue;
        seen.add(b);
        const h = rayBox(b, ox, oy, oz, dx, dy, dz);
        if (h !== null && h < best) { best = h; kind = 'solid'; }
      }
    }
    let prev = 0;
    for (let t = 1; t < best + 4; t += clamp(t * 0.04, 1, 8)) {
      const s = Math.min(t, best);
      if (oy + dy * s < this.height(ox + dx * s, oz + dz * s)) {
        let lo = prev, hi = s;
        for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (oy + dy * m < this.height(ox + dx * m, oz + dz * m)) hi = m; else lo = m; }
        return { t: hi, kind: 'ground' };
      }
      if (s === best) break;
      prev = s;
    }
    return kind ? { t: best, kind } : null;
  }

  clear(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz);
    return l < 0.5 || this.raycast(ax, ay, az, dx / l, dy / l, dz / l, l - 0.3) === null;
  }
}

function rayBox(b: Box, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): number | null {
  const rx = ox - b.x, rz = oz - b.z;
  const o = [rx * b.cos - rz * b.sin, oy, rx * b.sin + rz * b.cos], d = [dx * b.cos - dz * b.sin, dy, dx * b.sin + dz * b.cos];
  const lo = [-b.hw, b.y0, -b.hd], hi = [b.hw, b.y1, b.hd];
  let t0 = 0, t1 = Infinity;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]!) < 1e-8) { if (o[k]! < lo[k]! || o[k]! > hi[k]!) return null; continue; }
    const a = (lo[k]! - o[k]!) / d[k]!, c = (hi[k]! - o[k]!) / d[k]!;
    t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
  }
  return t0 <= t1 ? t0 : null;
}
function push<T>(m: Map<number, T[]>, k: number, v: T) { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); }
