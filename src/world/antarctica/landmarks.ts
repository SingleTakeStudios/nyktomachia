import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {STOVES} from './layout.ts';

const P = SKIN.plain,
  WHITE = [236, 238, 240],
  WOOD = [122, 92, 62],
  DARK = [52, 48, 46],
  STEEL = [150, 158, 164],
  ORANGE = [232, 112, 34],
  RED = [196, 44, 36],
  TEAL = [70, 120, 130];

/** What no map can draw on the ice: the chapel, the explorers' hut, the cross on the hill, two white domes, three turbines, the flags along the runway and the drill. */
export function raiseAntarctica(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  chapel(m, at(-195, 134.5, 2.31));
  hut(m, at(-672, -24, 0.4));
  cross(m, at(484, 815));
  for (const [x, z, r] of [
    [-200, -1790, 9],
    [-172, -1822, 6],
  ] as const)
    dome(m, at(x, z), r);
  for (const [x, z] of [
    [1140, -800],
    [1180, -760],
    [1222, -722],
  ] as const)
    turbine(m, at(x, z, 0.6));
  drill(m, at(-700, 1900));
  for (let a = -200; a <= 200; a += 40)
    for (const s of [-1, 1])
      flag(m, at(-1900 + s * 17, 700 + a), s > 0 ? ORANGE : RED);
  for (const [x, z] of STOVES) stove(m, at(x, z));
  return m.finish(material);
}
function chapel(m: Mason, o: Plot) {
  m.paint(WHITE);
  m.block(o, 0, 0, -1, 17, 5.2, 8, true, P);
  for (let i = 0; i < 6; i++)
    m.block(o, 0, 0, 4.2 + i * 0.55, 16.6, 0.56, 7.4 - i * 1.25, false, P);
  m.paint(TEAL);
  m.roof(o, 0, 4.2, 17.6, 9, 3.6);
  m.paint(WHITE);
  m.block(o, 7, 0, 4, 2.6, 6, 2.6, false, P);
  m.paint(TEAL);
  m.cone(o, 7, 0, 10, 2, 0.1, 4.6, P);
  m.paint(DARK);
  m.block(o, 8.6, 0, 0, 0.15, 2.5, 1.6, false, P);
}
/** Square, brown and empty. Whoever left it meant to come back. */
function hut(m: Mason, o: Plot) {
  m.paint(WOOD);
  m.block(o, 0, 0, -1, 11, 4, 11, true, P);
  m.paint(DARK);
  m.cone(o, 0, 0, 3, 10.4, 1.2, 3, P);
  for (const a of [-7, 7])
    for (const b of [-7, 0, 7]) m.block(o, a, b, -0.5, 0.2, 3.4, 0.2, false, P);
  m.block(o, 5.6, 0, 0, 0.1, 2.1, 1.1, false, P);
}
function cross(m: Mason, o: Plot) {
  m.paint(WOOD);
  m.block(o, 0, 0, -0.5, 0.34, 4.6, 0.34, true, P);
  m.block(o, 0, 0, 2.7, 0.3, 0.3, 2, false, P);
  m.paint(DARK);
  m.drum(o, 0, 0, -0.5, 1.6, 1.1, 1, P);
}
function dome(m: Mason, o: Plot, r: number) {
  m.paint(STEEL);
  m.drum(o, 0, 0, -1, r * 0.8, r * 0.8, 3, P, 3);
  m.paint(WHITE);
  let y = 2;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = -0.62 + (i / n) * 2.19,
      b = -0.62 + ((i + 1) / n) * 2.19,
      h = r * (Math.sin(b) - Math.sin(a));
    m.cone(o, 0, 0, y, r * Math.cos(a), Math.max(0.05, r * Math.cos(b)), h, P);
    y += h;
  }
}
function turbine(m: Mason, o: Plot) {
  m.paint(WHITE);
  m.drum(o, 0, 0, -1, 1.2, 0.7, 38, P, 38);
  m.block(o, 0, 0, 36.4, 4, 1.5, 1.5, false, P);
  for (let i = 0; i < 3; i++) {
    const a = 0.4 + (i * Math.PI * 2) / 3,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let k = 0; k < 8; k++)
      m.block(
        o,
        2.2,
        c * (1 + k * 2),
        37 + s * (1 + k * 2) - 0.9,
        0.3,
        1.9,
        1.9 - k * 0.12,
        false,
        P,
      );
  }
}
function flag(m: Mason, o: Plot, c: number[]) {
  m.paint(DARK);
  m.block(o, 0, 0, -0.3, 0.07, 2.7, 0.07, false, P);
  m.paint(c);
  m.block(o, 0.45, 0, 1.8, 0.8, 0.55, 0.05, false, P);
}
/** An oil drum with a fire in it. */
function stove(m: Mason, o: Plot) {
  m.paint(DARK);
  m.drum(o, 0, 0, -0.2, 0.5, 0.5, 1.2, P, 1.2);
  m.paint([255, 150, 50]);
  m.cone(o, 0, 0, 1, 0.42, 0.05, 0.75, P);
}
/** Four legs over a hole that goes down further than the ice does. */
function drill(m: Mason, o: Plot) {
  m.paint(ORANGE);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      m.slab(o, a * 4, 0, a * 0.6, 14, b * 2.2, 0.35, 0.35, P);
  m.block(o, 0, 0, 13.6, 2.4, 0.8, 5, false, P);
  m.paint(STEEL);
  m.drum(o, 0, 0, 0, 0.35, 0.35, 14, P, 14);
  m.paint(DARK);
  m.drum(o, 0, 0, 0, 2.6, 2.6, 0.12, P);
  m.paint(RED);
  m.block(o, -11, 6, -0.3, 7, 3.1, 3, true, P);
  m.paint(WHITE);
  m.block(o, -11, -5, -0.3, 7, 3.1, 3, true, P);
}
