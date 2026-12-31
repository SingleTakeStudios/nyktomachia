import {CITY, HALF_WORLD} from '../config.ts';
import {cityMap} from './realcity/map.ts';
import {RURAL_ROADS, TOWNS, cornerOf, townOrigin} from './layout.ts';

export interface RoadNode {
  id: number;
  x: number;
  z: number;
  edges: number[];
}
export interface RoadEdge {
  id: number;
  a: number;
  b: number;
  half: number;
  urban: boolean;
  /** x,z pairs along the centre line, roughly every 10 m. */
  pts: Float32Array;
  len: number;
  /** How far from the middle people walk. */
  kerb: number;
  /** Traffic only runs from `a` to `b`. */ oneway?: boolean;
  /** For people only. */ walk?: boolean;
}

/** x, z, half-width of the road there (0 off-road) and 1 in town. */
export type RoutePoint = [x: number, z: number, half: number, town: number];

/** Street grid + rural roads as one graph: used for terrain carving, rendering, traffic and GPS routing. */
export class RoadNetwork {
  readonly nodes: RoadNode[] = [];
  readonly edges: RoadEdge[] = [];
  private index = new Map<string, number>();

  constructor() {
    if (CITY) {
      this.fromMap();
      return;
    }
    for (const t of TOWNS) {
      const o = townOrigin(t);
      for (let r = 0; r <= t.rows; r++)
        for (let c = 0; c <= t.cols; c++) {
          const x = o.x + c * t.block,
            z = o.z + r * t.block;
          if (c < t.cols)
            this.addEdge(
              [
                [x, z],
                [x + t.block, z],
              ],
              t.roadHalf,
              true,
            );
          if (r < t.rows)
            this.addEdge(
              [
                [x, z],
                [x, z + t.block],
              ],
              t.roadHalf,
              true,
            );
        }
    }
    for (const road of RURAL_ROADS) {
      const ctrl = road.pts.map((p): [number, number] => {
        if (typeof p !== 'string') return p;
        const m = /^@(\w+):(\d+),(\d+)$/.exec(p)!;
        return cornerOf(m[1]!, +m[2]!, +m[3]!);
      });
      this.addCurve(ctrl, road.half);
    }
  }

  /** The real streets of the city. */
  private fromMap() {
    const m = cityMap();
    for (let i = 0; i < m.nodes.length / 2; i++)
      this.nodes.push({
        id: i,
        x: m.nodes[i * 2]! / 10,
        z: m.nodes[i * 2 + 1]! / 10,
        edges: [],
      });
    for (let i = 0, at = 0; i < m.edges.length / 2; i++) {
      const a = m.edges[i * 2]!,
        b = m.edges[i * 2 + 1]!,
        flags = m.shape[i * 4 + 2]!,
        n = m.shape[i * 4 + 3]!,
        pts = new Float32Array(n * 2);
      let len = 0;
      for (let k = 0; k < n * 2; k++) pts[k] = m.line[at++]! / 10;
      for (let k = 2; k < n * 2; k += 2)
        len += Math.hypot(pts[k]! - pts[k - 2]!, pts[k + 1]! - pts[k - 1]!);
      this.edges.push({
        id: i,
        a,
        b,
        half: m.shape[i * 4]! / 20,
        kerb: m.shape[i * 4 + 1]! / 20,
        urban: true,
        pts,
        len,
        oneway: !!(flags & 1),
        walk: !!(flags & 2),
      });
      this.nodes[a]!.edges.push(i);
      if (a !== b) this.nodes[b]!.edges.push(i);
    }
  }
  /** Where a car can go from the far end of the edge it is on; turning round is the last resort. */
  /** The next road from a junction, picked at random: one at least `least` wide from its middle, if there is any. */
  onward(edge: RoadEdge, node: number, least = 0): RoadEdge {
    const all = this.nodes[node]!.edges.map(i => this.edges[i]!).filter(
        e => !e.walk && !(e.oneway && e.a !== node),
      ),
      on = all.filter(e => e !== edge),
      wide = on.filter(e => e.half >= least),
      l = wide.length ? wide : on.length ? on : all;
    return l.length ? l[Math.floor(Math.random() * l.length)]! : edge;
  }

  private node(x: number, z: number): number {
    const key = `${Math.round(x)},${Math.round(z)}`;
    let id = this.index.get(key);
    if (id === undefined) {
      id = this.nodes.length;
      this.nodes.push({id, x, z, edges: []});
      this.index.set(key, id);
    }
    return id;
  }

