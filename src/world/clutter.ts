import {hash2, Rng} from '../core/math.ts';
import {
  ANTARCTICA,
  CAIRO,
  CITY,
  ISTANBUL,
  MOSCOW,
  MUMBAI,
  PARTY,
  TBILISI,
  THEIRS,
} from '../config.ts';
import type {PropSpot} from './city.ts';
import type {CollisionWorld} from './collision.ts';
import type {RoadNetwork} from './roads.ts';

const STEP = 46,
  LIMIT = 2600;
/** Larger things: half their width along the street, half their depth, how high they are, and how much of the pavement's length one of them serves. */
interface Large {
  kind: string;
  w: number;
  d: number;
  h: number;
  every: number;
}
const LARGE: readonly Large[] = ANTARCTICA
  ? []
  : [
      {kind: 'shelter', w: 2.75, d: 0.98, h: 2.8, every: 620},
      ...(MOSCOW || TBILISI
        ? [{kind: 'kiosk', w: 1.75, d: 1.9, h: 2.7, every: 520}]
        : []),
      ...(ISTANBUL || CAIRO || MUMBAI
        ? [{kind: 'stall', w: 1.85, d: 1.05, h: 2, every: 260}]
        : []),
    ];
/** What stands about on the pavements of a real city: bins, hydrants, rubbish that nobody collects any more, and now and then some roadworks. Always the same things in the same places. */
export function clutter(
  roads: RoadNetwork,
  col: CollisionWorld,
  props: readonly PropSpot[],
): PropSpot[] {
  const out: PropSpot[] = [];
  if (!CITY || THEIRS || PARTY) return out;
  const open = room(props);
  for (const e of roads.edges) {
    if (e.walk || !e.urban || e.len < 30 || e.kerb < e.half + 0.9) continue;
    const rng = new Rng(hash2(e.id, 11, 7)),
      at = {x: 0, z: 0, dx: 0, dz: 0};
    for (
      let s = rng.range(10, STEP);
      s < e.len - 10 && out.length < LIMIT;
      s += rng.range(STEP * 0.6, STEP * 1.6)
    ) {
      roads.sample(e, e.a, s, at);
      const side = rng.chance(0.5) ? 1 : -1,
        nx = at.dz * side,
        nz = -at.dx * side,
        yaw = Math.atan2(-nx, -nz),
        roll = rng.next(),
        gap = e.half + 0.55;
      const put = (
        kind: string,
        along: number,
        off: number,
        turn = 0,
        scale = 1,
      ) => {
        const x = at.x + nx * off + at.dx * along,
          z = at.z + nz * off + at.dz * along;
        if (
          Math.abs(col.height(x, z) - col.ground(x, z)) < 0.05 &&
          !col.resolve({x, y: col.ground(x, z) + 0.3, z}, 0.35, 1)
        )
          out.push({kind, x, z, yaw: yaw + turn, scale});
      };
      if (
        !ANTARCTICA &&
        e.kerb > e.half + 1.6 &&
        rng.chance(0.2) &&
        open(at.x + nx * gap, at.z + nz * gap, 1.3)
      )
        put('bench', 0, gap + 0.1);
      else if (roll < 0.34) put('bin', 0, gap);
      else if (roll < 0.52) put('hydrant', 0, gap);
      else if (roll < 0.8) {
        const n = 2 + rng.int(3);
        for (let i = 0; i < n; i++)
          put(
            rng.chance(0.3)
              ? 'crate'
              : rng.chance(0.5)
                ? 'trashbag'
                : 'trashbag2',
            i * 0.62,
            gap + rng.range(-0.05, 0.2),
            rng.range(0, 6.28),
            rng.range(0.85, 1.15),
          );
      } else if (roll < 0.9) {
        put('barrel', 0, gap);
        if (rng.chance(0.5)) put('barrel', 0.85, gap, 1);
      } else {
        put(rng.chance(0.5) ? 'plastic_barrier' : 'block', 0, gap + 0.15);
        put('cone', 1.6, gap - 0.1);
        put('cone', -1.6, gap - 0.1);
      }
    }
    for (const [n, q] of LARGE.entries()) {
      const r = new Rng(hash2(e.id, 23 + n, 7));
      if (e.len < 60 || !r.chance(Math.min(1, e.len / q.every))) continue;
      roads.sample(e, e.a, r.range(24, e.len - 24), at);
      const side = r.chance(0.5) ? 1 : -1,
        nx = at.dz * side,
        nz = -at.dx * side;
      for (const off of [e.half + 0.4 + q.d, e.kerb + 0.8 + q.d]) {
        // at the kerb if people still get past behind it, or else beyond them
        if (off < e.kerb && off + q.d + 0.5 > e.kerb) continue;
        const x = at.x + nx * off,
          z = at.z + nz * off,
          y = col.ground(x, z),
          free = [-1, 0, 1].every(a =>
            [-1, 0, 1].every(b => {
              const px = x + at.dx * a * q.w + nx * b * q.d,
                pz = z + at.dz * a * q.w + nz * b * q.d;
              return (
                Math.abs(col.ground(px, pz) - y) < 0.25 &&
                Math.abs(col.height(px, pz) - col.ground(px, pz)) < 0.05 &&
                !col.resolve({x: px, y: y + 0.4, z: pz}, 0.45, 2) &&
                clear(roads, px, pz)
              );
            }),
          );
        if (
          !free ||
          !open(x, z, q.w + 0.5) ||
          out.some(o => Math.hypot(o.x - x, o.z - z) < q.w + 1.2)
        )
          continue;
        const yaw = Math.atan2(-nx, -nz);
        out.push({kind: q.kind, x, z, yaw, scale: 1});
        solid(col, q, x, z, yaw, y);
        break;
      }
    }
  }
  return out;
}
/** One can stand under the roof of a shelter; the others are solid. */
function solid(
  col: CollisionWorld,
  q: Large,
  x: number,
  z: number,
  yaw: number,
  y: number,
) {
  const back = q.kind === 'shelter' ? q.d - 0.15 : 0;
  col.addBox(
    x - Math.sin(yaw) * back,
    z - Math.cos(yaw) * back,
    q.w * 2,
    back ? 0.2 : q.d * 2,
    yaw,
    y - 1,
    y + q.h,
  );
}
/** Tells whether no tree and no lamp stands within `r` metres, for `r` up to four. */
function room(props: readonly PropSpot[]) {
  const cells = new Map<string, PropSpot[]>(),
    key = (x: number, z: number) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
  for (const p of props) {
    const k = key(p.x, p.z),
      l = cells.get(k);
    if (l) l.push(p);
    else cells.set(k, [p]);
  }
  return (x: number, z: number, r: number) =>
    [-4, 0, 4].every(a =>
      [-4, 0, 4].every(
        b =>
          !cells
            .get(key(x + a, z + b))
            ?.some(p => Math.hypot(p.x - x, p.z - z) < r),
      ),
    );
}
const clear = (roads: RoadNetwork, x: number, z: number) => {
  const n = roads.nearestPoint(x, z);
  return n.edge.walk || n.dist > n.edge.half + 0.2;
};
