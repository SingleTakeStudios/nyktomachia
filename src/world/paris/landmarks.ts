import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, put, turn, type Plot} from '../realcity/mason.ts';
import {raiseSpans} from '../realcity/spans.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  ST = SKIN.stone,
  CREAM = [226, 214, 188],
  PALE = [236, 230, 216],
  ZINC = [116, 128, 138],
  LEAD = [98, 108, 116],
  GOLD = [232, 184, 62],
  BRONZE = [74, 112, 100],
  DARK = [46, 46, 52],
  RED = [168, 40, 44],
  WICKER = [196, 150, 92],
  GLASS = [168, 196, 206],
  ROSE = [206, 160, 140];

/** What no map can draw in Paris: the tower, the arch, the dome of gold, two square towers on an island, a pyramid of glass, a white church on a hill, and small round tables. */
export function raiseParis(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  raiseSpans(m, col, [206, 196, 176]);
  feet(m, at(...EIFFEL), col);
  arch(m, at(-1834, -1535, 0.44));
  needle(m, at(88, -612, 0.46));
  column(m, at(697, -834));
  dome(m, at(-547, 549, 1.57));
  island(m, at(2191, 786, 0.42));
  pantheon(m, at(1913, 1535, 2.86));
  palace(m, col);
  montparnasse(m, at(142, 1992, 0.9));
  martyrs(m, turn(1694, -2970, 1.45, 0));
  mill(m, at(1000, -2400, 0.4));
  for (const [x, z, yaw] of [
    [2142, 70, 0.4],
    [931, 694, 1],
    [95, -520, 0.3],
    [1210, 345, 0.4],
    [-1380, 520, 0.7],
    [1645, -46, 0.4],
  ] as const)
    bistro(m, at(x + 3.4, z + 2.4, yaw));
  for (const [x, z, yaw] of [
    [34, -552, 0.4],
    [2166, 84, 0.2],
    [905, 676, 1.2],
    [887, -1200, 0],
  ] as const)
    metro(m, at(x, z, yaw));
  return m.finish(material);
}
/** Where the Eiffel Tower stands, and how it is turned. */
export const EIFFEL = [-1871, 189, 0.79 + Math.PI / 4] as const;
/** The four feet of seven thousand tons of iron that were meant to stand for twenty years. The iron is a model (monuments.ts). */
function feet(m: Mason, o: Plot, col: CollisionWorld) {
  m.paint(PALE);
  for (const a of [-52, 52])
    for (const b of [-52, 52]) {
      m.block(o, a, b, -3, 27, 4.2, 27, true, P);
      const [x, z] = put(o, a, b);
      col.addBox(x, z, 20, 20, -Math.atan2(o.s, o.c), o.y, o.y + 16);
    }
}
/** Twelve avenues meet here, and nobody gives way in any of them. */
function arch(m: Mason, o: Plot) {
  m.paint(PALE);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      m.block(o, a * 15, b * 7.6, -1, 15, 30, 7, true, ST);
  for (const b of [-1, 1])
    m.arch(
      {...o, x: o.x - o.s * b * 7.6, z: o.z + o.c * b * 7.6},
      0,
      15,
      21.6,
      30,
      7,
      14,
      P,
    );
  m.block(o, 0, 0, 29, 45, 13, 22.2, false, ST);
  m.block(o, 0, 0, 36, 47, 1.6, 24, false, P);
  m.block(o, 0, 0, 42, 42, 6, 19.6, false, P);
  m.paint(CREAM);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      m.block(o, a * 15, b * 11.4, 5, 8, 11, 1, false, P);
}
function needle(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 0, 0, -0.5, 8, 5, 8, true, P);
  m.block(o, 0, 0, 4.5, 4, 4.5, 4, false, P);
  m.paint(ROSE);
  for (let i = 0; i < 6; i++)
    m.block(
      o,
      0,
      0,
      9 + i * 3.6,
      2.5 - i * 0.14,
      3.65,
      2.5 - i * 0.14,
      false,
      P,
    );
  m.paint(GOLD);
  m.cone(o, 0, 0, 30.6, 1.2, 0.05, 3.2, P);
}
function column(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 0, 0, -0.5, 6, 6, 6, true, P);
  m.paint(BRONZE);
  m.drum(o, 0, 0, 5.5, 1.9, 1.7, 32, P);
  m.block(o, 0, 0, 37.5, 4.2, 1.2, 4.2, false, P);
  m.cone(o, 0, 0, 38.7, 0.8, 0.4, 4.6, P);
  m.drum(o, 0, 0, 43.3, 0.4, 0.3, 0.8, P);
}
/** Twelve kilos of gold leaf over one small emperor. */
function dome(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 0, 0, -1, 56, 30, 54, true, ST);
  m.drum(o, 0, 0, 29, 17, 16.5, 22, P);
  for (let i = 0; i < 20; i++)
    m.drum(turn(o.x, o.z, (i / 20) * 6.283, o.y), 17.4, 0, 31, 0.8, 0.7, 14, P);
  m.paint(LEAD);
  m.drum(o, 0, 0, 51, 15.6, 15, 8, P);
  m.paint(GOLD);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 1.4,
      b = ((i + 1) / 9) * 1.4;
    m.drum(
      o,
      0,
      0,
      59 + Math.sin(a) * 23,
      Math.cos(a) * 15,
      Math.cos(b) * 15,
      (Math.sin(b) - Math.sin(a)) * 23 + 0.02,
      P,
    );
  }
  m.drum(o, 0, 0, 82, 2.6, 2.2, 9, P);
  m.cone(o, 0, 0, 91, 2, 0.1, 16, P);
}
/** It burned, and they built it again. The city remembers how that is done. */
function island(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 6, 0, -1, 112, 34, 14, true, ST);
  m.block(o, 6, 0, -1, 112, 12, 40, true, ST);
  m.block(o, 14, 0, -1, 15, 34, 48, true, ST);
  for (const s of [-1, 1]) {
    m.block(o, -57, s * 14, -1, 14, 69, 13, true, ST);
    m.paint(DARK);
    for (const b of [-2.6, 2.6]) {
      m.block(o, -64.1, s * 14 + b, 47, 0.2, 15, 2.6, false, P);
      m.block(o, -57 + b, s * 20.6, 47, 2.6, 15, 0.2, false, P);
    }
    m.paint(PALE);
    for (let i = 0; i < 6; i++) {
      const e = turn(
        ...put(o, -30 + i * 15, s * 7),
        Math.atan2(o.s, o.c) + (s * Math.PI) / 2,
        o.y,
      );
      m.slab(e, 0, 29, 15, 17, 0, 1, 1.4, P);
      m.block(e, 15, 0, 0, 2, 20, 1.4, false, P);
    }
  }
  m.block(o, -57, 0, -1, 13, 42, 16, true, ST);
  m.paint([120, 90, 150]);
  m.drum(
    turn(...put(o, -63.9, 0), Math.atan2(o.s, o.c), o.y),
    0,
    0,
    26,
    0.1,
    0.1,
    0.1,
    P,
  );
  for (let i = -5; i <= 5; i++) {
    const w = Math.sqrt(36 - i * i) * 2;
    m.block(o, -63.7, 0, 32 + i - 0.5, 0.2, 1, w, false, P);
  }
  m.paint(LEAD);
  m.slab(o, -50, 0, -50, 0, 0, 0.01, 0.01, P);
  for (const s of [-1, 1]) {
    const e = turn(
      ...put(o, 6, 0),
      Math.atan2(o.s, o.c) + (s * Math.PI) / 2,
      o.y,
    );
    m.slab(e, 0, 45, 8, 33, 0, 112, 0.5, P);
  }
  m.cone(o, 14, 0, 44, 2.4, 0.1, 50, P);
}
function pantheon(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 0, 0, -1, 108, 25, 32, true, ST);
  m.block(o, 6, 0, -1, 32, 25, 82, true, ST);
  for (let i = -2.5; i <= 2.5; i++)
    m.drum(o, 58, i * 5.4, 0, 1.1, 1, 20, P, 20);
  m.block(o, 57, 0, 20, 7, 3, 32, false, P);
  m.gable(o, 58, 23, 32, 7, 5);
  m.drum(o, 6, 0, 24, 15, 15, 8, P);
  for (let i = 0; i < 28; i++) {
    const e = turn(...put(o, 6, 0), (i / 28) * 6.283, o.y);
    m.drum(e, 14.4, 0, 32, 0.7, 0.6, 12, P);
  }
  m.drum(o, 6, 0, 32, 11.6, 11.6, 14, P);
  m.drum(o, 6, 0, 44, 15.2, 15.2, 1.2, P);
  m.drum(o, 6, 0, 45, 12, 11.8, 7, P);
  m.paint(LEAD);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 1.42,
      b = ((i + 1) / 8) * 1.42;
    m.drum(
      o,
      6,
      0,
      52 + Math.sin(a) * 17,
      Math.cos(a) * 11.8,
      Math.cos(b) * 11.8,
      (Math.sin(b) - Math.sin(a)) * 17 + 0.02,
      P,
    );
  }
  m.paint(PALE);
  m.drum(o, 6, 0, 69, 2.2, 2, 9, P);
  m.cone(o, 6, 0, 78, 2, 0.1, 5, P);
}
/** The palace round its court, its wings along the river and the gardens, and the pyramid in the middle. */
function palace(m: Mason, col: CollisionWorld) {
  const wing = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    d: number,
    h = 21,
  ) => {
    const o = turn(
        (x0 + x1) / 2,
        (z0 + z1) / 2,
        Math.atan2(z1 - z0, x1 - x0),
        col.ground((x0 + x1) / 2, (z0 + z1) / 2),
      ),
      w = Math.hypot(x1 - x0, z1 - z0) + d;
    m.paint(CREAM);
    m.block(o, 0, 0, -3, w, h + 3, d, true, ST);
    m.paint(ZINC);
    m.slab(o, -w / 2, h + 0.4, w / 2, h + 0.4, 0, d + 1, 0.8, P);
    m.block(o, 0, 0, h, w - 3, 4, d - 5, false, P);
    for (const a of [-1, 1]) {
      m.paint(CREAM);
      m.block(
        o,
        a * (w / 2 - d * 0.55),
        0,
        -3,
        d * 1.25,
        h + 7,
        d + 4,
        true,
        ST,
      );
      m.paint(ZINC);
      m.block(o, a * (w / 2 - d * 0.55), 0, h + 4, d * 1.05, 6, d, false, P);
    }
  };
  wing(1330, -128, 1455, -88, 17);
  wing(1455, -88, 1425, -4, 17);
  wing(1425, -4, 1300, -44, 17);
  wing(1300, -44, 1330, -128, 17); // the square court
  wing(1290, -150, 912, -372, 19);
  wing(1286, -20, 1090, 20, 17);
  wing(1225, 48, 800, -84, 17);
  wing(905, -372, 868, -300, 20);
  wing(790, -86, 826, -150, 20);
  const p = turn(1156, -118, 0.46, col.ground(1156, -118));
  m.paint(GLASS);
  for (let i = 0; i < 14; i++) {
    const w = 35 * (1 - (i + 0.5) / 14);
    m.block(p, 0, 0, i * 1.55, w, 1.57, w, i < 2, G);
  }
  m.paint([210, 220, 224]);
  for (let q = 0; q < 4; q++) {
    const e = turn(p.x, p.z, 0.46 + Math.PI / 4 + (q * Math.PI) / 2, p.y);
    m.slab(e, 24.9, 0.2, 0, 22, 0, 0.4, 0.4, P);
  }
}
function montparnasse(m: Mason, o: Plot) {
  m.paint([92, 84, 80]);
  m.block(o, 0, 0, -1, 60, 211, 32, true, G);
  m.block(o, 0, 0, 209, 58, 3, 30, false, P);
}
/** The white church on its hill, just outside the wall. */
function martyrs(m: Mason, o: Plot) {
  m.paint([92, 104, 70]);
  for (let i = 0; i < 8; i++)
    m.drum(o, 0, 0, i * 9 - 10, 330 - i * 34, 330 - (i + 1) * 34, 9.05, P);
  const e = {...o, y: o.y + 60};
  m.paint([244, 242, 236]);
  m.block(e, 0, 0, 0, 50, 26, 46, false, ST);
  m.block(e, 26, 0, 0, 12, 30, 26, false, ST);
  for (const [a, b, r, y, h] of [
    [0, 0, 11, 34, 32],
    [15, 15, 4.4, 28, 16],
    [15, -15, 4.4, 28, 16],
    [-15, 15, 4.4, 28, 16],
    [-15, -15, 4.4, 28, 16],
  ] as const) {
    m.drum(e, a, b, 24, r, r, y - 24 + 6, P);
    for (let i = 0; i < 7; i++) {
      const s = (i / 7) * 1.4,
        t = ((i + 1) / 7) * 1.4;
      m.drum(
        e,
        a,
        b,
        y + 6 + Math.sin(s) * h,
        Math.cos(s) * r,
        Math.cos(t) * r,
        (Math.sin(t) - Math.sin(s)) * h + 0.02,
        P,
      );
    }
    m.drum(e, a, b, y + 6 + h * 0.98, r * 0.2, r * 0.05, h * 0.24, P);
  }
  m.block(e, -34, 0, 0, 11, 84, 11, false, ST);
  m.cone(e, -34, 0, 84, 5, 0.4, 12, P);
}
/** It never ground any corn. */
function mill(m: Mason, o: Plot) {
  m.paint(RED);
  m.drum(o, 0, 0, 0, 5.4, 4, 14, P, 14);
  m.paint([120, 26, 32]);
  m.cone(o, 0, 0, 14, 4.6, 0.3, 5, P);
  m.paint(WICKER);
  for (const k of [0.4, 0.4 + Math.PI / 2]) {
    const C = Math.cos(k) * 11,
      D = Math.sin(k) * 11;
    m.slab(o, -C, 14 - D, C, 14 + D, 5.2, 0.3, 0.4, P);
    m.slab(o, -C * 0.98, 15 - D, C * 0.98, 15 + D, 5.2, 0.2, 1.6, P);
  }
}
/** A table, two chairs, and the oldest business in the city: to sit there. */
function bistro(m: Mason, o: Plot) {
  for (const [a, b] of [
    [0, 0],
    [3, 0.5],
    [6, -0.2],
  ] as const) {
    m.paint(PALE);
    m.drum(o, a, b, 0.72, 0.42, 0.42, 0.05, P);
    m.disc(o, a, b, 0.78, 0.42, P);
    m.paint(DARK);
    m.drum(o, a, b, 0, 0.22, 0.05, 0.72, P);
    for (const s of [-1, 1]) {
      m.paint(WICKER);
      m.block(o, a + s * 0.78, b, 0.42, 0.42, 0.06, 0.42, false, P);
      m.block(o, a + s * 0.98, b, 0.46, 0.05, 0.5, 0.42, false, P);
      m.paint(DARK);
      m.block(o, a + s * 0.78, b, 0, 0.3, 0.42, 0.3, false, P);
    }
  }
  m.paint(RED);
  m.slab(o, -1.6, 3.1, 7.6, 3.1, -2, 2.6, 0.12, P);
  m.paint(DARK);
  for (const a of [-1.5, 7.5])
    m.block(o, a, -0.8, 0, 0.07, 3.05, 0.07, false, P);
}
/** Green iron that thinks it is a plant. */
function metro(m: Mason, o: Plot) {
  m.paint(BRONZE);
  for (const s of [-1, 1]) {
    m.block(o, 0, s * 1.5, 0, 3.6, 1, 0.1, true, P);
    m.drum(o, 1.8, s * 1.5, 0, 0.12, 0.08, 3.6, P);
    m.slab(o, 1.8, 3.6, 2.4, 4, s * 1.5, 0.14, 0.14, P);
    m.paint([255, 150, 70]);
    m.drum(o, 2.5, s * 1.5, 3.7, 0.12, 0.2, 0.36, P);
    m.paint(BRONZE);
  }
  m.paint([244, 226, 150]);
  m.block(o, 1.8, 0, 2.9, 0.1, 0.62, 2.7, false, P);
}
