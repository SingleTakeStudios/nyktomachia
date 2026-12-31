import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  ST = SKIN.stone,
  ORANGE = [226, 78, 40],
  WHITE = [236, 234, 228],
  STEEL = [186, 192, 198],
  WOOD = [112, 78, 52],
  RED = [188, 48, 40],
  GREY = [150, 152, 154],
  SAND = [202, 194, 176],
  BLUE = [126, 150, 168],
  BRONZE = [104, 84, 58],
  GREEN = [92, 122, 84],
  TILE = [70, 76, 82];

/** What no map can draw in Tokyo: the red tower, the gate of the shrine, the stadium, the hall with two roofs, the parliament, the temple, the dog. */
export function raiseTokyo(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  redTower(m, at(1992, 613, 0.4));
  torii(m, at(-2009, -1122, 0), 12, 9.1);
  stadium(m, at(-803, -1525, 1.35));
  hall(m, at(-2115, -402, 0.22));
  parliament(m, at(1935, -1322, 0.33));
  hillTower(m, at(525, 394));
  neon(m, at(-2230, 487, 0.4));
  temple(m, at(2424, 690, 0.12));
  dog(m, at(-2071, 548, 0.9));
  torii(m, at(-1866, -1085, 1.5), 7, 5.5);
  return m.finish(material);
}
/** Three hundred and thirty-three metres of lattice, orange and white, on four legs. */
function redTower(m: Mason, o: Plot) {
  const w = (y: number) =>
      y < 150 ? 40 - 27 * (y / 150) ** 0.72 : 13 - 9 * ((y - 150) / 100),
    N = 25;
  m.paint(GREY);
  m.block(o, 0, 0, -3, 56, 19, 42, true, G);
  for (let i = 0; i < N; i++) {
    const y0 = i * 10,
      y1 = y0 + 10,
      a = w(y0),
      b = w(y1),
      th = Math.max(0.6, 3.2 - i * 0.12);
    m.paint(Math.floor(i / 3.4) % 2 ? WHITE : ORANGE);
    for (const q of [0, 1, 2, 3]) {
      const p = turn(o.x, o.z, Math.atan2(o.s, o.c) + (q * Math.PI) / 2, o.y);
      m.slab(p, a, y0, b, y1, a, th, th, P);
      /* a leg on the corner */ if (i > 2) {
        m.block(p, b, 0, y1 - 0.5, 0.7, 0.7, b * 2, false, P);
        const e = turn(
          p.x + p.c * b,
          p.z + p.s * b,
          Math.atan2(p.s, p.c) + Math.PI / 2,
          p.y,
        );
        m.slab(e, -a, y0, b, y1, 0, 0.6, 0.6, P);
        m.slab(e, a, y0, -b, y1, 0, 0.6, 0.6, P);
      }
    }
  }
  m.paint(WHITE);
  m.block(o, 0, 0, 144, 30, 5, 30, false, P);
  m.paint(STEEL);
  m.block(o, 0, 0, 149, 27, 7, 27, false, G);
  m.paint(WHITE);
  m.block(o, 0, 0, 156, 29, 1.5, 29, false, P);
  m.drum(o, 0, 0, 242, 5, 7, 4, P);
  m.paint(STEEL);
  m.drum(o, 0, 0, 246, 7, 6.4, 6, G);
  m.paint(ORANGE);
  m.drum(o, 0, 0, 252, 2.2, 1.6, 30, P);
  m.paint(WHITE);
  m.drum(o, 0, 0, 282, 1.6, 1.1, 24, P);
  m.paint(ORANGE);
  m.drum(o, 0, 0, 306, 1, 0.2, 27, P);
}
/** The gate in front of a shrine: two posts, two beams, the upper one curved. */
function torii(m: Mason, o: Plot, h: number, w: number) {
  m.paint(WOOD);
  for (const s of [-1, 1])
    m.drum(o, 0, (s * w) / 2, -1, h * 0.052, h * 0.045, h + 0.5, P, h);
  m.block(o, 0, 0, h * 0.72, h * 0.05, h * 0.075, w * 1.2, false, P);
  m.block(o, 0, 0, h * 0.79, h * 0.05, h * 0.13, h * 0.07, false, P);
  for (let i = -5; i < 5; i++) {
    const b = (i + 0.5) * w * 0.15,
      up = (Math.abs(i + 0.5) / 5) ** 2 * h * 0.05;
    m.block(o, 0, b, h * 0.92 + up, h * 0.08, h * 0.1, w * 0.152, false, P);
  }
}
/** An oval bowl under five rings of wood and green. */
function stadium(m: Mason, o: Plot) {
  const N = 56,
    A = 168,
    B = 128;
  for (let i = 0; i < N; i++) {
    const t = ((i + 0.5) / N) * Math.PI * 2,
      c = Math.cos(t),
      s = Math.sin(t),
      l = (Math.PI * 2 * Math.hypot(A * s, B * c)) / N + 1.5,
      yaw = Math.atan2(o.s, o.c) + Math.atan2(B * c, -A * s),
      at = (k: number) =>
        turn(
          o.x + c * A * k * o.c - s * B * k * o.s,
          o.z + c * A * k * o.s + s * B * k * o.c,
          yaw,
          o.y,
        );
    m.paint(SAND);
    m.block(at(0.93), 0, 0, -2, l * 0.95, 30, 20, i % 14 !== 0, P);
    m.paint(WOOD);
    for (const y of [8, 15, 22, 29])
      m.block(at(1), 0, 0, y, l, 0.9, 6, false, P);
    m.paint(GREEN);
    for (const y of [9, 16, 23])
      m.block(at(1.02), 0, 0, y, l, 1.3, 2, false, P);
    m.paint(WHITE);
    m.block(at(0.86), 0, 0, 40, l, 1, 44, false, P);
    m.paint(STEEL);
    m.block(at(0.97), 0, 0, 28, 1, 13, 1, false, P);
  }
}
/** Two halves of a roof that hang from two masts like a tent. */
function hall(m: Mason, o: Plot) {
  m.paint(STEEL);
  for (const s of [-1, 1]) m.block(o, s * 63, 0, -2, 4.5, 42, 4.5, true, P);
  m.paint(SAND);
  m.drum(o, 0, 0, -3, 52, 56, 12, P, 9);
  m.paint(GREEN.map((v, i) => Math.round((v + GREY[i]! * 2) / 3)));
  const N = 18,
    ridge = (a: number) => 24 + 15 * (a / 63) ** 2;
  for (let i = 0; i < N; i++) {
    const a = -63 + ((i + 0.5) / N) * 126,
      d = 56 * Math.sqrt(Math.max(0.05, 1 - (a / 68) ** 2)),
      p = turn(
        o.x + a * o.c,
        o.z + a * o.s,
        Math.atan2(o.s, o.c) + Math.PI / 2,
        o.y,
      ),
      y = ridge(a);
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const f = (u: number) => 9 + (y - 9) * (1 - u) ** 1.8;
        m.slab(
          p,
          s * d * (k / 4),
          f(k / 4),
          s * d * ((k + 1) / 4),
          f((k + 1) / 4),
          0,
          126 / N + 0.3,
          0.6,
          P,
        );
      }
  }
}
/** Granite wings and a stepped pyramid over the middle. */
function parliament(m: Mason, o: Plot) {
  m.paint(SAND);
  m.block(o, 0, 0, -2, 54, 23, 206, true, ST);
  m.block(o, 0, 0, 21, 30, 12, 34, false, ST);
  m.block(o, -28, 0, -2, 16, 24, 32, true, ST);
  for (let k = 0; k < 9; k++)
    m.block(o, 0, 0, 33 + k * 3.4, 24 - k * 2.4, 3.5, 24 - k * 2.4, false, ST);
  for (const s of [-1, 1]) m.block(o, 0, s * 88, 21, 46, 4, 26, false, ST);
  for (let i = 0; i < 6; i++) m.column(o, -37, -12.5 + i * 5, 0, 1.1, 18);
}
/** The round tower on the hill, 238 metres. */
function hillTower(m: Mason, o: Plot) {
  for (let i = 0; i < 12; i++) {
    m.paint(i % 3 ? BLUE : STEEL, 40 + i);
    const k = i < 9 ? 1 : 1 - (i - 8) * 0.09;
    m.drum(o, 0, 0, -3 + i * 20, 41 * k, 41 * k, 20, G, i ? 0 : 238);
    m.block(o, 0, 0, -3 + i * 20, 92 * k, 20, 42 * k, false, G);
  }
  m.paint(STEEL);
  m.drum(o, 0, 0, 237, 30, 30, 3, P);
  m.disc(o, 0, 0, 240, 30, P);
}
/** The silver cylinder over the crossing, with the biggest screens in town. */
function neon(m: Mason, o: Plot) {
  m.paint(STEEL);
  m.drum(o, 12, 4, -2, 11, 11, 42, P, 40);
  m.disc(o, 12, 4, 40, 11, P);
  m.block(o, -10, -4, -2, 36, 34, 34, true, G);
  const c = [
    [232, 60, 96],
    [60, 160, 232],
    [244, 206, 60],
    [96, 214, 140],
  ];
  for (let i = 0; i < 10; i++) {
    m.paint(c[i % 4]!);
    m.block(
      o,
      -26 + (i % 5) * 8,
      13.4,
      8 + Math.floor(i / 5) * 11,
      6.6,
      8.5,
      0.5,
      false,
      P,
    );
  }
}
/** A temple hall with two broad roofs, and its red gate towards the bay. */
function temple(m: Mason, o: Plot) {
  m.paint(SAND);
  m.block(o, 0, 0, -2, 46, 4, 40, true, ST);
  m.paint(RED);
  m.block(o, 0, 0, 2, 36, 9, 30, true, P);
  m.eaves(o, 0, 0, 10, 50, 44, 34, 28, 6);
  m.paint(TILE);
  m.block(o, 0, 0, 15.5, 34, 4, 26, false, P);
  m.eaves(o, 0, 0, 19, 46, 38, 30, 4, 9);
  m.paint(TILE);
  m.block(o, 0, 0, 27.6, 32, 1.4, 2.4, false, P);
}
/** It waited nine years at the station for somebody who did not come. */
function dog(m: Mason, o: Plot) {
  m.paint(GREY);
  m.block(o, 0, 0, -1, 1.6, 2.5, 1.2, true, ST);
  m.paint(BRONZE);
  m.block(o, -0.12, 0, 1.5, 0.75, 0.36, 0.42, false, P);
  m.block(o, 0.1, 0, 1.7, 0.42, 0.62, 0.38, false, P);
  for (const b of [-0.12, 0.12])
    m.block(o, 0.28, b, 1.5, 0.13, 0.6, 0.12, false, P);
  m.block(o, 0.3, 0, 2.25, 0.36, 0.32, 0.32, false, P);
  m.block(o, 0.54, 0, 2.28, 0.2, 0.15, 0.16, false, P);
  for (const b of [-0.12, 0.12]) m.cone(o, 0.22, b, 2.55, 0.07, 0.01, 0.16, P);
  m.block(o, -0.5, 0.05, 1.55, 0.14, 0.4, 0.14, false, P);
}
