import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {raiseSpans} from '../realcity/spans.ts';
import {JACKS} from './layout.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  ST = SKIN.stone,
  LIME = [202, 194, 176],
  STEEL = [150, 158, 168],
  CHROME = [196, 204, 214],
  DARK = [52, 56, 64],
  BRICK = [186, 184, 178],
  COPPER = [176, 106, 62],
  NAVY = [104, 114, 124],
  GREEN = [112, 156, 140],
  YELLOW = [232, 176, 40],
  PAINT = [
    [232, 60, 60],
    [60, 170, 232],
    [246, 206, 70],
    [230, 90, 190],
    [90, 210, 130],
    [240, 240, 244],
  ] as const;
/** What no map can draw in New York: the two towers that raced each other, a street corner made of light, the ship that became a museum, the statue in the harbour, and the great bridges behind everything. */
export function raiseNewyork(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  raiseSpans(m, col, BRICK);
  empire(m, at(-56, 173, 0.506));
  chrysler(m, at(816, -180, 0.506));
  nations(m, at(1427, 120, -1.066));
  carrier(m, turn(-1336, -1636, 0.506, 2));
  vessel(m, at(-1449, -422), col);
  times(m, at);
  for (const [x, z] of JACKS) jack(m, at(x + 9, z + 5, 0.506), col);
  liberty(m, turn(-4600, 5850, -0.7, 0));
  bridge(m, 2080, -1010, 0.5, 4);
  bridge(m, 1250, 2900, 0.25, 3);
  downtown(m);
  return m.finish(material);
}
/** A hundred and two floors in setbacks, and a mast where airships were meant to tie up. */
function empire(m: Mason, o: Plot) {
  m.paint(LIME);
  for (const [w, d, y, h] of [
    [128, 58, -2, 26],
    [104, 52, 24, 62],
    [84, 44, 86, 26],
    [66, 40, 112, 170],
    [56, 34, 282, 38],
  ] as const)
    m.block(o, 0, 0, y, w, h, d, y < 100, G);
  for (const s of [-1, 1]) m.block(o, s * 38, 0, 112, 12, 40, 32, false, G);
  m.paint(STEEL);
  m.block(o, 0, 0, 320, 40, 8, 26, false, P);
  m.block(o, 0, 0, 328, 24, 8, 18, false, P);
  m.drum(o, 0, 0, 336, 6, 5, 36, G);
  for (let i = 0; i < 4; i++) {
    const e = turn(o.x, o.z, (i * Math.PI) / 2 + 0.5, o.y);
    m.block(e, 6.4, 0, 336, 3, 30, 1.6, false, P);
  }
  m.cone(o, 0, 0, 372, 5.6, 1.6, 10, P);
  m.paint(DARK);
  m.drum(o, 0, 0, 382, 1.3, 0.8, 34, P);
  m.drum(o, 0, 0, 416, 0.6, 0.12, 27, P);
}
/** The one with the crown of steel suns. For eleven months it was the tallest thing anybody had made. */
function chrysler(m: Mason, o: Plot) {
  m.paint(BRICK);
  for (const [w, y, h] of [
    [62, -2, 62],
    [48, 60, 40],
    [34, 100, 116],
  ] as const)
    m.block(o, 0, 0, y, w, h, w * 0.96, y < 60, G);
  m.paint(DARK);
  for (const s of [-1, 1]) {
    m.block(o, s * 17.1, 0, 100, 0.3, 116, 7, false, P);
    m.block(o, 0, s * 16.5, 100, 7, 116, 0.3, false, P);
  }
  m.paint(CHROME);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      m.block(o, a * 18.6, b * 18, 208, 5, 1.6, 1.6, false, P);
  for (let i = 0; i < 7; i++) {
    const w = 30 - i * 3.9,
      y = 216 + i * 8.2;
    m.paint(CHROME);
    m.block(o, 0, 0, y, w, 8.4, w, false, P);
    m.cone(o, 0, 0, y + 8.2, w * 0.56, w * 0.42, 3, P);
    m.paint([255, 232, 170]);
    for (let q = 0; q < 4; q++) {
      const e = turn(o.x, o.z, Math.atan2(o.s, o.c) + (q * Math.PI) / 2, o.y);
      for (const b of [-0.3, 0, 0.3])
        m.block(e, w / 2 + 0.05, b * w, y + 2, 0.14, 3.4, w * 0.13, false, P);
    }
  }
  m.paint(CHROME);
  m.cone(o, 0, 0, 273, 2.6, 0.1, 46, P);
}
/** A slab of green glass on the river, and a hall whose roof sags in the middle. Flags in front, one for everybody. */
function nations(m: Mason, o: Plot) {
  m.paint(GREEN);
  m.block(o, 0, 0, -1, 86, 155, 21, true, G);
  m.paint([236, 236, 230]);
  for (const s of [-1, 1]) m.block(o, s * 43.6, 0, -1, 1.6, 156, 22, false, P);
  for (let i = 0; i < 24; i++) {
    const a = -70 + i * 6.2;
    m.paint(STEEL);
    m.drum(o, a, -46, 0, 0.09, 0.06, 9, P);
    m.paint(PAINT[i % 6]! as unknown as number[]);
    m.block(o, a + 1.1, -46, 7.2, 2, 1.3, 0.05, false, P);
  }
}
/** An aircraft carrier that has been parked for forty years without a ticket. */
function carrier(m: Mason, o: Plot) {
  m.paint(NAVY);
  m.block(o, 0, 0, -6, 236, 16, 28, true, P);
  m.block(o, -4, -3, 10, 262, 1.6, 42, true, P);
  m.cone(turn(o.x, o.z, Math.atan2(o.s, o.c), o.y), -118, 0, -6, 12, 16, 16, P);
  m.paint([232, 230, 224]);
  m.block(o, -4, -3, 11.65, 240, 0.06, 0.7, false, P);
  m.paint(NAVY);
  m.block(o, 10, 14, 11, 36, 9, 8, true, G);
  m.block(o, 8, 14, 20, 20, 7, 7, false, G);
  m.drum(o, 4, 14, 27, 1.2, 0.7, 18, P);
  m.block(o, 4, 14, 38, 0.6, 0.6, 14, false, P);
  m.paint(STEEL);
  for (const a of [-90, -66, -44, 60, 84]) {
    m.block(o, a, -4, 12.4, 13, 1.5, 1.6, false, P);
    m.block(o, a + 1, -4, 12.9, 3.6, 0.3, 10, false, P);
    m.block(o, a + 5.6, -4, 13.4, 1.8, 2.4, 0.3, false, P);
  }
}
/** Two and a half thousand steps to nowhere, in copper. */
function vessel(m: Mason, o: Plot, col: CollisionWorld) {
  for (let i = 0; i < 8; i++) {
    const y = i * 5.6,
      r = 9 + i * 1.75;
    m.paint(COPPER);
    for (let a = 0; a < 10; a++) {
      const e = turn(o.x, o.z, (a / 10) * Math.PI * 2 + (i % 2) * 0.31, o.y),
        n = r * 0.32;
      m.slab(
        turn(
          e.x + e.c * r,
          e.z + e.s * r,
          Math.atan2(e.s, e.c) + Math.PI / 2,
          o.y,
        ),
        -n,
        y,
        n,
        y + 5.6,
        0,
        2.6,
        0.5,
        P,
      );
      m.slab(
        turn(
          e.x + e.c * r,
          e.z + e.s * r,
          Math.atan2(e.s, e.c) + Math.PI / 2,
          o.y,
        ),
        -n,
        y + 5.6,
        n,
        y,
        0,
        2.6,
        0.5,
        P,
      );
      m.block(e, r, 0, y + 5.2, 3.2, 0.7, n * 1.2, false, P);
    }
  }
  col.addBox(o.x, o.z, 20, 20, 0, o.y, o.y + 46);
}
/** Advertisements for things nobody can buy any more, twenty metres high and wide awake. */
function times(m: Mason, at: (x: number, z: number, yaw?: number) => Plot) {
  let i = 0;
  for (const [x, z, yaw, w, h, y] of [
    [-32, -935, 0.506, 22, 16, 14],
    [-14, -968, 0.506, 20, 26, 10],
    [-118, -850, 0.3, 24, 14, 12],
    [-132, -820, 0.3, 20, 24, 16],
    [-6, -905, 1.75, 16, 20, 12],
    [-86, -930, 1.75, 18, 14, 20],
    [-70, -958, 1.75, 16, 22, 8],
    [-20, -850, 1.9, 18, 18, 14],
  ] as const) {
    const o = at(x, z, yaw);
    m.paint(DARK);
    m.block(o, 0, 0, y - 0.6, w + 1.2, h + 1.2, 0.9, false, P);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) {
        m.paint(
          PAINT[(i * 5 + r * 3 + c * (i + 1)) % 6]! as unknown as number[],
        );
        for (const s of [-1, 1])
          m.block(
            o,
            (c - 1.5) * (w / 4),
            s * 0.5,
            y + r * (h / 4),
            w / 4 - 0.3,
            h / 4 - 0.3,
            0.1,
            false,
            P,
          );
      }
    i++;
  }
}
/** What it takes to hold up a sky: four legs, a screw as thick as a tree, and somebody who believes in it. */
function jack(m: Mason, o: Plot, col: CollisionWorld) {
  m.paint(YELLOW);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      m.slab(
        turn(o.x, o.z, Math.atan2(b, a), o.y),
        0.8,
        7,
        4.2,
        0,
        0,
        0.5,
        0.5,
        P,
      );
    }
  m.block(o, 0, 0, 6.4, 2.4, 1.6, 2.4, true, P);
  m.paint(CHROME);
  m.drum(o, 0, 0, 0.3, 0.55, 0.55, 17, P);
  m.paint(DARK);
  m.drum(o, 0, 0, 17.2, 2.2, 2.6, 0.7, P);
  m.block(o, 0, 0, 0, 5, 0.3, 5, true, P);
  col.addBox(o.x, o.z, 2.2, 2.2, 0, o.y, o.y + 9);
}
/** She is five kilometres away and still the first thing one looks for. */
function liberty(m: Mason, o: Plot) {
  m.paint([150, 142, 126]);
  m.block(o, 0, 0, -4, 110, 14, 110, false, P);
  m.block(o, 0, 0, 10, 30, 37, 30, false, ST);
  m.paint(GREEN);
  m.cone(o, 0, 0, 47, 7.4, 4, 26, P);
  m.drum(o, 0, 0, 73, 3.6, 2.6, 6, P);
  m.drum(o, 0, 0, 79, 1.9, 1.7, 5, P);
  for (let i = -3; i <= 3; i++) {
    const e = turn(o.x, o.z, Math.atan2(o.s, o.c) + i * 0.42, o.y);
    m.slab(e, 1.6, 83, 5, 87, 0, 0.3, 0.3, P);
  }
  m.slab(o, 0, 76, 5, 89, 2, 1.5, 1.5, P);
  m.paint(YELLOW);
  m.cone(o, 5.2, 2, 90, 1.4, 0.2, 4, P);
}
function bridge(m: Mason, x: number, z: number, yaw: number, n: number) {
  const o = turn(x, z, yaw, 0);
  m.paint([112, 100, 92]);
  m.block(o, n * 150, 0, 38, n * 330, 3, 26, false, P);
  for (let i = 0; i < n; i++) {
    const a = 40 + i * 300;
    for (const s of [-1, 1]) {
      m.block(o, a, s * 13, -12, 8, 118, 5, false, P);
      m.cone(o, a, s * 13, 106, 3, 0.4, 14, P);
      for (const q of [-1, 1])
        m.slab(o, a, 100, a + q * 150, 46, s * 13, 2.4, 2.4, P);
    }
    m.block(o, a, 0, 84, 6, 6, 26, false, P);
  }
}
/** The other end of the island: a second mountain range, and one tower above it. */
function downtown(m: Mason) {
  const tone = [
    [128, 140, 156],
    [160, 152, 138],
    [104, 118, 136],
    [182, 172, 154],
  ];
  for (let i = 0; i < 60; i++) {
    const q = Math.sin(i * 12.9898) * 43758.5453,
      r = q - Math.floor(q),
      x = -2900 + r * 1500,
      z = 4100 + ((i * 149) % 1300),
      tall =
        70 +
        ((i * 67) % 210) *
          Math.max(0.35, 1 - Math.hypot(x + 2150, z - 4700) / 1100);
    m.paint(tone[i % 4]!);
    m.block(
      turn(x, z, 0.3, 0),
      0,
      0,
      -10,
      36 + r * 24,
      tall + 20,
      36 + ((i * 7) % 22),
      false,
      G,
    );
  }
  const o = turn(-2400, 4150, 0.3, 0);
  m.paint([140, 160, 184]);
  m.cone(o, 0, 0, -5, 42, 30, 422, G);
  m.paint(STEEL);
  m.drum(o, 0, 0, 417, 3, 0.4, 124, P);
}
