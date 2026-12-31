import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {cityMap} from '../realcity/map.ts';
import {SLIP, STEPS} from './layout.ts';

const P = SKIN.plain,
  T = SKIN.theirs,
  SHELL = [196, 204, 196],
  SEA = [72, 118, 122],
  SAND = [206, 184, 150],
  RUST = [132, 82, 62],
  SOOT = [58, 50, 54],
  BONE = [218, 210, 220],
  VIOLET = [104, 92, 142];
type Glow = [x: number, y: number, z: number, r: number, warm: boolean];
/** A dome in their manner: rings that lean in. */
function shell(
  m: Mason,
  o: Plot,
  a: number,
  b: number,
  y: number,
  r: number,
  h: number,
  col: number[],
  solid = 0,
) {
  m.paint(col);
  let y0 = y;
  for (let i = 0; i < 8; i++) {
    const p = ((i / 8) * Math.PI) / 2,
      q = (((i + 1) / 8) * Math.PI) / 2,
      d = h * (Math.sin(q) - Math.sin(p));
    m.drum(
      o,
      a,
      b,
      y0,
      r * Math.cos(p),
      Math.max(0.05, r * Math.cos(q)),
      d,
      T,
      i ? 0 : solid,
    );
    y0 += d;
  }
}
function lamps(list: Glow[]): THREE.Group {
  const g = new THREE.Group();
  for (const warm of [true, false]) {
    const l = list.filter(q => q[4] === warm),
      n = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(1, 2),
        new THREE.MeshBasicMaterial({
          color: warm
            ? new THREE.Color(2.6, 1.35, 0.5)
            : new THREE.Color(0.5, 2.1, 1.9),
        }),
        l.length,
      ),
      k = new THREE.Matrix4();
    l.forEach(([x, y, z, r], i) =>
      n.setMatrixAt(i, k.makeScale(r, r * 1.25, r).setPosition(x, y, z)),
    );
    n.computeBoundingSphere();
    g.add(n);
  }
  return g;
}
/** What grows here: a thin stem, and at the end of every branch something that shines when it gets dark. */
function garden(
  m: Mason,
  col: CollisionWorld,
  glow: Glow[],
  stem: number[],
  every: number,
) {
  const c = cityMap(),
    n = c.edges.length ? 2600 : 0;
  let s = 17;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i += every) {
    const x = (rnd() - 0.5) * 4600,
      z = (rnd() - 0.5) * 4600,
      y = col.ground(x, z),
      h = 4 + rnd() * 5;
    if (
      y < 1 ||
      col.indoors(x, z) ||
      !col.clear(x - 4, y + 1.5, z, x + 4, y + 1.5, z) ||
      !col.clear(x, y + 1.5, z - 4, x, y + 1.5, z + 4) ||
      Math.hypot(x, z) < 380
    )
      continue;
    const o = turn(x, z, rnd() * 6.28, y);
    m.paint(stem);
    m.drum(o, 0, 0, -0.5, 0.28, 0.1, h, P);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + rnd(),
        r = 1 + rnd() * 1.4;
      m.slab(
        turn(x, z, a, y),
        0,
        h * 0.55 + k,
        r,
        h * 0.8 + k * 0.8,
        0,
        0.12,
        0.12,
        P,
      );
      glow.push([
        x + Math.cos(a) * r,
        y + h * 0.8 + k * 0.8 + 0.3,
        z + Math.sin(a) * r,
        0.28 + rnd() * 0.3,
        rnd() < 0.6,
      ]);
    }
  }
}
const done = (m: Mason, material: THREE.Material, glow: Glow[]) => {
  const g = m.finish(material);
  g.add(lamps(glow));
  return g;
};

