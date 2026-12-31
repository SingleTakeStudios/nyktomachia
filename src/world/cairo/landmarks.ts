import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';

const P = SKIN.plain,
  ST = SKIN.quay,
  LIME = [236, 210, 164],
  DUSK = [214, 186, 140],
  CASING = [250, 240, 214],
  DARK = [40, 34, 30],
  MUD = [170, 128, 88],
  WHITE = [238, 232, 218];

/** What no map can draw in Giza: three mountains made by hand, their small neighbours, and somebody with paws who has seen everything. */
export function raiseCairo(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    low = (x: number, z: number, r: number) =>
      Math.min(
        ...[
          [0, 0],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ].map(([a, b]) => col.ground(x + a! * r, z + b! * r)),
      ),
    at = (x: number, z: number, r = 0, yaw = 0) =>
      turn(x, z, yaw, low(x, z, r));
  pyramid(m, at(-1311, 387, 115), 230, 139, 0);
  pyramid(m, at(-1711, 765, 107), 215, 137, 0.74);
  pyramid(m, at(-1887, 1149, 52), 104, 65, 0);
  for (const [x, z, w, h] of [
    [-1904, 1258, 36, 24],
    [-1952, 1263, 32, 21],
    [-1850, 1262, 40, 28],
    [-1158, 330, 44, 27],
    [-1158, 385, 46, 28],
  ] as const)
    pyramid(m, at(x, z, w / 2), w, h, 0);
  door(m, turn(-1311, 387 - 114, Math.PI / 2, low(-1311, 387, 115)));
  temple(m, at(-929, 878, 14));
  for (const [x, z] of [
    [-760, 640],
    [-742, 1010],
    [-790, 1130],
    [-520, 980],
  ] as const)
    if (!col.indoors(x, z)) doves(m, at(x, z));
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 6; k++) {
      const x = -1795 + i * 38 + (k % 2) * 6,
        z = 190 + k * 46 + Math.sin(i * 3 + k) * 5;
      if (z > 610 || Math.hypot(x + 1500, z - 900) < 30) continue;
      mastaba(
        m,
        at(x, z, 8),
        20 + ((i * 7 + k * 3) % 5) * 1.6,
        11 + ((i + k) % 3) * 1.5,
        2.6 + ((i * 5 + k) % 4) * 0.5,
      );
    }
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 4; k++)
      mastaba(
        m,
        at(-1095 + i * 34, 215 + k * 34, 8),
        18,
        11,
        2.8 + ((i + k) % 3) * 0.6,
      );
  const g = m.finish(material);
  g.add(sphinx(col, low(-998, 856, 12)));
  return g;
}
/** Course upon course, each as high as a table, and the top still wearing what the others lost. */
function pyramid(m: Mason, o: Plot, w: number, h: number, smooth: number) {
  const n = Math.round(h / 1.15),
    s = h / n;
  for (let i = 0; i < n; i++) {
    const k = 1 - i / n,
      a = w * k;
    m.paint(smooth && i / n > smooth ? CASING : i % 7 === 3 ? DUSK : LIME, 7);
    m.block(o, 0, 0, i ? i * s : -6, a, i ? s : 6 + s, a, false, ST);
  }
  const c = Math.round(h / 4.5);
  for (let i = 0; i < c; i++) {
    m.paint(LIME);
    const a = w * (1 - (i + 0.35) / c);
    if (a > 1)
      m.block(
        o,
        0,
        0,
        i ? (i * h) / c : -6,
        a * 0.96,
        i ? h / c : 6 + h / c,
        a * 0.96,
        true,
        ST,
      );
  }
}
/** The court lies round its king in streets, as if somebody might still call. */
function mastaba(m: Mason, o: Plot, w: number, d: number, h: number) {
  m.paint(DUSK);
  m.block(o, 0, 0, -3, w, 3 + h * 0.6, d, true, ST);
  m.paint(LIME);
  m.block(o, 0, 0, h * 0.6, w - 1, h * 0.4, d - 1, false, ST);
  m.paint(DARK);
  m.block(o, w * 0.2, d / 2, 0, 1, 1.7, 0.1, false, P);
}
/** Two pairs of slabs that lean on each other, and what was dug by those who could not find it. */
function door(m: Mason, o: Plot) {
  m.paint(DUSK);
  for (const s of [-1, 1]) {
    m.slab(turn(o.x, o.z, 0, o.y), s * 5, 17, 0, 21.5, 14, 6, 1.6, ST);
    m.slab(turn(o.x, o.z, 0, o.y), s * 4, 15.4, 0, 19, 13.5, 6, 1.4, ST);
  }
  m.paint(DARK);
  m.block(turn(o.x, o.z, 0, o.y), 0, 11.6, 14.2, 2.4, 2.8, 3, false, P);
}
function temple(m: Mason, o: Plot) {
  m.paint(DUSK);
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1])
      m.block(
        o,
        -16 + i * 6.4,
        s * 12,
        -1,
        2.2,
        5.4 + (i % 3) * 0.7,
        2.2,
        true,
        ST,
      );
  for (const s of [-1, 1]) m.block(o, 0, s * 17, -1, 40, 4.4, 2.4, true, ST);
}
/** Houses for pigeons are taller here than houses for people. */
function doves(m: Mason, o: Plot) {
  m.paint(MUD);
  m.cone(o, 0, 0, -1, 2.6, 1.3, 13, P);
  m.drum(o, 0, 0, -1, 2.6, 2.2, 3, P, 12);
  m.paint(WHITE);
  for (let i = 0; i < 5; i++)
    m.drum(o, 0, 0, 3 + i * 1.8, 2.15 - i * 0.2, 2.1 - i * 0.2, 0.25, P);
  m.paint(DARK);
  for (let i = 0; i < 24; i++) {
    const e = turn(o.x, o.z, i * 0.785 + Math.floor(i / 8) * 0.39, o.y);
    m.block(
      e,
      2.05 - Math.floor(i / 8) * 0.3,
      0,
      4 + Math.floor(i / 8) * 2.6,
      0.2,
      0.35,
      0.35,
      false,
      P,
    );
  }
}
/** Seventy-three metres of patience, looking east since before there was a word for it. */
function sphinx(col: CollisionWorld, y: number): THREE.Mesh {
  const C = new THREE.Color(),
    parts: THREE.BufferGeometry[] = [],
    add = (g: THREE.BufferGeometry, c: number, layers = true) => {
      const o = g.index ? g.toNonIndexed() : g,
        p = o.attributes.position!,
        l = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        C.set(c);
        if (layers)
          C.multiplyScalar(
            0.86 +
              0.14 * Math.sin(p.getY(i) * 3.4 + Math.sin(p.getX(i) * 0.2)) +
              0.04 * Math.sin(p.getX(i) * 7 + p.getZ(i) * 5),
          );
        l.set([C.r, C.g, C.b], i * 3);
      }
      o.setAttribute('color', new THREE.BufferAttribute(l, 3));
      o.deleteAttribute('uv');
      parts.push(o);
    },
    ball = (
      rx: number,
      ry: number,
      rz: number,
      x: number,
      h: number,
      z: number,
      tilt = 0,
    ) =>
      new THREE.SphereGeometry(1, 40, 28)
        .scale(rx, ry, rz)
        .rotateZ(tilt)
        .translate(x, h, z),
    box = (w: number, h: number, d: number, x: number, q: number, z: number) =>
      new THREE.BoxGeometry(w, h, d, 12, 8, 6).translate(x, q, z);
  const S = 0xe0cca4;
  add(ball(28, 6.6, 6.2, -8, 6, 0), S);
  add(box(44, 8, 9, -8, 3.4, 0), S);
  add(ball(9, 6.6, 7.6, -28, 5.6, 0), S);
  add(ball(6.5, 9, 5.6, 16, 8, 0, -0.2), S);
  for (const s of [-1, 1]) {
    add(box(19, 2.8, 3.4, 28, 1.2, s * 5), 0xd8c298);
    add(ball(3, 1.9, 2, 37.4, 1.4, s * 5), 0xd8c298);
    add(box(13, 2.6, 3, -22, 1.2, s * 8), 0xd8c298);
  }
  add(new THREE.CylinderGeometry(2.7, 3.7, 5, 28).translate(17.6, 13, 0), S);
  add(ball(3, 3.9, 2.9, 18.8, 17.2, 0), 0xe6d2aa);
  add(ball(3.5, 3.4, 4.2, 17.4, 18.3, 0), 0xd4bc90);
  for (const s of [-1, 1]) {
    const w = new THREE.CylinderGeometry(1.1, 3.1, 7.4, 20)
      .scale(0.75, 1, 1)
      .rotateX(s * -0.28)
      .translate(17, 14.6, s * 3.9);
    add(w, 0xd4bc90);
    add(ball(0.5, 0.34, 0.62, 21.4, 17.7, s * 1.15), 0x7d6242, false);
    add(ball(0.55, 0.16, 0.8, 21.45, 18.3, s * 1.15), 0xe6d2aa, false);
    add(ball(0.5, 0.8, 0.35, 18.2, 17.4, s * 3), 0xe6d2aa, false);
  }
  add(ball(0.4, 0.55, 0.7, 21.6, 16.9, 0), 0xc8ae80, false);
  add(ball(0.35, 0.22, 1.1, 21.3, 15.6, 0), 0x9c7a4e, false);
  add(ball(0.9, 0.7, 1.2, 20.6, 14.5, 0), 0xe6d2aa, false);
  add(box(0.7, 3.6, 2.1, 22.2, 1.8, 0), 0xa98a76, false);
  const g = mergeGeometries(parts)!;
  g.computeVertexNormals();
  const o = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.96}),
  );
  o.position.set(-998, y, 856);
  o.castShadow = o.receiveShadow = true;
  col.addBox(-1008, 856, 58, 15, 0, y - 2, y + 11);
  col.addBox(-980, 856, 9, 10, 0, y - 2, y + 21);
  for (const s of [-1, 1])
    col.addBox(-970, 856 + s * 5, 21, 3.6, 0, y - 2, y + 2.8);
  return o;
}
