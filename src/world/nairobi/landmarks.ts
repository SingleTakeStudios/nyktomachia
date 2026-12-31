import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, put, turn, type Plot} from '../realcity/mason.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  ST = SKIN.stone,
  TERRA = [184, 104, 66],
  CREAM = [232, 222, 200],
  WHITE = [240, 238, 230],
  SILVER = [186, 192, 198],
  DARK = [46, 46, 50],
  GREEN = [52, 122, 82],
  LILAC = [150, 112, 214],
  BARK = [92, 76, 62],
  GREY = [150, 148, 142],
  IRON = [70, 66, 62],
  BUS = [
    [214, 44, 74],
    [36, 120, 200],
    [250, 180, 30],
    [70, 180, 90],
    [140, 60, 190],
  ];

/** What no map can draw in Nairobi: the round tower with its lily, the silver domes, a church like a folded sheet, buses that are paintings, and trees that are purple. */
export function raiseNairobi(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  centre(m, at(380, -135, 0.45));
  mosque(m, at(93, -743, 0.55));
  basilica(m, at(76, -309, 0.45));
  monument(m, at(-560, -478, 0.4));
  horn(m, at(-586, -532));
  for (let i = 0; i < 7; i++)
    matatu(
      m,
      at(666 + (i % 4) * 7.5, 268 + Math.floor(i / 4) * 9, 1.1),
      BUS[i % 5]!,
      BUS[(i + 2) % 5]!,
    );
  for (const [x, z] of [
    [-300, 40],
    [-296, 92],
    [-300, 150],
    [-380, 118],
    [-414, 70],
    [-404, 14],
    [-622, -520],
    [-606, -480],
    [-548, -520],
    [-540, -566],
    [-560, -604],
    [372, -280],
    [430, -300],
    [444, -236],
  ] as const)
    if (!col.indoors(x, z))
      jacaranda(m, at(x, z, x), 0.85 + Math.abs(Math.sin(x)) * 0.5);
  return m.finish(material);
}
/** Twenty-eight floors, thirty-two sides and a hat; beside it the hall that is a closed lily. */
function centre(m: Mason, o: Plot) {
  m.paint(TERRA);
  m.drum(o, 0, 0, -3, 14.5, 14.5, 94, G, 60);
  for (let i = 0; i < 32; i++) {
    const e = turn(o.x, o.z, (i / 32) * 6.283, o.y);
    m.block(e, 14.9, 0, -2, 0.9, 93, 0.7, false, P);
  }
  m.cone(o, 0, 0, 91, 14.5, 19.5, 5, P);
  m.drum(o, 0, 0, 96, 19.5, 19.5, 5, G);
  m.paint(CREAM);
  m.drum(o, 0, 0, 101, 19.8, 19.8, 1, P);
  m.disc(o, 0, 0, 102, 19.8, P);
  m.paint(TERRA);
  m.drum(o, 0, 0, 102, 8, 8, 4, P);
  m.disc(o, 0, 0, 106, 8, P);
  m.paint(DARK);
  m.drum(o, 0, 0, 106, 0.3, 0.1, 16, P);
  const l = turn(...put(o, -40, 0), 0, o.y);
  m.paint(TERRA);
  m.drum(l, 0, 0, -1, 15.5, 12.5, 15, P, 13);
  for (let i = 0; i < 16; i++) {
    const e = turn(l.x, l.z, (i / 16) * 6.283, l.y);
    m.slab(e, 15.9, 0, 12.7, 14.4, 0, 2.2, 0.5, P);
  }
  m.cone(l, 0, 0, 14, 12.5, 0.4, 13, P);
  m.paint(CREAM);
  m.block(
    turn(...put(o, -21, 0), Math.atan2(o.s, o.c), o.y),
    0,
    0,
    0,
    14,
    4,
    9,
    true,
    P,
  );
}
function mosque(m: Mason, o: Plot) {
  m.paint(WHITE);
  m.block(o, 0, 0, -2, 34, 13, 26, true, ST);
  for (const [a, b, r] of [
    [0, 0, 6.5],
    [-11, 0, 4.4],
    [11, 0, 4.4],
  ] as const) {
    m.paint(WHITE);
    m.drum(o, a, b, 11, r, r, 2.4, P);
    m.paint(SILVER);
    dome(m, o, a, b, 13.4, r, r * 1.15);
    m.paint(DARK);
    m.drum(o, a, b, 13.2 + r * 1.15, 0.12, 0.05, 2.4, P);
  }
  for (const a of [-14, 14]) {
    m.paint(WHITE);
    m.drum(o, a, 15, -1, 1.7, 1.4, 27, P, 20);
    m.paint(GREEN);
    m.drum(o, a, 15, 20, 2.2, 2.2, 0.8, P);
    m.paint(SILVER);
    dome(m, o, a, 15, 26, 1.7, 2.3);
  }
  for (let i = -2; i <= 2; i++) {
    m.paint(GREEN);
    m.block(o, i * 5.6, 13.1, 0, 3, 5.4, 0.4, false, G);
  }
}
function basilica(m: Mason, o: Plot) {
  m.paint(GREY);
  m.block(o, 0, 0, -2, 58, 16, 22, true, ST);
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++)
      m.block(o, -26 + i * 6.5, s * 11.6, -2, 1.1, 22, 1.4, false, P);
  m.paint(CREAM);
  m.slab(o, -29, 14.4, 31, 24, 0, 23, 0.8, P);
  m.paint(GREY);
  m.block(o, 24, 0, 13, 9, 26, 9, false, ST);
  m.paint(CREAM);
  m.block(o, 24, 0, 39, 0.7, 9, 0.7, false, P);
  m.block(o, 24, 0, 44, 0.7, 0.7, 4.4, false, P);
}
/** A hand that holds a pillar, in Central Park. */
function monument(m: Mason, o: Plot) {
  m.paint(CREAM);
  for (let i = 0; i < 3; i++)
    m.block(
      o,
      0,
      0,
      -1 + i * 0.5,
      13 - i * 2.4,
      0.55 + (i ? 0 : 0.5),
      13 - i * 2.4,
      i < 2,
      ST,
    );
  m.paint(GREY);
  for (const [a, b] of [
    [-2, 0],
    [1, 1.7],
    [1, -1.7],
  ] as const)
    m.slab(o, a, 1, a * 0.4, 15, b, 1.3, 1, P);
  m.paint(DARK);
  dome(m, o, 0, 0, 14.6, 2.1, 2.3);
  m.drum(o, 0, 0, 1, 1, 0.8, 14, P, 14);
}
/** Cables from the horn into the ground: somebody has to plug it in. */
function horn(m: Mason, o: Plot) {
  m.paint(DARK);
  m.drum(o, 0, 0, -0.5, 3.6, 3, 0.8, P);
  for (let i = 0; i < 5; i++) {
    const e = turn(o.x, o.z, i * 1.256, o.y);
    m.slab(e, 2.6, 0.6, 7.5, 0.05, 0, 0.35, 0.5, P);
  }
}
/** No two are the same, and all are louder than the law allows. */
function matatu(m: Mason, o: Plot, a: readonly number[], b: readonly number[]) {
  m.paint(a);
  m.block(o, 0, 0, 0.45, 6.4, 1.1, 2.2, true, P);
  m.block(o, 0, 0, 2.25, 6.3, 0.5, 2.15, false, P);
  m.paint(DARK);
  m.block(o, 0, 0, 1.55, 6.2, 0.7, 2.1, false, G);
  m.paint(b);
  m.block(o, 0, 0, 0.85, 6.46, 0.28, 2.26, false, P);
  m.block(o, -1.2, 0, 1.2, 1.6, 0.3, 2.28, false, P);
  m.paint(CREAM);
  m.block(o, 3.22, 0, 2.3, 0.05, 0.35, 1.5, false, P);
  m.paint(IRON);
  for (const s of [-1, 1])
    for (const q of [-2.1, 2.1])
      m.block(o, q, s * 1, 0, 0.85, 0.85, 0.28, false, P);
  m.block(o, -0.6, 0, 2.75, 3.4, 0.4, 1.5, false, P);
}
function jacaranda(m: Mason, o: Plot, k: number) {
  m.paint(BARK);
  m.drum(o, 0, 0, -0.5, 0.32 * k, 0.2 * k, 4.6 * k, P, 3);
  for (let i = 0; i < 4; i++) {
    const e = turn(o.x, o.z, i * 1.57 + k, o.y);
    m.slab(e, 0.1, 3.2 * k, 2.4 * k, 5.4 * k, 0, 0.16, 0.16, P);
  }
  m.paint(LILAC);
  for (let i = 0; i < 6; i++) {
    const e = put(
        o,
        Math.cos(i * 1.05) * (i ? 2.1 : 0) * k,
        Math.sin(i * 1.05) * (i ? 2.1 : 0) * k,
      ),
      q = turn(e[0], e[1], 0, o.y);
    dome(m, q, 0, 0, (4.7 + (i % 3) * 0.5) * k, 2.1 * k, 1.7 * k);
    m.disc(q, 0, 0, (4.7 + (i % 3) * 0.5) * k, 2.1 * k, P, true);
  }
  for (let i = 0; i < 9; i++)
    m.disc(
      o,
      Math.cos(i * 2.4) * (1 + i * 0.35),
      Math.sin(i * 2.4) * (1 + i * 0.35),
      0.06 + i * 0.002,
      0.5 + (i % 3) * 0.2,
      P,
    );
}
/** A dome in its own colour. */
function dome(
  m: Mason,
  o: Plot,
  a: number,
  b: number,
  y: number,
  r: number,
  h: number,
) {
  for (let i = 0; i < 6; i++) {
    const p = (i / 6) * 1.571,
      q = ((i + 1) / 6) * 1.571;
    m.drum(
      o,
      a,
      b,
      y + Math.sin(p) * h,
      Math.cos(p) * r,
      Math.max(0.02, Math.cos(q) * r),
      (Math.sin(q) - Math.sin(p)) * h,
      P,
    );
  }
}
