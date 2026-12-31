import * as THREE from 'three';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from './buildings.ts';

/** A place to build on: metres along and across an axis, turned to face the way the real one does. */
export interface Plot {
  x: number;
  z: number;
  c: number;
  s: number;
  y: number;
}
export const turn = (x: number, z: number, yaw: number, y: number): Plot => ({
  x,
  z,
  c: Math.cos(yaw),
  s: Math.sin(yaw),
  y,
});
export const put = (o: Plot, a: number, b: number): [number, number] => [
  o.x + a * o.c - b * o.s,
  o.z + a * o.s + b * o.c,
];

const CLAY = [150, 72, 44];
/** Builds monuments, drawn from their measurements: columns, steps, beams and gables in marble. */
export class Mason {
  readonly group = new THREE.Group();
  private p: number[] = [];
  private n: number[] = [];
  private f: number[] = [];
  private c: number[] = [];
  private tint: readonly number[] = [190, 190, 190];
  private seed = 7;
  private idx: number[] = [];
  private drums: THREE.Matrix4[] = [];
  private col: CollisionWorld;
  constructor(col: CollisionWorld) {
    this.col = col;
  }
  /** Colour of what follows; a `seed` above 500 lays bands of brick in its masonry. */
  paint(tint: readonly number[], seed = 7) {
    this.tint = tint;
    this.seed = seed;
  }
  private quad(
    v: [number, number, number][],
    n: [number, number, number],
    u: number,
    h: number,
    kind: number,
  ) {
    const k = this.p.length / 3;
    v.forEach((q, i) => {
      this.p.push(...q);
      this.n.push(...n);
      this.f.push(
        (i === 1 || i === 2 ? u : 0) * 10,
        (i > 1 ? h : 0) * 10,
        kind,
        this.seed,
      );
      this.c.push(this.tint[0]!, this.tint[1]!, this.tint[2]!, 255);
    });
    this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** A block centred at (a, b), `w` along the axis and `d` across it. */
  block(
    o: Plot,
    a: number,
    b: number,
    y: number,
    w: number,
    h: number,
    d: number,
    solid = false,
    kind: number = SKIN.marble,
  ) {
    const P = (s: number, t: number, q: number): [number, number, number] => {
        const [x, z] = put(o, a + (s * w) / 2, b + (t * d) / 2);
        return [x, o.y + y + q, z];
      },
      A: [number, number, number] = [o.c, 0, o.s],
      B: [number, number, number] = [-o.s, 0, o.c],
      neg = (v: [number, number, number]): [number, number, number] => [
        -v[0],
        0,
        -v[2],
      ];
    this.quad(
      [P(-1, 1, 0), P(1, 1, 0), P(1, 1, h), P(-1, 1, h)],
      B,
      w,
      h,
      kind,
    );
    this.quad(
      [P(1, -1, 0), P(-1, -1, 0), P(-1, -1, h), P(1, -1, h)],
      neg(B),
      w,
      h,
      kind,
    );
    this.quad(
      [P(1, 1, 0), P(1, -1, 0), P(1, -1, h), P(1, 1, h)],
      A,
      d,
      h,
      kind,
    );
    this.quad(
      [P(-1, -1, 0), P(-1, 1, 0), P(-1, 1, h), P(-1, -1, h)],
      neg(A),
      d,
      h,
      kind,
    );
    this.quad(
      [P(-1, 1, h), P(1, 1, h), P(1, -1, h), P(-1, -1, h)],
      [0, 1, 0],
      w,
      d,
      kind,
    );
    this.quad(
      [P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0)],
      [0, -1, 0],
      w,
      d,
      kind,
    );
    if (solid) {
      const [x, z] = put(o, a, b);
      this.col.addBox(
        x,
        z,
        w,
        d,
        -Math.atan2(o.s, o.c),
        o.y + y - 2,
        o.y + y + h,
      );
    }
  }
  /** A sloping slab: its top runs from height `y0` at `a0` to `y1` at `a1`. `b` is its middle, `d` its width and `t` its thickness. */
  slab(
    o: Plot,
    a0: number,
    y0: number,
    a1: number,
    y1: number,
    b: number,
    d: number,
    t: number,
    kind: number,
  ) {
    const P = (a: number, s: number, y: number): [number, number, number] => {
        const [x, z] = put(o, a, b + (s * d) / 2);
        return [x, o.y + y, z];
      },
      l = Math.hypot(a1 - a0, y1 - y0),
      B: [number, number, number] = [-o.s, 0, o.c],
      k = (y0 - y1) / l,
      r = (a1 - a0) / l,
      up: [number, number, number] = [o.c * k, r, o.s * k];
    this.quad(
      [P(a0, 1, y0), P(a1, 1, y1), P(a1, -1, y1), P(a0, -1, y0)],
      up,
      l,
      d,
      kind,
    );
    this.quad(
      [P(a0, 1, y0 - t), P(a1, 1, y1 - t), P(a1, 1, y1), P(a0, 1, y0)],
      B,
      l,
      t,
      kind,
    );
    this.quad(
      [P(a1, -1, y1 - t), P(a0, -1, y0 - t), P(a0, -1, y0), P(a1, -1, y1)],
      [o.s, 0, -o.c],
      l,
      t,
      kind,
    );
    if (t > 0.4)
      this.quad(
        [
          P(a0, -1, y0 - t),
          P(a1, -1, y1 - t),
          P(a1, 1, y1 - t),
          P(a0, 1, y0 - t),
        ],
        [-up[0], -up[1], -up[2]],
        l,
        d,
        kind,
      );
  }
  /** A gable: a triangle across the axis, `t` thick. */
  gable(o: Plot, a: number, y: number, d: number, h: number, t: number) {
    const P = (s: number, b: number, q: number): [number, number, number] => {
      const [x, z] = put(o, a + (s * t) / 2, b);
      return [x, o.y + y + q, z];
    };
    for (const s of [-1, 1]) {
      const k = this.p.length / 3,
        v = [P(s, -d / 2, 0), P(s, d / 2, 0), P(s, 0, h)];
      v.forEach((q, i) => {
        this.p.push(...q);
        this.n.push(o.c * s, 0, o.s * s);
        this.f.push(i * 20, 0, SKIN.marble, this.seed);
        this.c.push(this.tint[0]!, this.tint[1]!, this.tint[2]!, 255);
      });
      this.idx.push(...(s > 0 ? [k, k + 2, k + 1] : [k, k + 1, k + 2]));
      const l = Math.hypot(d / 2, h),
        e: [number, number, number] = [
          (-o.s * s * h) / l,
          d / 2 / l,
          (o.c * s * h) / l,
        ];
      this.quad(
        s > 0
          ? ([
              P(1, d / 2, 0),
              P(1, 0, h),
              P(-1, 0, h),
              P(-1, d / 2, 0),
            ].reverse() as [number, number, number][])
          : ([
              P(-1, -d / 2, 0),
              P(-1, 0, h),
              P(1, 0, h),
              P(1, -d / 2, 0),
            ].reverse() as [number, number, number][]),
        e,
        l,
        t,
        SKIN.marble,
      );
    }
  }
  roof(o: Plot, a: number, y: number, w: number, d: number, h: number) {
    const was = this.tint;
    if (was[0] !== 190) this.tint = CLAY;
    for (const s of [-1, 1]) {
      const P = (q: number, b: number, z: number): [number, number, number] => {
          const [x, zz] = put(o, a + (q * w) / 2, b);
          return [x, o.y + y + z, zz];
        },
        l = Math.hypot(d / 2, h);
      this.quad(
        s > 0
          ? [P(-1, d / 2, 0), P(1, d / 2, 0), P(1, 0, h), P(-1, 0, h)]
          : [P(1, -d / 2, 0), P(-1, -d / 2, 0), P(-1, 0, h), P(1, 0, h)],
        [(-o.s * s * h) / l, d / 2 / l, (o.c * s * h) / l],
        w,
        l,
        SKIN.tiles,
      );
    }
    this.tint = was;
  }
  column(
    o: Plot,
    a: number,
    b: number,
    y: number,
    r: number,
    h: number,
    broken = 1,
  ) {
    const [x, z] = put(o, a, b);
    this.drums.push(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, o.y + y, z),
        new THREE.Quaternion(),
        new THREE.Vector3(r, h * broken, r),
      ),
    );
    this.col.addCircle(x, z, r * 0.95, o.y + y + h * broken);
    if (broken === 1) this.block(o, a, b, y + h, r * 2.5, r * 0.45, r * 2.5);
  }
  /** A round wall from radius `r0` at the foot to `r1` at the top. With `solid`, nobody walks through it below that height. */
  drum(
    o: Plot,
    a: number,
    b: number,
    y: number,
    r0: number,
    r1: number,
    h: number,
    kind: number,
    solid = 0,
  ) {
    const [x, z] = put(o, a, b),
      N = r0 > 4 ? 48 : 20,
      k = this.p.length / 3,
      l = Math.hypot(h, r0 - r1) || 1;
    if (solid) this.col.addCircle(x, z, Math.max(r0, r1), o.y + solid);
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2,
        C = Math.cos(t),
        S = Math.sin(t);
      for (const [r, q] of [
        [r0, 0],
        [r1, h],
      ] as const) {
        this.p.push(x + C * r, o.y + y + q, z + S * r);
        this.n.push((C * h) / l, (r0 - r1) / l, (S * h) / l);
        this.f.push(t * Math.max(r0, r1) * 10, q * 10, kind, this.seed);
        this.c.push(this.tint[0]!, this.tint[1]!, this.tint[2]!, 255);
      }
    }
    for (let i = 0; i < N; i++) {
      const q = k + i * 2;
      this.idx.push(q + 2, q, q + 1, q + 2, q + 1, q + 3);
    }
  }
  /** A round roof or funnel. Tiles keep their own colour. */
  cone(
    o: Plot,
    a: number,
    b: number,
    y: number,
    r0: number,
    r1: number,
    h: number,
    kind: number,
  ) {
    const was = this.tint;
    if (kind === SKIN.tiles) this.tint = CLAY;
    this.drum(o, a, b, y, r0, r1, h, kind);
    this.tint = was;
  }
  dome(o: Plot, a: number, b: number, y: number, r: number, h: number) {
    for (let i = 0; i < 6; i++) {
      const t0 = ((i / 6) * Math.PI) / 2,
        t1 = (((i + 1) / 6) * Math.PI) / 2;
      this.cone(
        o,
        a,
        b,
        y + Math.sin(t0) * h,
        Math.cos(t0) * r,
        Math.cos(t1) * r,
        (Math.sin(t1) - Math.sin(t0)) * h,
        SKIN.tiles,
      );
    }
  }
  disc(
    o: Plot,
    a: number,
    b: number,
    y: number,
    r: number,
    kind: number,
    under = false,
  ) {
    const [x, z] = put(o, a, b),
      k = this.p.length / 3,
      N = 32;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2,
        C = i === N ? 0 : Math.cos(t) * r,
        S = i === N ? 0 : Math.sin(t) * r;
      this.p.push(x + C, o.y + y, z + S);
      this.n.push(0, under ? -1 : 1, 0);
      this.f.push(C * 10, S * 10, kind, this.seed);
      this.c.push(this.tint[0]!, this.tint[1]!, this.tint[2]!, 255);
    }
    for (let i = 0; i < N; i++) {
      const p = k + i,
        q = k + ((i + 1) % N);
      this.idx.push(...(under ? [k + N, p, q] : [k + N, q, p]));
    }
  }
  /** The wall over an opening `w` wide: a half circle that springs at `y`, filled up to `top`. */
  arch(
    o: Plot,
    a: number,
    w: number,
    y: number,
    top: number,
    d: number,
    n: number,
    kind: number,
  ) {
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * w,
        rise = Math.sqrt(Math.max(0, (w * w) / 4 - u * u));
      this.block(
        o,
        a + u,
        0,
        y + rise,
        w / n + 0.01,
        Math.max(0.1, top - y - rise),
        d,
        false,
        kind,
      );
    }
  }
  /** Four slopes of tiles from an outer rectangle up to an inner one. */
  eaves(
    o: Plot,
    a: number,
    b: number,
    y: number,
    W: number,
    D: number,
    w: number,
    d: number,
    h: number,
  ) {
    const was = this.tint;
    this.tint = CLAY;
    const P = (
      s: number,
      t: number,
      out: boolean,
    ): [number, number, number] => {
      const [x, z] = put(
        o,
        a + (s * (out ? W : w)) / 2,
        b + (t * (out ? D : d)) / 2,
      );
      return [x, o.y + y + (out ? 0 : h), z];
    };
    for (const [s0, t0, s1, t1, A, B, run, len] of [
      [-1, 1, 1, 1, 0, 1, (D - d) / 2, W],
      [1, -1, -1, -1, 0, -1, (D - d) / 2, W],
      [1, 1, 1, -1, 1, 0, (W - w) / 2, D],
      [-1, -1, -1, 1, -1, 0, (W - w) / 2, D],
    ] as const) {
      const l = Math.hypot(run, h) || 1,
        nx = A * o.c - B * o.s,
        nz = A * o.s + B * o.c;
      this.quad(
        [P(s0, t0, true), P(s1, t1, true), P(s1, t1, false), P(s0, t0, false)],
        [(nx * h) / l, run / l, (nz * h) / l],
        len,
        l,
        SKIN.tiles,
      );
    }
    this.tint = was;
  }
  /** Steps, then a ring of columns `na` by `nb`. `gone(i, j)` leaves gaps where time did. */
  temple(
    o: Plot,
    L: number,
    W: number,
    na: number,
    nb: number,
    r: number,
    h: number,
    gone: (i: number, j: number) => number,
  ) {
    for (let k = 0; k < 3; k++)
      this.block(
        o,
        0,
        0,
        -1.2 + k * 0.45 - (k ? 0 : 1.2),
        L + (2 - k) * 1.4 + 1.6,
        0.45 + (k ? 0 : 1.2),
        W + (2 - k) * 1.4 + 1.6,
      );
    const y = 0.15,
      A = (i: number) => (i / (na - 1) - 0.5) * (L - r * 2),
      B = (j: number) => (j / (nb - 1) - 0.5) * (W - r * 2),
      up = (i: number, j: number) => gone(i, j) === 1;
    for (let i = 0; i < na; i++)
      for (let j = 0; j < nb; j++)
        if (i === 0 || j === 0 || i === na - 1 || j === nb - 1) {
          const k = gone(i, j);
          if (k > 0.05) this.column(o, A(i), B(j), y, r, h, k);
        }
    const top = y + h + r * 0.45,
      beam = r * 2.6;
    for (const j of [0, nb - 1])
      for (let i = 0; i < na - 1; i++)
        if (up(i, j) && up(i + 1, j))
          this.block(
            o,
            (A(i) + A(i + 1)) / 2,
            B(j),
            top,
            A(1) - A(0) + 0.02,
            beam,
            r * 1.9,
          );
    for (const i of [0, na - 1])
      for (let j = 0; j < nb - 1; j++)
        if (up(i, j) && up(i, j + 1))
          this.block(
            o,
            A(i),
            (B(j) + B(j + 1)) / 2,
            top,
            r * 1.9,
            beam,
            B(1) - B(0) + r * 1.9,
          );
    return top + beam;
  }
  finish(material: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Uint8BufferAttribute(this.c, 4, true));
    g.setAttribute('facade', new THREE.Float32BufferAttribute(this.f, 4));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    this.group.add(m);
    const d = drum(),
      shafts = new THREE.InstancedMesh(
        d,
        new THREE.MeshStandardMaterial({color: 0xcdbb98, roughness: 0.7}),
        this.drums.length,
      );
    this.drums.forEach((q, i) => shafts.setMatrixAt(i, q));
    shafts.castShadow = shafts.receiveShadow = true;
    shafts.computeBoundingSphere();
    this.group.add(shafts);
    return this.group;
  }
}
/** A fluted column of radius 1 and height 1: narrower at the top, with a swelling and a round capital. */
function drum(): THREE.BufferGeometry {
  const rows: [number, number][] = [
      [0, 1],
      [0.2, 0.985],
      [0.45, 0.94],
      [0.7, 0.87],
      [0.93, 0.79],
      [0.935, 0.84],
      [0.985, 1.2],
      [1, 1.22],
    ],
    N = 40,
    p: number[] = [],
    idx: number[] = [];
  for (const [y, r] of rows)
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2,
        k = y < 0.932 && i % 2 ? 0.93 : 1;
      p.push(Math.cos(a) * r * k, y, Math.sin(a) * r * k);
    }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i,
        b = a + N + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
