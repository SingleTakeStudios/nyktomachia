import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {raiseSpans} from '../realcity/spans.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  ST = SKIN.stone,
  ORANGE = [196, 62, 40],
  CONCRETE = [186, 182, 172],
  ROSE = [206, 160, 124],
  DOME = [196, 122, 84],
  PALE = [232, 228, 216],
  CREAM = [240, 224, 180],
  BRICK = [146, 84, 66],
  DARK = [70, 74, 80];
/** The middle of the bridge at a given z: it runs a little west of north. */
export const DECK = (z: number) =>
    z > -1330
      ? -2235 + ((z + 628) / 702) * 65
      : -2300 + ((z + 1330) / 1055) * 98,
  TOWERS = [-1110, -2378] as const;

/** What no map can draw in San Francisco: the red bridge, the ruin that was built as a ruin, the cable cars, the prison on its rock, and the skyline behind the hills. */
export function raiseSanfrancisco(
  col: CollisionWorld,
  material: THREE.Material,
  props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  raiseSpans(m, col, CONCRETE);
  golden(m);
  palace(m, at(318, 120));
  fort(m, at(-2211, -722, 0.55));
  car(col, props, 2392, -127, -0.153);
  car(col, props, 1262, 1330, -0.154);
  prison(m, turn(2500, -2500, 0.6, col.ground(2500, -2500)));
  pyramid(m, turn(4333, 977, 0.15, 5));
  coit(m, turn(4068, 178, 0, 0));
  sutro(m, turn(-70, 5416, 0.5, 0));
  skyline(m);
  return m.finish(material);
}
/** Two towers of two hundred and twenty-seven metres, two cables as thick as a man is tall, and a rope every fifteen metres. */
function golden(m: Mason) {
  const lean = (z: number) => Math.atan2(-1, (DECK(z - 5) - DECK(z + 5)) / 10),
    hang = (z: number) => {
      const [a, b] = TOWERS;
      if (z > a) {
        const t = (z - a) / 345;
        return 222 - 158 * t + 60 * t * (t - 1);
      }
      if (z < b) return 222 - (b - z) * 0.52;
      const t = (z - b) / (a - b);
      return 72 + 150 * (2 * t - 1) ** 2;
    };
  for (const z of TOWERS) {
    const o = turn(DECK(z), z, lean(z), 0);
    m.paint(CONCRETE);
    m.block(o, 0, 0, -30, 26, 38, 48, true, P);
    m.paint(ORANGE);
    for (const s of [-1, 1]) {
      const b = s * 15.6;
      m.block(o, 0, b, 8, 13, 64, 7.4, true, P);
      m.block(o, 0, b, 72, 11, 50, 6.4, false, P);
      m.block(o, 0, b, 122, 9.4, 44, 5.6, false, P);
      m.block(o, 0, b, 166, 8, 36, 4.8, false, P);
      m.block(o, 0, b, 202, 6.6, 25, 4.2, false, P);
    }
    for (const [y, h] of [
      [96, 9],
      [136, 8.4],
      [172, 7.6],
      [204, 7],
      [220, 6],
    ] as const)
      m.block(o, 0, 0, y, 5.4, h, 29, false, P);
    for (const [y0, y1] of [
      [14, 36],
      [36, 58],
    ] as const)
      for (const s of [-1, 1]) {
        const q = turn(o.x, o.z, Math.atan2(o.s, o.c) + Math.PI / 2, 0);
        m.slab(q, -13 * s, y0, 13 * s, y1, 0, 3, 3, P);
      }
  }
  for (let z = -765; z > -2530; z -= 15) {
    const a = turn(DECK(z), z, lean(z), 0),
      y0 = hang(z),
      y1 = hang(z - 15);
    m.paint(ORANGE);
    for (const s of [-1, 1]) {
      m.slab(a, 0, y0, 15.05, y1, s * 14.6, 1, 1, P);
      if (y0 > 70) m.block(a, 0, s * 14.6, 67, 0.22, y0 - 67.4, 0.22, false, P);
      m.block(a, 7.5, s * 13.9, 58.6, 15.1, 7.6, 0.7, false, P);
      m.slab(a, 0, 58.8, 7.5, 66, s * 14.3, 0.7, 0.7, P);
      m.slab(a, 7.5, 66, 15, 58.8, s * 14.3, 0.7, 0.7, P);
    }
    m.block(a, 0, 0, 58.6, 0.8, 1.2, 28, false, P);
  }
  m.paint(CONCRETE);
  for (const z of [-765, -640])
    for (const s of [-1, 1])
      m.block(
        turn(DECK(z), z, lean(z), 0),
        0,
        s * 17.4,
        -4,
        16,
        78,
        6,
        true,
        ST,
      );
}
/** Built in 1915 to look as if it had been standing for two thousand years. */
function palace(m: Mason, o: Plot) {
  for (let i = 0; i < 8; i++) {
    const e = turn(o.x, o.z, (i / 8) * Math.PI * 2 + Math.PI / 8, o.y);
    m.paint(ROSE);
    m.block(e, 19, 0, -1, 7, 23, 6, true, P);
    for (const s of [-1, 1]) m.drum(e, 24, s * 2.6, 0, 1, 0.85, 19, P, 19);
    m.block(e, 21.5, 0, 19, 10, 3.4, 9, false, P);
    m.paint(DOME);
    m.block(e, 24.4, 0, 22.4, 2, 5, 2, false, P);
  }
  m.paint(ROSE);
  m.drum(o, 0, 0, 22, 21, 21, 7, P);
  m.drum(o, 0, 0, 29, 18.6, 18.6, 6, P);
  m.paint(DOME);
  for (let i = 0; i < 8; i++) {
    const a = ((i / 8) * Math.PI) / 2,
      b = (((i + 1) / 8) * Math.PI) / 2;
    m.drum(
      o,
      0,
      0,
      35 + Math.sin(a) * 14,
      Math.cos(a) * 17.6,
      Math.max(0.2, Math.cos(b) * 17.6),
      (Math.sin(b) - Math.sin(a)) * 14 + 0.02,
      P,
    );
  }
  for (let i = -9; i <= 9; i++)
    if (Math.abs(i) > 2) {
      const e = turn(o.x, o.z, Math.PI + i * 0.15, o.y);
      m.paint(ROSE);
      for (const r of [52, 59]) m.drum(e, r, 0, -1, 0.95, 0.85, 14, P, 14);
      m.block(e, 55.5, 0, 13, 9.4, 2.4, 9.4, false, P);
    }
}
/** The brick fort below the bridge, which has never fired at anybody. */
function fort(m: Mason, o: Plot) {
  m.paint(BRICK);
  for (const [a, b, w, d] of [
    [0, -22, 66, 11],
    [0, 22, 66, 11],
    [-28, 0, 11, 34],
    [28, 0, 11, 34],
  ] as const) {
    m.block(o, a, b, -2, w, 15, d, true, ST);
  }
  m.paint(PALE);
  m.drum(o, -26, 20, 13, 1.4, 1.2, 6, P);
  m.paint(DARK);
  m.cone(o, -26, 20, 19, 1.8, 0.2, 1.6, P);
}
/** A cable car, across the plot's own x axis. */
function car(
  col: CollisionWorld,
  props: PropSpot[],
  x: number,
  z: number,
  yaw: number,
) {
  const S = Math.cos(yaw),
    C = Math.sin(yaw),
    y = col.ground(x, z);
  props.push({kind: 'cablecar', x, z, yaw: Math.PI / 2 - yaw, scale: 1});
  for (const k of [-3.2, -1.1, 1.1, 3.2])
    col.addCircle(x + S * k, z + C * k, 1.25, y + 3.2);
}
/** Alcatraz: a long house on a rock, a lighthouse, and a very good view of everything one cannot have. */
function prison(m: Mason, o: Plot) {
  m.paint([122, 116, 98]);
  m.drum(o, 0, 0, -8, 78, 52, 30, P, 22);
  m.paint(CREAM);
  m.block(o, 0, 0, 20, 74, 15, 26, true, ST);
  m.paint(PALE);
  m.drum(o, -46, 4, 20, 2.6, 2, 24, P);
  m.paint(DARK);
  m.drum(o, -46, 4, 44, 2.2, 2.2, 3, G);
  m.cone(o, -46, 4, 47, 2.4, 0.2, 2, P);
  m.paint(CREAM);
  m.drum(o, 40, -8, 18, 3.4, 3.4, 20, P);
}
function pyramid(m: Mason, o: Plot) {
  m.paint(PALE);
  for (let i = 0; i < 16; i++) {
    const w = 46 * (1 - i / 17);
    m.block(o, 0, 0, i * 13, w, 13.1, w, false, i < 14 ? G : P);
  }
  m.cone(o, 0, 0, 208, 3, 0.2, 52, P);
}
function coit(m: Mason, o: Plot) {
  m.paint([96, 104, 76]);
  m.cone(o, 0, 0, -5, 320, 90, 92, P);
  m.paint(PALE);
  m.drum(o, 0, 0, 84, 6.5, 6, 58, ST);
  m.drum(o, 0, 0, 142, 5.4, 5.4, 7, ST);
}
/** Three legs on a hill, which most mornings stand on nothing but fog. */
function sutro(m: Mason, o: Plot) {
  m.paint([104, 112, 82]);
  m.cone(o, 0, 0, -10, 1500, 160, 262, P);
  for (let i = 0; i < 3; i++) {
    const e = turn(o.x, o.z, (i / 3) * Math.PI * 2, 0);
    m.paint(ORANGE);
    m.slab(e, 23, 250, 9, 420, 0, 4, 4, P);
    m.paint(PALE);
    m.slab(e, 9, 420, 16, 486, 0, 3.6, 3.6, P);
    m.paint(ORANGE);
    m.block(e, 16, 0, 486, 1.6, 66, 1.6, false, P);
  }
  m.paint(PALE);
  for (const [y, w] of [
    [310, 32],
    [420, 20],
    [484, 32],
  ] as const)
    m.block(o, 0, 0, y, w, 4, w, false, P);
}
function skyline(m: Mason) {
  const tone = [
    [128, 138, 150],
    [156, 150, 140],
    [104, 116, 132],
    [178, 170, 156],
  ];
  for (let i = 0; i < 46; i++) {
    const q = Math.sin(i * 12.9898) * 43758.5453,
      r = q - Math.floor(q),
      x = 3750 + r * 1300,
      z = 850 + ((i * 97) % 1400),
      tall =
        70 +
        ((i * 53) % 130) *
          Math.max(0.4, 1 - Math.hypot(x - 4500, z - 1350) / 900);
    m.paint(tone[i % 4]!);
    m.block(
      turn(x, z, 0.14, 0),
      0,
      0,
      -10,
      34 + r * 22,
      tall + 20,
      34 + ((i * 7) % 20),
      false,
      G,
    );
  }
}