/** Boats like halves of shells, a tower that hums when the wind is right, and arches from quay to quay. */
export function raiseHarbour(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    glow: Glow[] = [],
    at = (x: number, z: number, yaw = 0, y = col.ground(x, z)) =>
      turn(x, z, yaw, y);
  for (let i = 0; i < 26; i++) {
    const a = -1.45 + (i / 25) * 2.9,
      r = 560 - (i % 3) * 46,
      x = Math.sin(a) * r,
      z = 900 - Math.cos(a) * r,
      o = at(x, z, a + 0.4 * (i % 3), 0.2);
    m.paint(i % 4 ? SEA : SAND);
    m.drum(o, 0, 0, -1.4, 5, 8.5, 3, P, 2);
    m.drum(o, 0, 0, 1.6, 7.9, 7.9, 0.2, P);
    m.paint(SAND);
    m.drum(o, 0, 0, 1, 0.35, 0.15, 15, P);
    m.paint(BONE);
    for (let k = 0; k < 5; k++)
      m.slab(
        o,
        0.3,
        14 - k * 2.4,
        5.6 - k * 0.3,
        11.6 - k * 2,
        (k % 2 ? 1 : -1) * k * 0.5,
        2.3,
        0.08,
        P,
      );
    glow.push([x, 16.6, z, 0.5, true]);
  }
  const tower = at(-470, 330);
  m.paint(SHELL);
  for (let i = 0; i < 9; i++)
    m.drum(
      tower,
      0,
      0,
      -1 + i * 9,
      13 - i * 1.1,
      11.6 - i * 1.1,
      8.2,
      T,
      i ? 0 : 60,
    );
  shell(m, tower, 0, 0, 80, 6, 9, SEA);
  for (let i = 0; i < 9; i++)
    glow.push([
      -470 + Math.cos(i * 0.7) * (13.4 - i * 1.1),
      tower.y + 7.6 + i * 9,
      330 + Math.sin(i * 0.7) * (13.4 - i * 1.1),
      0.8,
      i % 2 === 0,
    ]);
  for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) {
    const o = at(Math.sin(a) * 596, 900 - Math.cos(a) * 596, a, 0);
    m.paint(SAND);
    for (let i = 0; i < 18; i++) {
      const p = (i / 18) * Math.PI,
        q = ((i + 1) / 18) * Math.PI;
      m.slab(
        o,
        -Math.cos(p) * 30,
        Math.sin(p) * 24,
        -Math.cos(q) * 30,
        Math.sin(q) * 24,
        0,
        4,
        2.2,
        T,
      );
    }
    glow.push([o.x, 27, o.z, 1.3, true]);
  }
  garden(m, col, glow, [70, 92, 84], 3);
  return done(m, material, glow);
}
/** The unfinished ship, for the scene in which it falls. */
export const slipway = {
  hull: null as THREE.Object3D | null,
  show(on: boolean) {
    if (this.hull) {
      this.hull.visible = on;
      if (on) this.sink(0);
    }
  },
  sink(k: number) {
    if (this.hull) {
      this.hull.position.y = -k * 74;
      this.hull.rotation.z = k * 0.09;
    }
  },
};
/** The last ship, still only ribs, between two cranes as tall as a cathedral; and three furnaces' worth of chimneys. */
export function raiseFactory(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    ribs = new Mason(col),
    glow: Glow[] = [],
    lit: Glow[] = [],
    y = col.ground(0, 0),
    R = SLIP.r,
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2,
      o = turn(0, 0, a, y);
    ribs.paint(i % 2 ? SOOT : [96, 84, 104]);
    let p: [number, number] = [34, 118];
    for (let k = 1; k <= 9; k++) {
      const t = k / 9,
        q: [number, number] = [
          34 + (R - 34) * Math.sin(t * Math.PI * 0.5),
          118 - 74 * t ** 2.2,
        ];
      ribs.slab(o, p[0], p[1], q[0], q[1], 0, 2.6, 4.5, P);
      p = q;
    }
    p = [R, 44];
    for (let k = 1; k <= 5; k++) {
      const t = k / 5,
        q: [number, number] = [R - (R - 120) * t, 44 - 14 * Math.sin(t * 1.5)];
      ribs.slab(o, q[0], q[1], p[0], p[1], 0, 2, 3, P);
      p = q;
    }
    ribs.paint(RUST);
    if (i % 3 === 0) ribs.block(o, R - 8, 0, -1, 4, 44, 4, true, P);
    lit.push([
      Math.cos(a) * (R + 2),
      y + 45,
      Math.sin(a) * (R + 2),
      1.6,
      i % 2 === 0,
    ]);
  }
  for (let i = 0; i < 9; i++)
    if (i % 4 !== 2) {
      const a = 0.4 + i * 0.262,
        o = turn(0, 0, a, y);
      ribs.paint([74, 62, 88]);
      for (let b = -26; b <= 26; b += 13)
        ribs.slab(o, 130, 101 - Math.abs(b) * 0.1, 205, 66, b, 12.6, 0.8, P);
    }
  ribs.paint([86, 76, 96]);
  ribs.drum(turn(0, 0, 0, y), 0, 0, 108, 36, 30, 14, T);
  for (const s of [-1, 1]) {
    const o = at(s * 292, 0);
    m.paint(RUST);
    for (const [a, b] of [
      [-14, -14],
      [-14, 14],
      [14, -14],
      [14, 14],
    ] as const)
      m.block(o, a, b, -1, 4, 172, 4, true, P);
    for (let k = 0; k < 8; k++)
      m.block(o, 0, 0, 14 + k * 21, 32, 2, 32, false, P);
    m.block(o, -s * 96, 0, 168, 250, 7, 9, false, P);
    m.paint(SOOT);
    m.block(o, -s * 150, 0, 122, 0.6, 46, 0.6, false, P);
    m.block(o, -s * 150, 0, 112, 26, 10, 3, false, P);
    for (let k = 0; k < 6; k++)
      glow.push([s * 292 - s * (k * 38), o.y + 177, 0, 1, true]);
  }
  for (const [cx, cz] of [
    [-945, 910],
    [945, 910],
    [-945, -910],
  ] as const)
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.78,
        o = at(cx + Math.cos(a) * 62, cz + Math.sin(a) * 62);
      m.paint(i % 2 ? RUST : SOOT);
      m.drum(o, 0, 0, -1, 7, 4.2, 74 + i * 9, T, 60);
      glow.push([o.x, o.y + 74 + i * 9, o.z, 3.4, true]);
    }
  garden(m, col, glow, SOOT, 9);
  const g = done(m, material, glow);
  slipway.hull = done(ribs, material, lit);
  g.add(slipway.hull);
  return g;
}
/** Seven rings of steps up to a hall without doors, two arches for two suns, and a street of columns with nobody's name on them. */
export function raiseCapital(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    glow: Glow[] = [],
    y = col.ground(0, 0),
    o = turn(0, 0, 0, y),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26,
      x = Math.cos(a) * 60,
      z = Math.sin(a) * 60,
      p = turn(x, z, a, y);
    m.paint(BONE);
    m.drum(p, 0, 0, -3, 4.2, 2.6, 60, T, 50);
    m.slab(p, -1, 56, -30, 86, 0, 3.4, 3, P);
    glow.push([x, y + 60, z, 1.5, i % 2 === 0]);
  }
  shell(m, o, 0, 0, 82, 36, 40, VIOLET);
  m.paint(BONE);
  m.drum(o, 0, 0, 78, 38, 38, 4, T);
  m.drum(o, 0, 0, 121, 2.4, 0.4, 46, P);
  glow.push([0, y + 168, 0, 3, false]);
  for (const [r, z] of [
    [52, -96],
    [34, -128],
  ] as const) {
    const q = turn(0, z, 0, y - 8);
    m.paint(BONE);
    for (let i = 0; i < 28; i++) {
      const p = (i / 28) * Math.PI,
        e = ((i + 1) / 28) * Math.PI;
      m.slab(
        q,
        -Math.cos(p) * r,
        Math.sin(p) * r * 2.3,
        -Math.cos(e) * r,
        Math.sin(e) * r * 2.3,
        0,
        6,
        5,
        T,
      );
    }
    glow.push([0, y - 8 + r * 2.3, z, 2.6, r > 40]);
  }
  for (let d = STEPS.top + 16; d < STEPS.foot + 110; d += 26)
    for (const s of [-1, 1]) {
      const q = at(s * 17, d);
      m.paint(BONE);
      m.drum(q, 0, 0, -1.5, 1.7, 1.2, 15, T, 13);
      m.paint(VIOLET);
      m.block(q, 0, 0, 13.4, 3.4, 1, 3.4, false, P);
      glow.push([q.x, q.y + 15.6, q.z, 0.9, s > 0]);
    }
  m.paint(VIOLET);
  m.block(at(0, 0), 0, 6, -1, 9, 2, 5, true, T);
  m.paint(BONE);
  m.block(at(0, 0), 0, 3.4, 1, 5, 9.5, 0.7, true, T);
  for (const s of [-1, 1])
    m.block(at(0, 0), s * 2.6, 4.7, 1, 0.7, 1.5, 2.6, true, P);
  garden(m, col, glow, [120, 108, 150], 4);
  return done(m, material, glow);
}