  /** Catmull-Rom through the control points, split at each one so junctions always share a node. */
  private addCurve(c: [number, number][], half: number) {
    for (let i = 0; i < c.length - 1; i++) {
      const p0 = c[Math.max(0, i - 1)]!,
        p1 = c[i]!,
        p2 = c[i + 1]!,
        p3 = c[Math.min(c.length - 1, i + 2)]!;
      const steps = Math.max(
        2,
        Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 10),
      );
      const pts: [number, number][] = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps,
          t2 = t * t,
          t3 = t2 * t;
        const f = (k: 0 | 1) =>
          0.5 *
          (2 * p1[k] +
            (p2[k] - p0[k]) * t +
            (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
            (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
        pts.push([f(0), f(1)]);
      }
      this.addEdge(pts, half, false);
    }
  }

  private addEdge(line: [number, number][], half: number, urban: boolean) {
    const first = line[0]!,
      last = line[line.length - 1]!;
    const a = this.node(first[0], first[1]),
      b = this.node(last[0], last[1]);
    let len = 0;
    for (let i = 1; i < line.length; i++)
      len += Math.hypot(
        line[i]![0] - line[i - 1]![0],
        line[i]![1] - line[i - 1]![1],
      );
    const id = this.edges.length;
    this.edges.push({
      id,
      a,
      b,
      half,
      kerb: half + 2.1,
      urban,
      pts: new Float32Array(line.flat()),
      len,
    });
    this.nodes[a]!.edges.push(id);
    this.nodes[b]!.edges.push(id);
  }

  other(edge: RoadEdge, node: number) {
    return edge.a === node ? edge.b : edge.a;
  }

  /** Position and unit direction at `s` metres from the `from` end of an edge. */
  sample(
    edge: RoadEdge,
    from: number,
    s: number,
    out: {x: number; z: number; dx: number; dz: number},
  ) {
    const p = edge.pts,
      n = p.length / 2,
      fwd = edge.a === from;
    let left = Math.min(Math.max(s, 0), edge.len);
    for (let i = 0; i < n - 1; i++) {
      const i0 = fwd ? i : n - 1 - i,
        i1 = fwd ? i + 1 : n - 2 - i;
      const ax = p[i0 * 2]!,
        az = p[i0 * 2 + 1]!,
        bx = p[i1 * 2]!,
        bz = p[i1 * 2 + 1]!;
      const l = Math.hypot(bx - ax, bz - az);
      if (left <= l || i === n - 2) {
        const t = Math.min(left / l, 1);
        out.x = ax + (bx - ax) * t;
        out.z = az + (bz - az) * t;
        out.dx = (bx - ax) / l;
        out.dz = (bz - az) / l;
        return out;
      }
      left -= l;
    }
    return out;
  }

  nearestNode(x: number, z: number): RoadNode {
    let best = this.nodes[0]!,
      bd = Infinity;
    for (const n of this.nodes) {
      const d = (n.x - x) ** 2 + (n.z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  }

  /** Closest point on any road; used for respawns and GPS entry points. */
  nearestPoint(
    x: number,
    z: number,
  ): {
    x: number;
    z: number;
    yaw: number;
    edge: RoadEdge;
    dist: number;
    along: number;
  } {
    let best = {
      x: 0,
      z: 0,
      yaw: 0,
      edge: this.edges[0]!,
      dist: Infinity,
      along: 0,
    };
    for (const e of this.around(x, z)) {
      const p = e.pts;
      let run = 0;
      for (let i = 0; i < p.length - 2; i += 2) {
        const ax = p[i]!,
          az = p[i + 1]!,
          dx = p[i + 2]! - ax,
          dz = p[i + 3]! - az;
        const t = Math.min(
          1,
          Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)),
        );
        const px = ax + dx * t,
          pz = az + dz * t,
          d = Math.hypot(px - x, pz - z);
        if (d < best.dist)
          best = {
            x: px,
            z: pz,
            yaw: Math.atan2(dx, dz),
            edge: e,
            dist: d,
            along: run + t * Math.hypot(dx, dz),
          };
        run += Math.hypot(dx, dz);
      }
    }
    return best;
  }

  private cells: Map<number, RoadEdge[]> | null = null;
  /** Edges worth checking near a place: all of them on the island, those within a few streets in the city. */
  private around(x: number, z: number): readonly RoadEdge[] {
    if (!CITY) return this.edges;
    const S = 80,
      key = (i: number, j: number) => (i + 100) * 256 + j + 100;
    if (!this.cells) {
      this.cells = new Map();
      for (const e of this.edges) {
        const seen = new Set<number>();
        for (let i = 0; i < e.pts.length; i += 2)
          seen.add(
            key(Math.floor(e.pts[i]! / S), Math.floor(e.pts[i + 1]! / S)),
          );
        for (const k of seen) {
          const l = this.cells.get(k);
          if (l) l.push(e);
          else this.cells.set(k, [e]);
        }
      }
    }
    const ci = Math.floor(x / S),
      cj = Math.floor(z / S),
      out = new Set<RoadEdge>();
    for (let r = 1; r < 9; r += 2) {
      for (let i = ci - r; i <= ci + r; i++)
        for (let j = cj - r; j <= cj + r; j++)
          for (const e of this.cells.get(key(i, j)) ?? []) out.add(e);
      if (out.size) return [...out];
    }
    return this.edges;
  }

  /** The stretch of an edge between two distances measured from its `a` end, in travel order. */
  private slice(e: RoadEdge, d0: number, d1: number): RoutePoint[] {
    const at = {x: 0, z: 0, dx: 0, dz: 0},
      point = (d: number): RoutePoint => {
        this.sample(e, e.a, d, at);
        return [at.x, at.z, e.half, +e.urban];
      },
      mid: RoutePoint[] = [],
      p = e.pts,
      lo = Math.min(d0, d1) + 1,
      hi = Math.max(d0, d1) - 1;
    for (let i = 0, run = 0; i < p.length; i += 2) {
      if (i) run += Math.hypot(p[i]! - p[i - 2]!, p[i + 1]! - p[i - 1]!);
      if (run > lo && run < hi) mid.push([p[i]!, p[i + 1]!, e.half, +e.urban]);
    }
    return [point(d0), ...(d0 <= d1 ? mid : mid.reverse()), point(d1)];
  }

  /** Closes the streets that something stands in, such as a monument drawn larger than it is: traffic keeps out, and nobody is sent that way unless there is no other. */
  shut(blocked: (x: number, z: number) => boolean) {
    const at = {x: 0, z: 0, dx: 0, dz: 0};
    let n = 0;
    for (const e of this.edges)
      if (!e.walk)
        for (let d = 1; d < e.len; d += 1.5) {
          this.sample(e, e.a, d, at);
          if (
            Math.max(Math.abs(at.x), Math.abs(at.z)) < HALF_WORLD - 10 &&
            blocked(at.x, at.z)
          ) {
            e.walk = true;
            n++;
            break;
          }
        }
    return n;
  }

  /** What a metre of this street costs a driver who enters it at `n`: alleys, footpaths and the wrong way up a one-way street are for when there is nothing better. */
  private toll(e: RoadEdge, n: number) {
    return CITY
      ? (e.walk ? 15 : e.half < 2.4 ? 1.7 : 1) * (e.oneway && e.a !== n ? 3 : 1)
      : 1;
  }

  /** A* over the road graph, following every bend from the nearest point on a road to the nearest point to the goal. With `yaw`, avoids starting with a U-turn. Includes both endpoints. */
  route(
    ax: number,
    az: number,
    bx: number,
    bz: number,
    yaw?: number,
  ): RoutePoint[] {
    const s = this.nearestPoint(ax, az),
      t = this.nearestPoint(bx, bz),
      wrap = (mid: RoutePoint[]): RoutePoint[] => [
        [ax, az, 0, 0],
        ...mid,
        [bx, bz, 0, 0],
      ];
    const facing = yaw === undefined ? 0 : Math.cos(yaw - s.yaw),
      turnA = facing > 0.3 ? 160 : 0,
      turnB = facing < -0.3 ? 160 : 0; // `a` lies behind when we face along the edge
    if (
      s.edge === t.edge &&
      Math.abs(s.along - t.along) <
        160 + (t.along < s.along ? turnA : turnB) * -0.5
    )
      return wrap(this.slice(s.edge, s.along, t.along));
    const GOAL = -1,
      g = new Map<number, number>(),
      from = new Map<number, {edge: RoadEdge; prev: number}>(),
      done = new Set<number>(),
      open: {n: number; f: number}[] = [];
    const h = (n: number) =>
        n === GOAL
          ? 0
          : Math.hypot(this.nodes[n]!.x - t.x, this.nodes[n]!.z - t.z),
      reach = (n: number, cost: number, edge: RoadEdge, prev: number) => {
        if (cost < (g.get(n) ?? Infinity)) {
          g.set(n, cost);
          from.set(n, {edge, prev});
          open.push({n, f: cost + h(n)});
        }
      };
    const START = -2;
    const back = this.toll(s.edge, s.edge.b),
      ahead = this.toll(s.edge, s.edge.a);
    reach(s.edge.a, s.along * back + turnA, s.edge, START);
    reach(s.edge.b, (s.edge.len - s.along) * ahead + turnB, s.edge, START);
    if (s.edge === t.edge)
      reach(
        GOAL,
        Math.abs(s.along - t.along) + (t.along < s.along ? turnA : turnB),
        s.edge,
        START,
      );
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++)
        if (open[i]!.f < open[bi]!.f) bi = i;
      const {n} = open.splice(bi, 1)[0]!;
      if (done.has(n)) continue;
      done.add(n);
      if (n === GOAL) {
        const legs: RoutePoint[][] = [];
        for (let c = GOAL; c !== START;) {
          const {edge: e, prev} = from.get(c)!;
          legs.push(
            this.slice(
              e,
              prev === START ? s.along : prev === e.a ? 0 : e.len,
              c === GOAL ? t.along : c === e.a ? 0 : e.len,
            ),
          );
          c = prev;
        }
        return wrap(legs.reverse().flatMap((l, i) => (i ? l.slice(1) : l)));
      }
      const cost = g.get(n)!;
      if (n === t.edge.a)
        reach(GOAL, cost + t.along * this.toll(t.edge, n), t.edge, n);
      if (n === t.edge.b)
        reach(
          GOAL,
          cost + (t.edge.len - t.along) * this.toll(t.edge, n),
          t.edge,
          n,
        );
      for (const id of this.nodes[n]!.edges) {
        const e = this.edges[id]!;
        reach(this.other(e, n), cost + e.len * this.toll(e, n), e, n);
      }
    }
    return [
      [ax, az, 0, 0],
      [bx, bz, 0, 0],
    ];
  }
}
