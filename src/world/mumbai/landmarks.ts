import type * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {frame} from '../realcity/ground.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import places from './places.json' with {type: 'json'};

const P = SKIN.plain,
  S = SKIN.stone,
  HONEY = [206, 170, 116],
  BASALT = [120, 112, 104],
  PALE = [226, 214, 190],
  RED = [166, 74, 56],
  TURQUOISE = [92, 140, 132],
  WHITE = [234, 230, 220],
  GREY = [150, 146, 140],
  STEEL = [196, 202, 208],
  DARK = [54, 54, 58];
type Tint = readonly number[];

/** What Mumbai is known by: the station like a cathedral, the hotel like a palace, the gate that was built for a king, the clock tower on the maidan, and the stadium by the bay. */
export function raiseMumbai(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z)),
    mid = (p: number[][], yaw?: number): Plot => {
      const f = frame(p);
      return turn(
        f.x,
        f.z,
        yaw ?? Math.atan2(f.uz, f.ux),
        Math.min(...p.map(q => col.ground(q[0]!, q[1]!))),
      );
    },
    Q = places as unknown as Record<string, number[][]>;
  terminus(m, at(669, 25, -0.1));
  sheds(m, at(664, -190, 1.475));
  palace(m, at(430, 2021, 1.98));
  gateway(m, mid(Q.gateway!));
  clock(m, at(109, 1140));
  stadium(m, at(-340, 110));
  hall(m, mid(Q.hall!));
  return m.finish(material);
}
/** A ribbed dome in courses. */
function bulb(
  m: Mason,
  o: Plot,
  a: number,
  b: number,
  y: number,
  r: number,
  h: number,
  tint: Tint,
) {
  m.paint(tint);
  for (let i = 0; i < 6; i++) {
    const t0 = (i / 6) * 1.5,
      t1 = ((i + 1) / 6) * 1.5;
    m.drum(
      o,
      a,
      b,
      y + Math.sin(t0) * h,
      Math.cos(t0) * r,
      Math.cos(t1) * r,
      (Math.sin(t1) - Math.sin(t0)) * h,
      P,
    );
  }
  m.paint(GREY);
  m.drum(o, a, b, y + h * 0.99, r * 0.09, 0.05, r * 0.7, P);
}
function turret(
  m: Mason,
  o: Plot,
  a: number,
  b: number,
  y: number,
  r: number,
  h: number,
  wall: Tint,
  top: Tint,
) {
  m.paint(wall);
  m.drum(o, a, b, y, r, r, h, S);
  m.paint(GREY);
  m.drum(o, a, b, y + h, r * 1.2, r * 1.2, 0.5, P);
  m.paint(top);
  m.drum(o, a, b, y + h + 0.5, r * 1.1, 0.1, r * 2.4, P);
}
/** The head house: three wings round a court, open to the street, and a high dome over the stairs. */
function terminus(m: Mason, o: Plot) {
  m.paint(HONEY);
  m.block(o, 0, -26, -4, 62, 24, 16, true, S);
  for (const s of [-1, 1]) {
    m.block(o, s * 25, -2, -4, 14, 22, 34, true, S);
    m.paint(RED);
    m.gable(o, s * 25 + 7, 18, 14, 6, 0.8);
    m.gable(o, s * 25 - 7, 18, 14, 6, 0.8);
    m.paint(HONEY);
    for (const b of [-18, 15])
      for (const q of [-7, 7])
        turret(m, o, s * 25 + q, b, -4, 1.7, 28, HONEY, TURQUOISE);
  }
  m.paint(PALE);
  for (const y of [6, 13, 19.6]) {
    m.block(o, 0, -26, y, 63, 0.6, 17, false, P);
    for (const s of [-1, 1])
      m.block(o, s * 25, -2, y - (y > 19 ? 1.6 : 0), 15, 0.6, 35, false, P);
  }
  for (let i = -3; i <= 3; i++) {
    m.paint(BASALT);
    m.block(o, i * 5, -17.6, 0, 1, 6, 1, false, P);
    m.paint(DARK);
    m.block(o, i * 5 + 2.5, -17.8, 0.4, 3.2, 5, 0.3, false, P);
    m.block(o, i * 5 + 2.5, -17.8, 7.4, 2.6, 4.6, 0.3, false, SKIN.glass);
  }
  m.paint(HONEY);
  m.block(o, 0, -24, 20, 15, 9, 15, false, S);
  for (const a of [-7, 7])
    for (const b of [-31, -17])
      turret(m, o, a, b, 20, 1.3, 12, PALE, TURQUOISE);
  m.paint(PALE);
  m.drum(o, 0, -24, 29, 6.6, 6.6, 6, S);
  bulb(m, o, 0, -24, 35, 6.8, 9, BASALT);
  m.paint(PALE);
  m.drum(o, 0, -24, 44.5, 0.8, 0.5, 4.5, P);
}
/** The long roofs over the platforms, on posts. */
function sheds(m: Mason, o: Plot) {
  for (const b of [-11, 11])
    for (let i = 0; i < 9; i++) {
      const a = i * 20 - 90;
      m.paint(STEEL);
      m.block(o, a, b, -2, 0.6, 9, 0.6, true, P);
      m.paint(BASALT);
      m.slab(o, a, 8.2, a + 20, 8.2, b, 15, 0.35, P);
      m.paint(RED);
      m.slab(o, a, 8.7, a + 20, 8.7, b, 1.2, 0.5, P);
    }
}
/** Six floors, a row of bays, a red dome in the middle and a small one at each corner. */
function palace(m: Mason, o: Plot) {
  m.paint(GREY);
  m.block(o, 0, 0, -4, 124, 32, 26, true, S);
  m.paint(PALE);
  for (let i = 0; i < 5; i++)
    m.block(o, 0, 0, 5 + i * 4.8, 125, 0.5, 27, false, P);
  for (let i = -8; i <= 8; i++)
    if (i)
      for (const b of [-13.2, 13.2]) {
        m.paint(WHITE);
        m.drum(o, i * 7, b, 0, 1.9, 1.9, 24, S);
        m.paint(RED);
        m.drum(o, i * 7, b, 24, 2.1, 0.2, 2.6, P);
      }
  m.paint(RED);
  m.roof(o, 0, 28, 122, 25, 6);
  for (const a of [-58, 58])
    for (const b of [-10, 10]) {
      m.paint(GREY);
      m.drum(o, a, b, -4, 5, 5, 36, S);
      bulb(m, o, a, b, 32, 5, 6, RED);
    }
  m.paint(GREY);
  m.block(o, 0, 0, 28, 24, 8, 24, false, S);
  for (const a of [-11, 11])
    for (const b of [-11, 11]) {
      m.paint(PALE);
      m.drum(o, a, b, 36, 2, 2, 5, S);
      bulb(m, o, a, b, 41, 2.2, 3, RED);
    }
  m.paint(PALE);
  m.drum(o, 0, 0, 36, 10, 10, 5, S);
  bulb(m, o, 0, 0, 41, 10.4, 14, RED);
  m.paint(WHITE);
  m.block(o, -78, 4, -4, 30, 84, 26, true, SKIN.glass);
  m.paint(PALE);
  for (let i = 0; i < 20; i++) m.block(o, -78, 4, i * 4, 31, 0.5, 27, false, P); // the tower beside it
}
/** An arch of yellow stone, 26 metres high, with a hall behind it and four turrets. */
function gateway(m: Mason, o: Plot) {
  m.paint(HONEY);
  for (const s of [-1, 1]) {
    m.block(o, s * 9, 0, -4, 6, 24, 11, true, S);
    m.block(o, s * 17.5, 0, -4, 3, 18, 10, true, S);
    m.arch(o, s * 14, 4, 7, 14, 10, 10, S);
  }
  m.arch(o, 0, 12, 11, 20, 11, 20, S);
  m.block(o, 0, 0, 20, 25, 3, 11.6, false, S);
  for (const s of [-1, 1]) m.block(o, s * 16, 0, 13.6, 6.6, 1, 10.6, false, S);
  m.paint(PALE);
  for (const y of [9.6, 19.4, 23])
    m.block(o, 0, 0, y, y < 10 ? 0.1 : 25.6, 0.5, 12.2, false, P);
  for (const a of [-6, 6])
    for (const b of [-5.4, 5.4]) {
      m.paint(HONEY);
      m.drum(o, a, b, 20, 1.2, 1.2, 6.4, S);
      bulb(m, o, a, b, 26.4, 1.3, 1.8, HONEY);
    }
}
/** Eighty metres of stone with a clock on every side, under a crown. */
function clock(m: Mason, o: Plot) {
  m.paint(HONEY);
  m.block(o, 0, 0, -4, 17, 20, 17, true, S);
  m.block(o, 0, 0, 16, 10, 34, 10, false, S);
  m.paint(PALE);
  for (const y of [16, 28, 40, 50])
    m.block(o, 0, 0, y, y < 17 ? 17.8 : 11, 0.7, y < 17 ? 17.8 : 11, false, P);
  m.paint(WHITE);
  for (const [a, b, w, d] of [
    [5.15, 0, 0.2, 5],
    [-5.15, 0, 0.2, 5],
    [0, 5.15, 5, 0.2],
    [0, -5.15, 5, 0.2],
  ] as const)
    m.block(o, a, b, 42, w, 5, d, false, P);
  m.paint(HONEY);
  m.drum(o, 0, 0, 50.7, 4.8, 4, 14, S, 0);
  for (let i = 0; i < 4; i++)
    turret(
      m,
      o,
      i % 2 ? 4.6 : -4.6,
      i > 1 ? 4.6 : -4.6,
      50.7,
      0.9,
      7,
      HONEY,
      PALE,
    );
  m.paint(PALE);
  m.drum(o, 0, 0, 64.7, 4.6, 0.3, 11, P);
  m.paint(GREY);
  m.drum(o, 0, 0, 75.7, 0.2, 0.1, 5, P);
}
/** Three rings of seats under a white roof that stands on its own legs. */
function stadium(m: Mason, o: Plot) {
  for (let i = 0; i < 28; i++) {
    const t = (i / 28) * Math.PI * 2,
      q = turn(o.x + Math.cos(t) * 82, o.z + Math.sin(t) * 82, t, o.y);
    if (i % 7 === 3) continue;
    m.paint(GREY);
    m.block(q, 6, 0, -4, 3, 22, 18.4, true, S);
    for (let k = 0; k < 5; k++) {
      m.paint(k % 2 ? [54, 96, 160] : [70, 118, 182]);
      m.block(
        q,
        3 - k * 3,
        0,
        -4,
        3.2,
        19 - k * 3.3,
        18.6 - k * 0.6,
        k === 4,
        P,
      );
    }
    m.paint(WHITE);
    m.slab(q, -12, 27, 9, 24, 0, 18.6, 0.4, P);
    m.paint(STEEL);
    m.block(q, 7, 0, 18, 0.7, 7, 0.7, false, P);
  }
}
/** White columns above thirty steps. */
function hall(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 0, 0, -4, 76, 18, 28, true, S);
  m.paint(WHITE);
  m.block(o, 0, 0, 14, 78, 1, 30, false, P);
  for (let k = 0; k < 7; k++)
    m.block(o, 0, 20 - k * 0.9, -4, 24, 4 + k * 0.7, 2, k < 6, P);
  for (let i = 0; i < 8; i++) m.column(o, i * 3 - 10.5, 15.6, 4.6, 0.7, 8.6);
  m.block(o, 0, 14.6, 13.4, 25, 1.2, 4, false, P);
}
