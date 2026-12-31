import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {CRANE, NEEDLE, RAIL, RAIL_Y} from './layout.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  STEEL = [196, 202, 208],
  PALE = [214, 208, 194],
  SILVER = [178, 188, 198],
  GOLD = [208, 164, 74],
  WHITE = [236, 232, 222],
  DARK = [62, 64, 70],
  YELLOW = [226, 170, 40],
  SAND = [212, 184, 138],
  BLUE = [96, 128, 146];

/** The skyline of Dubai that no map can draw: the Needle, the two blades, the ring, the frame, the mosque, a crane, and the bridge of the metro. */
export function raiseDubai(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  needle(m, at(NEEDLE.x, NEEDLE.z));
  blade(m, at(357.6, -296, 0.5), 320);
  blade(m, at(244, -281, 0.5), 355);
  ring(m, at(202, -465, 0.6));
  frame(m, at(2046, -2271, 0.35));
  mosque(m, at(-1461, -2099, 0.72));
  crane(m, at(CRANE.x, CRANE.z));
  rail(m, col);
  return m.finish(material);
}

/** Six hundred metres in steps, each narrower than the last, with three wings that end one after the other. */
function needle(m: Mason, o: Plot) {
  m.paint(PALE);
  m.drum(o, 0, 0, -3, NEEDLE.r + 9, NEEDLE.r + 9, 6, P);
  m.disc(o, 0, 0, 3, NEEDLE.r + 9, P);
  const steps: [number, number, number][] = [
    [3, NEEDLE.shaft, NEEDLE.r],
    [NEEDLE.shaft, 392, 19],
    [392, 452, 14.5],
    [452, 505, 10],
    [505, 548, 6],
  ];
  steps.forEach(([a, b, r], i) => {
    m.paint(SILVER, i * 3 + 7);
    m.drum(o, 0, 0, a, r, r, b - a, G, i ? 0 : NEEDLE.shaft);
    m.paint(STEEL);
    m.disc(o, 0, 0, b, r, P);
    m.drum(o, 0, 0, b, r + 0.3, r + 0.3, 1.2, P);
    for (let y = a + 24; y < b; y += 24)
      m.drum(o, 0, 0, y, r + 0.35, r + 0.35, 1.1, P);
  });
  for (let k = 0; k < 3; k++) {
    const a = -Math.PI / 2 + (k * Math.PI * 2) / 3;
    for (const [d, h, r] of [
      [27, 262 - k * 34, 11],
      [38, 176 - k * 26, 9],
      [47, 96 - k * 16, 7],
    ] as const) {
      const x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      m.paint(SILVER, k * 5 + d);
      m.drum(o, x, z, -2, r, r, h + 2, G, h);
      m.paint(STEEL);
      m.disc(o, x, z, h, r, P);
      m.drum(o, x, z, h, r + 0.25, r + 0.25, 1, P);
      for (let y = 24; y < h; y += 24)
        m.drum(o, x, z, y, r + 0.3, r + 0.3, 0.9, P);
    }
  }
  m.paint(STEEL);
  m.drum(o, 0, 0, 548, 2.2, 0.3, NEEDLE.top - 548, P);
}
/** An office tower with a slanted top, three-cornered like a blade. */
function blade(m: Mason, o: Plot, h: number) {
  m.paint(SILVER);
  m.block(o, 0, 0, -3, 30, h * 0.88 + 3, 26, true, G);
  m.paint(STEEL);
  for (const s of [-1, 1])
    m.block(o, s * 15.4, 0, -3, 1.6, h * 0.9 + 3, 27.5, false, P);
  m.paint(SILVER);
  for (let k = 0; k < 8; k++)
    m.block(
      o,
      -15 + (k + 1) * 1.7,
      0,
      h * 0.88 + k * h * 0.0085,
      30 - (k + 1) * 3.4 + 3.4,
      h * 0.0088,
      26 - k * 2.6,
      false,
      G,
    );
  m.paint(STEEL);
  m.drum(o, 0, 0, h * 0.94, 0.8, 0.2, h * 0.12, P);
}
/** An oval ring on a green hill, covered in writing. */
function ring(m: Mason, o: Plot) {
  m.paint([96, 122, 78]);
  m.drum(o, 0, 0, -2, 40, 26, 11, P, 7);
  m.disc(o, 0, 0, 9, 26, P);
  const N = 40,
    R = 27,
    H = 34,
    T = 8,
    Y = 9 + H;
  const q = (i: number): [number, number] => {
    const a = (i / N) * Math.PI * 2;
    return [Math.cos(a) * R, Y + Math.sin(a) * H];
  };
  for (let i = 0; i < N; i++) {
    const [a0, y0] = q(i),
      [a1, y1] = q(i + 1),
      k = 0.5 + 0.12 * Math.sin((i / N) * 6.28);
    m.paint(i % 5 === 2 ? DARK : STEEL);
    m.block(
      o,
      (a0 + a1) / 2,
      0,
      Math.min(y0, y1) - 3,
      7,
      Math.abs(y1 - y0) + 6,
      T * 2 * k + 5,
      false,
      P,
    );
  }
}
/** A picture frame a hundred and fifty metres high, with the city for a picture. */
function frame(m: Mason, o: Plot) {
  m.paint(GOLD);
  for (const s of [-1, 1]) m.block(o, s * 42, 0, -3, 12, 150, 12, true, P);
  m.block(o, 0, 0, 0, 96, 9, 16, true, P);
  m.block(o, 0, 0, 138, 96, 12, 12, false, P);
  m.paint(BLUE);
  for (const s of [-1, 1])
    for (let y = 14; y < 134; y += 12)
      m.block(o, s * 42, 0, y, 12.4, 5, 8, false, G);
  m.block(o, 0, 0, 141, 74, 5, 12.4, false, G);
}
function mosque(m: Mason, o: Plot) {
  m.paint(WHITE);
  m.block(o, 0, 0, -3, 30, 13, 34, true, SKIN.stone);
  m.drum(o, 0, 0, 10, 8.5, 8.5, 5, SKIN.stone);
  m.dome(o, 0, 0, 15, 8.4, 9);
  m.drum(o, 0, 0, 24, 0.3, 0.05, 3, P);
  for (const b of [-13, 13]) {
    m.block(o, 17, b, -2, 5, 24, 5, true, SKIN.stone);
    m.drum(o, 17, b, 22, 2, 2, 12, SKIN.stone);
    m.drum(o, 17, b, 30, 2.8, 2.8, 0.7, P);
    m.dome(o, 17, b, 34, 2, 3.4);
    m.drum(o, 17, b, 37, 0.15, 0.03, 2, P);
  }
  for (const [a, b] of [
    [-10, -11],
    [-10, 11],
    [10, -11],
    [10, 11],
  ] as const)
    m.dome(o, a, b, 10, 2.8, 3);
}
/** The tower crane that Noor has not left since the first night. */
function crane(m: Mason, o: Plot) {
  m.paint(YELLOW);
  for (const a of [-1.3, 1.3])
    for (const b of [-1.3, 1.3])
      m.block(o, a, b, -1, 0.34, 118, 0.34, false, P);
  for (let y = 0; y < 116; y += 3) {
    m.block(o, 0, 1.3, y, 2.8, 0.18, 0.18, false, P);
    m.block(o, 0, -1.3, y, 2.8, 0.18, 0.18, false, P);
    m.slab(o, -1.3, y, 1.3, y + 3, 1.3, 0.16, 0.16, P);
    m.slab(o, -1.3, y + 3, 1.3, y, -1.3, 0.16, 0.16, P);
  }
  m.block(o, 0, 0, -3, 7, 4, 7, true, P);
  m.paint(WHITE);
  m.block(o, 1.8, 2.6, 113, 3, 3, 2.4, false, G);
  m.paint(YELLOW);
  for (const b of [-0.8, 0.8]) m.block(o, 18, b, 117, 72, 0.4, 0.3, false, P);
  m.block(o, 18, 0, 119, 72, 0.3, 0.3, false, P);
  for (let a = -16; a < 54; a += 4) {
    m.slab(o, a, 117.3, a + 2, 119, 0, 1.4, 0.16, P);
    m.slab(o, a + 2, 119, a + 4, 117.3, 0, 1.4, 0.16, P);
  }
  m.paint(DARK);
  m.block(o, -16, 0, 113.5, 6, 4, 3, false, P);
  m.drum(o, 44, 0, 70, 0.06, 0.06, 47, P);
  m.block(o, 44, 0, 68, 1.2, 2, 1.2, false, P);
  m.paint(YELLOW);
  m.block(o, 0, 0, 119, 0.5, 9, 0.5, false, P);
}
/** Points of the bridge that lie over a street: no pier there. */
const OVER_ROAD = new Set([4, 7, 9, 10, 11]);
function rail(m: Mason, col: CollisionWorld) {
  for (let i = 1; i < RAIL.length; i++) {
    const [ax, az] = RAIL[i - 1]!,
      [bx, bz] = RAIL[i]!,
      l = Math.hypot(bx - ax, bz - az),
      yaw = Math.atan2(bz - az, bx - ax),
      ga = col.ground(ax, az),
      gb = col.ground(bx, bz),
      o = turn((ax + bx) / 2, (az + bz) / 2, yaw, 0);
    m.paint(SAND);
    m.slab(
      o,
      -l / 2 - 0.3,
      ga + RAIL_Y,
      l / 2 + 0.3,
      gb + RAIL_Y,
      0,
      9,
      1.4,
      P,
    );
    for (const s of [-1, 1])
      m.slab(
        o,
        -l / 2 - 0.3,
        ga + RAIL_Y + 0.9,
        l / 2 + 0.3,
        gb + RAIL_Y + 0.9,
        s * 4.4,
        0.4,
        0.9,
        P,
      );
    if (!OVER_ROAD.has(i - 1)) {
      const p = turn(ax, az, yaw, ga);
      m.drum(p, 0, 0, -2, 1.1, 1.1, RAIL_Y, P, RAIL_Y);
      m.block(p, 0, 0, RAIL_Y - 2.2, 2, 1.2, 7, false, P);
    }
  }
}
