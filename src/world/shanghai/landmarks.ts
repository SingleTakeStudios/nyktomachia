import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {RAMP} from './layout.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  ST = SKIN.stone,
  STEEL = [198, 204, 210],
  SILVER = [168, 184, 196],
  BLUE = [120, 152, 176],
  ROSE = [176, 72, 96],
  GREY = [150, 152, 156],
  SAND = [206, 192, 164],
  GREEN = [70, 122, 98],
  CONCRETE = [172, 170, 164],
  RED = [196, 52, 44],
  GOLD = [212, 172, 88];

/** The skyline of Shanghai that no map can draw: the Pearl, the three great towers, the clock on the Bund, the green roof, and a footbridge that ends in the air. */
export function raiseShanghai(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  pearl(m, at(16, -437));
  dragon(m, at(603, 263));
  opener(m, at(766, 158, -0.09));
  pagoda(m, at(619, 73));
  clockHouse(m, at(-924.1, 66.5, 0.08));
  greenRoof(m, at(-940, -347, 0.12));
  footbridge(m);
  return m.finish(material);
}
/** A ball, drawn as rings. */
function ball(m: Mason, o: Plot, y: number, r: number, kind: number) {
  const N = 14;
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + (i / N) * Math.PI,
      b = -Math.PI / 2 + ((i + 1) / N) * Math.PI;
    m.drum(
      o,
      0,
      0,
      y + Math.sin(a) * r,
      Math.max(0.05, Math.cos(a) * r),
      Math.max(0.05, Math.cos(b) * r),
      (Math.sin(b) - Math.sin(a)) * r,
      kind,
    );
  }
}
/** Three columns, three slanted legs, and pearls of every size on a string: 468 metres. */
function pearl(m: Mason, o: Plot) {
  m.paint(CONCRETE);
  m.drum(o, 0, 0, -3, 46, 40, 9, P, 5);
  m.disc(o, 0, 0, 6, 40, P);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.5,
      c = Math.cos(a),
      s = Math.sin(a);
    m.paint(STEEL);
    m.drum(o, c * 9, s * 9, 0, 4.5, 4.5, 262, P, 262);
    const leg = turn(o.x, o.z, a, o.y);
    for (let i = 0; i < 10; i++)
      m.slab(
        leg,
        48 - i * 4.2,
        i * 9,
        48 - (i + 1) * 4.2,
        (i + 1) * 9,
        0,
        6,
        6,
        P,
      );
    for (const y of [118, 142, 166, 190, 214]) {
      m.paint(ROSE);
      m.drum(o, c * 9, s * 9, y - 5, 5.6, 5.6, 9, P);
    }
  }
  m.paint(ROSE, 11);
  ball(m, o, 93, 25, G);
  ball(m, o, 263, 22.5, G);
  ball(m, o, 342, 8, G);
  m.paint(STEEL);
  for (const [y, r] of [
    [93, 25.6],
    [263, 23.1],
  ] as const)
    for (const d of [-4, 0, 4])
      m.drum(
        o,
        0,
        0,
        y + d,
        Math.sqrt(r * r - d * d),
        Math.sqrt(r * r - d * d),
        1,
        P,
      );
  m.drum(o, 0, 0, 284, 4, 3.4, 52, P);
  m.drum(o, 0, 0, 349, 2.6, 1.6, 50, P);
  m.paint(RED);
  m.drum(o, 0, 0, 399, 1.3, 0.2, 69, P);
}
/** The tallest of them, 632 metres, twisted as if somebody had taken it by the top. */
function dragon(m: Mason, o: Plot) {
  const N = 42,
    H = 632,
    r = (y: number) => 41 - 21 * (y / H) ** 1.1;
  for (let i = 0; i < N; i++) {
    const y = (i / N) * H,
      h = H / N,
      a = i * 0.05;
    m.paint(i % 7 === 6 ? STEEL : SILVER, 9 + i);
    m.drum(
      o,
      0,
      0,
      y - (i ? 0 : 3),
      r(y),
      r(y + h),
      h + (i ? 0 : 3),
      G,
      i ? 0 : H,
    );
    if (i % 7 === 6) {
      m.paint(STEEL);
      m.drum(o, 0, 0, y + h - 1, r(y + h) + 0.6, r(y + h) + 0.6, 1.4, P);
    }
    m.paint(STEEL);
    const R = r(y + h / 2) - 0.6,
      q = turn(o.x + Math.cos(a) * R, o.z + Math.sin(a) * R, a, o.y);
    m.block(q, 0, 0, y, 5, h + 0.4, 3.4, false, P);
  }
  m.paint(STEEL);
  m.disc(o, 0, 0, H - 22, 20, P);
  m.disc(o, 0, 0, H - 22, 20, P, true);
}
/** Four hundred and ninety-two metres, with a hole at the top that everybody calls the bottle opener. */
function opener(m: Mason, o: Plot) {
  const N = 20,
    H = 428;
  for (let i = 0; i < N; i++) {
    const y = (i / N) * H,
      d = 58 - 40 * (i / N) ** 1.5;
    m.paint(BLUE, 21 + i);
    m.block(o, 0, 0, y - (i ? 0 : 3), 58, H / N + (i ? 0 : 3), d, true, G);
  }
  m.paint(BLUE, 60);
  for (const s of [-1, 1])
    for (let k = 0; k < 6; k++)
      m.block(
        o,
        s * (26.5 - k * 0.9 + 0.4 * k),
        0,
        H + k * 8,
        7 + k * 1.1,
        8,
        16 - k,
        false,
        G,
      );
  m.paint(STEEL);
  m.block(o, 0, 0, 474, 58, 18, 11, false, G);
  m.block(o, 0, 0, 427.5, 58, 1.2, 18, false, P);
}
/** Four hundred and twenty metres in steps, like a pagoda of steel. */
function pagoda(m: Mason, o: Plot) {
  let y = -3;
  const steps: [number, number][] = [
    [66, 52],
    [56, 50],
    [44, 48.5],
    [40, 47],
    [34, 45],
    [30, 42.5],
    [26, 40],
    [22, 36.5],
    [18, 32],
    [14, 26.5],
    [11, 20],
    [9, 13],
  ];
  steps.forEach(([h, w], i) => {
    m.paint(GREY, 31 + i);
    m.block(o, 0, 0, y, w, h, w * 0.62, i < 6, G);
    m.block(o, 0, 0, y, w * 0.62, h, w, i < 6, G);
    m.block(o, 0, 0, y, w * 0.84, h, w * 0.84, i < 6, G);
    y += h;
    m.paint(STEEL);
    for (const [a, b] of [
      [1.05, 0.66],
      [0.66, 1.05],
      [0.89, 0.89],
    ] as const)
      m.block(o, 0, 0, y - 1.3, w * a, 1.5, w * b, false, P);
  });
  m.paint(STEEL);
  m.drum(o, 0, 0, y, 3, 0.2, 420 - y, P);
}
/** The clock tower of the customs house, on top of the bank palaces. */
function clockHouse(m: Mason, o: Plot) {
  m.paint(SAND, 3);
  m.block(o, 0, 0, 0, 15, 62, 15, true, ST);
  m.block(o, 0, 0, 62, 12, 16, 12, false, ST);
  m.paint(GOLD);
  for (const [a, b] of [
    [7.6, 0],
    [-7.6, 0],
    [0, 7.6],
    [0, -7.6],
  ] as const)
    m.block(o, a, b, 50, a ? 0.4 : 7, 7, b ? 0.4 : 7, false, P);
  m.paint([240, 238, 226]);
  for (const [a, b] of [
    [7.8, 0],
    [-7.8, 0],
    [0, 7.8],
    [0, -7.8],
  ] as const)
    m.block(o, a, b, 50.7, a ? 0.4 : 5.6, 5.6, b ? 0.4 : 5.6, false, P);
  m.paint(SAND);
  for (let k = 0; k < 4; k++)
    m.block(o, 0, 0, 78 + k * 2, 9 - k * 2, 2, 9 - k * 2, false, ST);
  m.drum(o, 0, 0, 86, 0.3, 0.1, 9, P);
}
/** The steep green pyramid over the hotel where everybody famous once slept. */
function greenRoof(m: Mason, o: Plot) {
  m.paint(SAND, 4);
  m.block(o, 0, 0, 0, 20, 58, 20, true, ST);
  m.paint(GREEN);
  for (let k = 0; k < 12; k++)
    m.block(o, 0, 0, 58 + k * 1.6, 20 - k * 1.6, 1.7, 20 - k * 1.6, false, P);
  m.drum(o, 0, 0, 77, 0.2, 0.1, 6, P);
}
/** They had built the first forty metres of it when things stopped falling down. */
function footbridge(m: Mason) {
  const o = turn(RAMP.x, RAMP.z, Math.atan2(RAMP.dz, RAMP.dx), 0),
    N = 10,
    y = (k: number) => RAMP.y + RAMP.up * k * (0.65 + 0.35 * k);
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * RAMP.l,
      a1 = ((i + 1) / N) * RAMP.l,
      y0 = y(i / N),
      y1 = y((i + 1) / N);
    m.paint(CONCRETE);
    m.slab(o, a0, y0, a1, y1, 0, RAMP.hw * 2, 0.7, P);
    m.paint([232, 190, 50]);
    m.slab(
      o,
      a0 + 0.6,
      y0 + 0.05,
      a0 + 1.6,
      y0 + 0.05 + (y1 - y0) * 0.27,
      0,
      RAMP.hw * 1.6,
      0.1,
      P,
    );
    m.paint(RED);
    for (const s of [-1, 1])
      m.block(
        o,
        (a0 + a1) / 2,
        s * (RAMP.hw + 0.25),
        y0 - 0.6,
        a1 - a0,
        1.5 + (y1 - y0),
        0.4,
        true,
        P,
      );
  }
  m.paint(CONCRETE);
  for (const a of [14, 26, 36])
    for (const b of [-4, 4])
      m.block(o, a, b, 0, 1.6, y(a / RAMP.l) - 0.8, 1.6, false, P);
  m.block(o, RAMP.l - 0.4, 0, 0, 0.8, y(1) - 1.6, RAMP.hw * 2, true, P);
}
