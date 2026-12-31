import type {CollisionWorld} from '../collision.ts';
import {SKIN} from './buildings.ts';
import {cityMap} from './map.ts';
import {Mason, put, turn, type Plot} from './mason.ts';

/** Bridges that carry a street over water. The heights of the map know only the bed below, so each brings its own: half its width, whether it stands on piers, and x, z and height along its middle. */
export interface Span {
  half: number;
  piers: boolean;
  pts: [x: number, z: number, y: number][];
  len: number;
}
interface Piece {
  x: number;
  z: number;
  ux: number;
  uz: number;
  l: number;
  y0: number;
  y1: number;
  half: number;
}
const CELL = 32,
  key = (i: number, j: number) => i * 4096 + j;
let of: unknown = null,
  spans: Span[] = [];
const grid = new Map<number, Piece[]>();
/** The bridges of the map that is open. */
export function bridges(): Span[] {
  const m = cityMap();
  if (of === m) return spans;
  of = m;
  grid.clear();
  spans = m.spans.map(([half, piers, ...v]) => {
    const pts: Span['pts'] = [];
    let len = 0;
    for (let i = 0; i < v.length; i += 3) {
      pts.push([v[i]!, v[i + 1]!, v[i + 2]!]);
      if (i) len += Math.hypot(v[i]! - v[i - 3]!, v[i + 1]! - v[i - 2]!);
    }
    return {half: half!, piers: !!piers, pts, len};
  });
  for (const s of spans)
    for (let i = 1; i < s.pts.length; i++) {
      const [ax, az, y0] = s.pts[i - 1]!,
        [bx, bz, y1] = s.pts[i]!,
        l = Math.hypot(bx - ax, bz - az);
      if (l < 0.05) continue;
      const p: Piece = {
          x: ax,
          z: az,
          ux: (bx - ax) / l,
          uz: (bz - az) / l,
          l,
          y0,
          y1,
          half: s.half,
        },
        r = s.half + 2;
      for (
        let a = Math.floor((Math.min(ax, bx) - r) / CELL);
        a <= Math.floor((Math.max(ax, bx) + r) / CELL);
        a++
      )
        for (
          let b = Math.floor((Math.min(az, bz) - r) / CELL);
          b <= Math.floor((Math.max(az, bz) + r) / CELL);
          b++
        ) {
          const k = key(a, b),
            q = grid.get(k);
          if (q) q.push(p);
          else grid.set(k, [p]);
        }
    }
  return spans;
}
/** Height of the bridge at a place, or -Infinity where there is none. */
export function spanHeight(x: number, z: number): number {
  let h = -Infinity;
  const l = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (!l) return h;
  for (const p of l) {
    const dx = x - p.x,
      dz = z - p.z,
      s = dx * p.ux + dz * p.uz;
    if (s < -1.2 || s > p.l + 1.2 || Math.abs(dz * p.ux - dx * p.uz) > p.half)
      continue;
    const t = Math.min(1, Math.max(0, s / p.l));
    h = Math.max(h, p.y0 + (p.y1 - p.y0) * t);
  }
  return h;
}
const ROAD = [46, 47, 50],
  WALK = [150, 147, 140],
  WHITE = [214, 214, 208],
  RAIL = [92, 104, 112],
  P = SKIN.plain;
/** Roadway, pavements, lines, railings, lamps and piers of every bridge. What makes one famous is built beside it. */
export function raiseSpans(
  m: Mason,
  col: CollisionWorld,
  stone: readonly number[] = [168, 160, 146],
): Plot[] {
  return bridges().map(b => {
    let run = 0;
    const first = b.pts[0]!,
      last = b.pts[b.pts.length - 1]!,
      lane = b.half > 9 ? b.half * 0.42 : 0;
    for (let i = 1; i < b.pts.length; i++) {
      const [ax, az, y0] = b.pts[i - 1]!,
        [bx, bz, y1] = b.pts[i]!,
        l = Math.hypot(bx - ax, bz - az);
      if (l < 0.05) continue;
      const o = turn(ax, az, Math.atan2(bz - az, bx - ax), 0),
        y = (y0 + y1) / 2,
        e = 0.12,
        ground = col.ground((ax + bx) / 2, (az + bz) / 2),
        over = y - ground;
      m.paint(ROAD);
      m.slab(o, -e, y0, l + e, y1, 0, b.half * 2, over > 1 ? 1.2 : 0.3, P);
      m.paint(WALK);
      for (const s of [-1, 1])
        m.slab(
          o,
          -e,
          y0 + 0.05,
          l + e,
          y1 + 0.05,
          s * (b.half - 0.9),
          1.8,
          0.05,
          P,
        );
      m.paint(WHITE);
      if (i % 2)
        for (const q of lane ? [-lane, 0, lane] : [0])
          m.slab(
            o,
            1,
            y0 + 0.04,
            l - 1,
            y1 + 0.04,
            q,
            q || !lane ? 0.14 : 0.3,
            0.03,
            P,
          );
      if (over > 1.3)
        for (const s of [-1, 1]) {
          const [rx, rz] = put(o, l / 2, s * b.half),
            inner = spanHeight(rx - o.s * s * 0.8, rz + o.c * s * 0.8);
          if (Math.abs(inner - y) < 1.5) continue; // another bridge right beside it
          m.paint(RAIL);
          m.slab(
            o,
            0,
            y0 + 1.08,
            l,
            y1 + 1.08,
            s * (b.half - 0.1),
            0.12,
            0.09,
            P,
          );
          m.slab(
            o,
            0,
            y0 + 0.6,
            l,
            y1 + 0.6,
            s * (b.half - 0.1),
            0.05,
            0.05,
            P,
          );
          for (let k = 0; k < 4; k++)
            m.block(
              o,
              ((k + 0.5) * l) / 4,
              s * (b.half - 0.1),
              y - 0.1,
              0.07,
              1.2,
              0.07,
              false,
              P,
            );
          col.addBox(
            rx,
            rz,
            l,
            0.5,
            -Math.atan2(o.s, o.c),
            Math.min(y0, y1) - 1.2,
            Math.max(y0, y1) + 1.05,
          );
          if (i % 4 === 2) {
            m.paint([52, 58, 64]);
            m.drum(o, l / 2, s * (b.half - 0.5), y, 0.1, 0.07, 6.4, P);
            m.paint([255, 226, 170]);
            m.block(
              o,
              l / 2,
              s * (b.half - 1.3),
              y + 6.2,
              0.34,
              0.14,
              0.8,
              false,
              P,
            );
          }
        }
      if (over > 1.3 && ground > 1) {
        m.paint(stone);
        m.block(
          o,
          l / 2,
          0,
          ground - 3,
          l + e,
          over + 2.4,
          b.half * 1.9,
          true,
          SKIN.stone,
        );
      } // a ramp on land is solid
      run += l;
      if (b.piers && ground < 0.5 && run > 26 && y > 2) {
        run = 0;
        m.paint(stone);
        m.block(o, l / 2, 0, -14, 2.6, y + 13, b.half * 1.7, false, SKIN.stone);
      }
    }
    return turn(
      first[0],
      first[1],
      Math.atan2(last[1] - first[1], last[0] - first[0]),
      0,
    );
  });
}
