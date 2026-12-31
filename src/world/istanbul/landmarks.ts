import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {frame} from '../realcity/ground.ts';
import {Mason, put, turn, type Plot} from '../realcity/mason.ts';
import bazaar from './bazaar.json' with {type: 'json'};
import {BRIDGES, deckAt} from './bridges.ts';
import places from './places.json' with {type: 'json'};

const W = SKIN.rampart,
  P = SKIN.plain,
  STONE = [198, 192, 178],
  PALE = [222, 217, 204],
  ROSE = [196, 146, 122],
  LEAD = [116, 126, 134],
  DARK = [22, 22, 24],
  WHITE = [228, 228, 224],
  ROAD = [58, 58, 62],
  WALK = [150, 148, 142],
  GRANITE = [188, 152, 138],
  GOLD = [214, 168, 70];
/** The way the mosques of the old city face: south-east. */
const MECCA = 0.8;

/** The skyline of Istanbul, its bridges, and the ferries that wait for the fog to lift. */
export function raiseIstanbul(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    low = (p: number[][]) => Math.min(...p.map(q => col.ground(q[0]!, q[1]!))),
    at = (x: number, z: number, yaw = 0): Plot =>
      turn(x, z, yaw, col.ground(x, z)),
    mid = (p: number[][], yaw: number): Plot => {
      const f = frame(p);
      return turn(f.x, f.z, yaw, low(p));
    };
  mosques(m, mid, at);
  towers(m, at);
  bridges(m, col);
  market(m, col);
  water(m);
  {
    // the square of the horse races: an obelisk from Egypt, one of plain stone, and what is left of three bronze snakes
    const [ox, oz] = places.points.obelisk as [number, number],
      o = at(ox, oz, 0.72);
    m.paint(PALE);
    m.block(o, 0, 0, -1, 5.4, 1.6, 5.4, true, W);
    m.block(o, 0, 0, 0.6, 3.6, 3.2, 3.6, true, W);
    m.paint(GRANITE);
    spike(m, o, 0, 0, 4, 2.3, 1.7, 14.6, 1.8);
    m.paint([112, 80, 72]);
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) {
        m.block(
          o,
          s * (1.13 - i * 0.031),
          0,
          5 + i * 1.45,
          0.06,
          0.8,
          0.9,
          false,
          P,
        );
        m.block(
          o,
          0,
          s * (1.13 - i * 0.031),
          5 + i * 1.45,
          0.9,
          0.8,
          0.06,
          false,
          P,
        );
      }
    const [wx, wz] = places.points.walled as [number, number],
      u = at(wx, wz, 0.72);
    m.paint(STONE);
    m.block(u, 0, 0, -1, 5, 2.4, 5, true, W);
    spike(m, u, 0, 0, 1.4, 3.6, 2, 29, 1.6);
    const s = at(-201, 1481);
    m.paint([64, 92, 76]);
    for (let i = 0; i < 12; i++)
      m.drum(
        s,
        Math.sin(i * 1.3) * 0.07,
        Math.cos(i * 1.3) * 0.07,
        i * 0.45 - 0.4,
        0.42 - i * 0.012,
        0.36 - i * 0.012,
        0.46,
        P,
        i ? 0 : 5,
      );
  }
  {
    const o = at(-522, 1159);
    m.paint(STONE);
    m.block(o, 0, 0, -1, 6, 4.4, 6, true, W);
    m.paint([128, 74, 66]);
    for (let i = 0; i < 8; i++) {
      m.drum(o, 0, 0, 3.4 + i * 3.5, 1.75, 1.7, 3.3, W, i ? 0 : 34);
      m.drum(o, 0, 0, 6.6 + i * 3.5, 1.86, 1.86, 0.3, P);
    }
    m.paint(PALE);
    m.block(o, 0, 0, 31.4, 3.9, 1.6, 3.9, false, W);
  } // Çemberlitaş, the column with the hoops
  {
    const o = at(641, -1999, 0.4);
    m.paint(ROSE);
    m.drum(o, 0, 0, -0.5, 7, 7, 1.1, W, 0.7);
    m.disc(o, 0, 0, 0.6, 7, P);
    m.block(o, 0, 0, 0.6, 5, 7.4, 3, true, W);
    m.block(o, 0, 0, 8, 5.6, 0.7, 3.6, false, W);
    m.paint(PALE);
    m.arch(o, 0, 2.6, 5.4, 9.8, 3.7, 9, W);
    m.paint(DARK);
    for (const s of [-1, 1]) {
      m.block(o, 0, s * 1.55, 1.6, 2.4, 3.8, 0.12, false, P);
      for (const a of [-0.8, 0, 0.8]) {
        m.paint([74, 88, 74]);
        m.drum(o, a, s * 1.9, 1.5, 0.24, 0.3, 1.5, P);
        m.drum(o, a, s * 1.9, 3, 0.15, 0.15, 0.32, P);
        m.paint(DARK);
      }
    }
  } // the monument on Taksim Square
  aqueduct(m, col);
  return m.finish(material);
}

const lead = (
  m: Mason,
  o: Plot,
  a: number,
  b: number,
  y: number,
  r: number,
  h: number,
  tip = true,
) => {
  m.paint(LEAD);
  const n = r > 5 ? 8 : 5;
  for (let i = 0; i < n; i++) {
    const t0 = ((i / n) * Math.PI) / 2,
      t1 = (((i + 1) / n) * Math.PI) / 2;
    m.cone(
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
  if (tip) {
    m.paint(GOLD);
    m.drum(o, a, b, y + h - 0.1, 0.1 + r * 0.012, 0.03, 1 + r * 0.14, P);
  }
};
/** A square needle that gets narrower towards a point. */
function spike(
  m: Mason,
  o: Plot,
  a: number,
  b: number,
  y: number,
  w0: number,
  w1: number,
  h: number,
  point: number,
) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const w = w0 + ((w1 - w0) * (i + 0.5)) / n;
    m.block(o, a, b, y + (h * i) / n, w, h / n, w, i === 0, P);
  }
  for (let i = 0; i < 5; i++) {
    const w = w1 * (1 - (i + 0.5) / 5);
    m.block(o, a, b, y + h + (point * i) / 5, w, point / 5, w, false, P);
  }
}
/** Slim as a pencil, with balconies for the call to prayer. */
function minaret(
  m: Mason,
  o: Plot,
  a: number,
  b: number,
  tall: number,
  rings: number,
  r = 1.9,
) {
  m.paint(PALE);
  m.block(o, a, b, -2, r * 2.5, 13, r * 2.5, true, W);
  m.drum(o, a, b, 11, r * 1.15, r * 0.95, 3, W);
  const from = 14,
    up = tall - 14 - from;
  let y = from;
  for (let i = 0; i <= rings; i++) {
    const h = i === rings ? up * 0.2 : (up * 0.8) / rings,
      q = r * (0.95 - (i / rings) * 0.25);
    m.paint(PALE);
    m.drum(o, a, b, y, q, q * 0.95, h, W);
    y += h;
    if (i < rings) {
      m.drum(o, a, b, y - 1.2, q * 0.95, q * 1.75, 1.2, W);
      m.drum(o, a, b, y, q * 1.75, q * 1.75, 1, W);
      m.disc(o, a, b, y + 0.05, q * 1.7, P);
    }
  }
  m.paint(LEAD);
  m.cone(o, a, b, y, r * 0.86, 0, tall - y, P);
  m.paint(GOLD);
  m.drum(o, a, b, tall - 0.6, 0.16, 0.03, 2.2, P);
}
interface Mosque {
  /** The hall: length towards Mecca, width, height of its walls, and how far its middle is from the middle of the whole. */ l: number;
  w: number;
  h: number;
  off: number;
  /** The great dome: radius and height of its top. */ r: number;
  top: number;
  /** Length of the courtyard. */ court: number;
  /** Along, across, height, balconies. */ needles: readonly (readonly [
    number,
    number,
    number,
    number,
  ])[];
  tint?: number[];
}
/** A great dome on half domes, on a hall, with a courtyard in front of it: how the Ottomans built them for four hundred years. */
function mosque(m: Mason, o: Plot, q: Mosque) {
  const T = q.tint ?? STONE,
    {r, h, off} = q,
    neck = q.top - r * 0.72 - 3.4;
  m.paint(T);
  m.block(o, off, 0, -4, q.l, h + 4, q.w, true, SKIN.stone);
  m.paint(LEAD);
  m.block(o, off, 0, h, q.l + 0.8, 0.5, q.w + 0.8, false, P);
  m.paint(T);
  m.block(o, off, 0, h, r * 2.5, neck - h, r * 2.5, false, SKIN.stone);
  for (const [a, b] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    const R = r * 0.92,
      reach = Math.min(r * 1.22, (a ? q.l : q.w) / 2 - 1);
    m.paint(T);
    m.drum(
      o,
      off + a * reach * 0.8,
      b * reach * 0.8,
      h,
      R,
      R,
      (neck - h) * 0.45,
      W,
    );
    lead(
      m,
      o,
      off + a * reach * 0.8,
      b * reach * 0.8,
      h + (neck - h) * 0.45,
      R,
      (neck - h) * 0.75,
      false,
    );
  }
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = off + a * (q.l / 2 - r * 0.42),
        z = b * (q.w / 2 - r * 0.42);
      m.paint(T);
      m.drum(o, x, z, h, r * 0.36, r * 0.36, 2, W);
      lead(m, o, x, z, h + 2, r * 0.38, r * 0.3);
      m.paint(T);
      m.drum(
        o,
        off + a * r * 1.12,
        b * r * 1.12,
        neck - 3,
        r * 0.2,
        r * 0.2,
        5,
        W,
      );
      lead(
        m,
        o,
        off + a * r * 1.12,
        b * r * 1.12,
        neck + 2,
        r * 0.22,
        r * 0.22,
      );
    }
  m.paint(T);
  m.drum(o, off, 0, neck, r * 1.05, r * 1.05, 3.4, W);
  m.paint(DARK);
  const n = 24;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832;
    m.block(
      turn(
        ...put(o, off + Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05),
        Math.atan2(o.s, o.c) + a,
        o.y,
      ),
      0,
      0,
      neck + 0.7,
      0.2,
      2,
      r * 0.13,
      false,
      P,
    );
  }
  lead(m, o, off, 0, neck + 3.4, r, r * 0.72);
  m.paint(DARK);
  for (const s of [-1, 1])
    for (let i = 0; i < Math.floor(q.l / 6); i++)
      for (const y of [3, h * 0.6])
        m.block(
          o,
          off + (i - (Math.floor(q.l / 6) - 1) / 2) * 6,
          s * (q.w / 2 + 0.03),
          y,
          1.5,
          2.8,
          0.14,
          false,
          P,
        );
  if (q.court) {
    const c = off - q.l / 2 - q.court / 2,
      H = Math.min(9, h * 0.62),
      D = 5;
    m.paint(T);
    for (const s of [-1, 1]) {
      m.block(
        o,
        c,
        s * (q.w / 2 - D / 2),
        -4,
        q.court,
        H + 4,
        D,
        true,
        SKIN.stone,
      );
      m.block(
        o,
        c - q.court / 2 + D / 2,
        s * (q.w / 4 + 1.6),
        -4,
        D,
        H + 4,
        q.w / 2 - 3.2,
        true,
        SKIN.stone,
      );
    }
    m.block(o, c - q.court / 2 + D / 2, 0, 5, D + 1, H - 2, 7, false, W); // the gate is open
    for (let i = 0; i < Math.floor(q.court / 6); i++)
      for (const s of [-1, 1])
        lead(
          m,
          o,
          c + (i - (Math.floor(q.court / 6) - 1) / 2) * 6,
          s * (q.w / 2 - D / 2),
          H,
          2.4,
          1.7,
          false,
        );
    for (let i = 0; i < Math.floor(q.w / 6); i++)
      lead(
        m,
        o,
        c - q.court / 2 + D / 2,
        (i - (Math.floor(q.w / 6) - 1) / 2) * 6,
        H,
        2.4,
        1.7,
        false,
      );
    m.paint(T);
    m.drum(o, c, 0, -1, 2.6, 2.6, 4.2, W, 3.2);
    lead(m, o, c, 0, 3.2, 3, 1.8);
  }
  for (const [a, b, tall, rings] of q.needles)
    minaret(m, o, a, b, tall, rings, tall > 70 ? 2.3 : 1.8);
}

function mosques(
  m: Mason,
  mid: (p: number[][], yaw: number) => Plot,
  at: (x: number, z: number, yaw?: number) => Plot,
) {
  {
    // Hagia Sophia, a thousand years older than the rest: the dome sits between two half domes, and heavy piers hold it all up
    const o = turn(199, 1158, 0.576, at(199, 1158).y);
    m.paint(ROSE);
    m.block(o, 0, 0, -5, 74, 21, 68, true, SKIN.stone);
    m.paint(LEAD);
    m.block(o, 0, 0, 16, 75, 0.5, 69, false, P);
    m.paint(ROSE);
    m.block(o, -45, 0, -5, 16, 17, 66, true, SKIN.stone);
    m.paint(LEAD);
    m.block(o, -45, 0, 12, 16.6, 0.5, 67, false, P);
    m.paint(ROSE);
    m.block(o, 0, 0, 16, 40, 22, 38, false, SKIN.stone);
    for (const s of [-1, 1]) {
      m.paint(ROSE);
      m.drum(o, s * 19, 0, 16, 16.4, 16.4, 9, W);
      lead(m, o, s * 19, 0, 25, 16.6, 13, false);
      for (const b of [-1, 1]) {
        m.paint(ROSE);
        m.block(o, b * 12.5, s * 24, 16, 8, 19, 16, false, SKIN.stone);
        m.block(o, b * 12.5, s * 36.5, -5, 8, 26, 10, true, SKIN.stone);
        m.drum(o, s * 28, b * 15, 16, 8, 8, 4, W);
        lead(m, o, s * 28, b * 15, 20, 8.2, 6, false);
      }
      m.paint(DARK);
      for (let i = 0; i < 7; i++)
        for (const y of [20, 26])
          m.block(o, (i - 3) * 2.2, s * 19.05, y, 1.3, 3.2, 0.2, false, P);
    }
    m.paint(ROSE);
    m.drum(o, 0, 0, 38, 17.6, 17.2, 4.6, W);
    m.paint(DARK);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 6.2832;
      m.block(
        turn(
          ...put(o, Math.cos(a) * 17.45, Math.sin(a) * 17.45),
          Math.atan2(o.s, o.c) + a,
          o.y,
        ),
        0,
        0,
        38.8,
        0.3,
        2.9,
        1.1,
        false,
        P,
      );
    }
    lead(m, o, 0, 0, 42.6, 16.6, 12.6);
    m.paint(ROSE);
    m.drum(o, 40, 0, -5, 8, 8, 19, W, 13);
    lead(m, o, 40, 0, 14, 8.3, 5, false);
    for (const [a, b] of [
      [41, -38],
      [41, 38],
      [-56, -36],
      [-56, 36],
    ] as const)
      minaret(m, o, a, b, 60, 1, a > 0 ? 2.1 : 2.5);
  }
  mosque(m, mid(places.sultanahmet, 0.762), {
    l: 58,
    w: 64,
    h: 19,
    off: 27,
    r: 12.4,
    top: 43,
    court: 54,
    needles: [
      [-1, -33, 64, 3],
      [-1, 33, 64, 3],
      [55, -33, 64, 3],
      [55, 33, 64, 3],
      [-54, -33, 56, 2],
      [-54, 33, 56, 2],
    ],
  });
  mosque(m, mid(places.suleymaniye, 0.832), {
    l: 60,
    w: 62,
    h: 22,
    off: 26,
    r: 13.9,
    top: 53,
    court: 50,
    needles: [
      [-3, -32, 74, 3],
      [-3, 32, 74, 3],
      [-54, -32, 56, 2],
      [-54, 32, 56, 2],
    ],
  });
  mosque(m, mid(places.yeni, 0.82), {
    l: 40,
    w: 41,
    h: 16,
    off: 17,
    r: 9,
    top: 36,
    court: 34,
    needles: [
      [-3, -22, 52, 3],
      [-3, 22, 52, 3],
    ],
  });
  mosque(m, mid(places.beyazit, 0.88), {
    l: 40,
    w: 42,
    h: 16,
    off: 18,
    r: 9,
    top: 40,
    court: 38,
    needles: [],
  });
  {
    const o = at(-1056, 991, 0.88);
    minaret(m, o, 0, 0, 56, 1);
    minaret(m, at(-998, 942, 0.88), 0, 0, 56, 1);
  }
  mosque(m, mid(places.nuruosmaniye, 0.77), {
    l: 32,
    w: 34,
    h: 18,
    off: 12,
    r: 12.6,
    top: 43,
    court: 28,
    needles: [
      [-6, -18, 58, 2],
      [-6, 18, 58, 2],
    ],
  });
  mosque(m, mid(places.rustem, MECCA), {
    l: 25,
    w: 30,
    h: 13,
    off: 4,
    r: 7.6,
    top: 24,
    court: 0,
    needles: [[-12, -17, 38, 1]],
  });
  mosque(m, turn(549, -1992, 1.2, at(549, -1992).y), {
    l: 40,
    w: 32,
    h: 17,
    off: 4,
    r: 13,
    top: 30,
    court: 0,
    needles: [
      [-14, -18.5, 58, 2],
      [-14, 18.5, 58, 2],
    ],
    tint: PALE,
  });
}

function towers(m: Mason, at: (x: number, z: number, yaw?: number) => Plot) {
  const holes = (
    o: Plot,
    r: number,
    y: number,
    n: number,
    w: number,
    h: number,
  ) => {
    m.paint(DARK);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832;
      m.block(
        turn(o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, a, o.y),
        0,
        0,
        y,
        0.24,
        h,
        w,
        false,
        P,
      );
    }
  };
  {
    // Galata Tower: thick walls, two rows of arched windows, a balcony all round, and the pointed hat
    const [x, z] = [-277, -737],
      o = at(x, z);
    m.paint(STONE);
    m.drum(o, 0, 0, -3, 9, 8.3, 40, W, 60);
    m.drum(o, 0, 0, 37, 8.3, 8.7, 0.8, W);
    m.drum(o, 0, 0, 37.8, 8.2, 8.2, 5.2, W);
    m.drum(o, 0, 0, 43, 8.2, 9.6, 0.9, W);
    m.drum(o, 0, 0, 43.9, 9.6, 9.6, 1.1, SKIN.railing);
    m.disc(o, 0, 0, 43.95, 9.5, P);
    m.drum(o, 0, 0, 43.9, 7, 7, 4.4, W);
    m.paint(LEAD);
    m.cone(o, 0, 0, 48.3, 8, 0.5, 11.6, P);
    m.paint(GOLD);
    m.drum(o, 0, 0, 59.6, 0.5, 0.06, 4.6, P);
    holes(o, 8.14, 38.6, 14, 1.5, 3.2);
    holes(o, 6.95, 44.2, 14, 1.4, 3);
    for (const y of [8, 15, 22, 29]) holes(o, 8.72 - y * 0.013, y, 6, 0.8, 1.5);
    m.paint(DARK);
    m.block(turn(o.x, o.z, 0.9, o.y), 8.7, 0, 0, 0.6, 3.6, 2.2, false, P);
  }
  {
    // the fire tower: somebody always stood at the top, and looked for smoke
    const o = at(-1060, 690);
    m.paint(PALE);
    m.drum(o, 0, 0, -2, 7.4, 6.4, 7, W, 80);
    m.drum(o, 0, 0, 5, 5.2, 3.6, 45, W);
    m.drum(o, 0, 0, 50, 3.6, 6.2, 3.4, W);
    m.disc(o, 0, 0, 53.4, 6.2, P);
    m.drum(o, 0, 0, 53.4, 6.2, 6.2, 1.1, W);
    m.drum(o, 0, 0, 53.4, 4.8, 4.8, 5.4, W);
    let y = 58.8;
    for (const r of [4.2, 3.4, 2.7]) {
      m.paint(PALE);
      m.drum(o, 0, 0, y, r + 0.7, r + 0.7, 0.6, W);
      m.drum(o, 0, 0, y + 0.6, r, r, 4, W);
      holes(o, r, y + 1.3, 8, 0.9, 2.1);
      y += 4.6;
    }
    lead(m, o, 0, 0, y + 2.4, 2.4, 1.8);
    m.paint(WHITE);
    m.drum(o, 0, 0, y + 4, 0.16, 0.05, 11, P);
    holes(o, 4.8, 55, 12, 1.3, 2.6);
    for (const v of [12, 24, 36]) holes(o, 4.85 - v * 0.031, v, 4, 0.7, 1.4);
  }
  {
    // the Maiden's Tower on its rock
    const o = turn(2237, -229, 0.35, 1.6);
    m.paint([134, 130, 120]);
    m.drum(o, 0, 0, -9, 21, 18.5, 9.4, W, 0.2);
    m.disc(o, 0, 0, 0.4, 18.5, P);
    m.paint(PALE);
    m.block(o, 3.5, 0, 0.4, 21, 5.4, 13, true, W);
    m.eaves(o, 3.5, 0, 5.8, 22, 14, 14, 7, 1.7);
    m.block(o, -5, 0, 0.4, 8.4, 14, 8.4, true, W);
    m.block(o, -5, 0, 14.4, 10, 0.5, 10, false, P);
    for (const s of [-1, 1]) {
      m.block(o, -5 + s * 4.9, 0, 14.9, 0.1, 1, 9.9, false, SKIN.railing);
      m.block(o, -5, s * 4.9, 14.9, 9.9, 1, 0.1, false, SKIN.railing);
    }
    m.block(o, -5, 0, 14.9, 6, 4.4, 6, false, W);
    m.paint(DARK);
    for (const s of [-1, 1]) {
      m.block(o, -5 + s * 3.02, 0, 15.6, 0.1, 2.6, 1.6, false, P);
      m.block(o, -5, s * 3.02, 15.6, 1.6, 2.6, 0.1, false, P);
    }
    lead(m, o, -5, 0, 19.3, 3.4, 2.6);
    m.paint(WHITE);
    m.drum(o, -5, 0, 24.6, 0.1, 0.05, 6, P);
  }
}

/** Water for the city since the year 368, on two rows of arches. Where a street passes, the pillars step aside. */
export const PILLARS: readonly number[] = (() => {
  const l: number[] = [0];
  for (let a = 0; a < 486;) {
    a +=
      a < 118 ? 11.8 : a < 120 ? 28.5 : a < 172 ? 27.2 : a < 254 ? 11.3 : 11.5;
    l.push(Math.round(a * 10) / 10);
  }
  return l.filter(a => a < 255);
})();
function aqueduct(m: Mason, col: CollisionWorld) {
  const A = [-1722, 423.5] as const,
    C = [-2120.5, 145] as const,
    yaw = Math.atan2(C[1] - A[1], C[0] - A[0]),
    top = 62,
    o = turn(A[0], A[1], yaw, 0),
    foot = (a: number) => col.ground(...put(o, a, 0));
  m.paint([176, 162, 138]);
  PILLARS.forEach((a, i) => {
    const y = foot(a);
    m.block(o, a, 0, y - 2, 3.6, top - y + 2, 6.6, true, W);
    const next = PILLARS[i + 1];
    if (next === undefined) return;
    const w = next - a - 3.6,
      c = (a + next) / 2,
      g = foot(c),
      spring = Math.max(g + 5.5, top - 12 - w * 0.5),
      n = w > 14 ? 18 : 9;
    if (w > 14)
      m.arch(
        {...o, x: put(o, c, 0)[0], z: put(o, c, 0)[1]},
        0,
        w,
        Math.min(top - w / 2 - 2.4, spring + 4),
        top,
        6,
        n,
        W,
      );
    else {
      m.arch(
        {...o, x: put(o, c, 0)[0], z: put(o, c, 0)[1]},
        0,
        w,
        top - 16,
        top - 9.5,
        6,
        n,
        W,
      );
      m.arch(
        {...o, x: put(o, c, 0)[0], z: put(o, c, 0)[1]},
        0,
        w,
        top - 5.6,
        top,
        5.2,
        n,
        W,
      );
    }
  });
  const end = PILLARS.at(-1)!;
  m.block(o, end / 2, 0, top, end + 3.6, 0.7, 7, false, W);
}

/** The Grand Bazaar: the lanes are the real ones, and every block of shops between them has its own little domes. */
function market(m: Mason, col: CollisionWorld) {
  bazaar.shops.forEach(([x, z, w, d], i) => {
    const o = turn(x!, z!, bazaar.yaw, col.ground(x!, z!)),
      h = 4.6 + (i % 3) * 0.5;
    m.paint(
      [
        [204, 176, 132],
        [190, 160, 124],
        [212, 190, 152],
      ][i % 3]!,
      i,
    );
    m.block(o, 0, 0, -2, w!, h + 2, d!, true, W);
    m.paint(DARK);
    for (const s of [-1, 1]) {
      m.block(o, 0, s * (d! / 2 + 0.03), 0.1, w! * 0.62, 2.7, 0.1, false, P);
      m.block(o, s * (w! / 2 + 0.03), 0, 0.1, 0.1, 2.7, d! * 0.62, false, P);
    }
    m.paint(
      [
        [176, 48, 52],
        [44, 98, 128],
        [204, 150, 48],
        [66, 112, 74],
      ][i % 4]!,
    );
    for (const s of [-1, 1]) {
      m.block(o, 0, s * (d! / 2 + 0.5), 2.95, w! * 0.7, 0.12, 1, false, P);
      m.block(o, s * (w! / 2 + 0.5), 0, 2.95, 1, 0.12, d! * 0.7, false, P);
    }
    m.eaves(o, 0, 0, h, w! + 0.7, d! + 0.7, w! * 0.6, d! * 0.6, 0.9);
    if (w! >= 7 && d! >= 7)
      for (let a = 0; a < Math.floor(w! / 6); a++)
        for (let b = 0; b < Math.floor(d! / 6); b++)
          lead(
            m,
            o,
            (a - (Math.floor(w! / 6) - 1) / 2) * 6,
            (b - (Math.floor(d! / 6) - 1) / 2) * 6,
            h + 0.5,
            2.3,
            1.7,
            false,
          );
  });
}

function bridges(m: Mason, col: CollisionWorld) {
  for (const b of BRIDGES) {
    const o = turn(b.x, b.z, Math.atan2(b.uz, b.ux), 0),
      step = 9.25,
      n = Math.round(b.len / step),
      galata = b.id === 'galata',
      H = (i: number) => deckAt(b, (i / n) * b.len),
      A = (i: number) => (i / n) * b.len;
    for (let i = 0; i < n; i++) {
      const a0 = A(i),
        a1 = A(i + 1),
        y0 = H(i),
        y1 = H(i + 1),
        a = (a0 + a1) / 2,
        y = (y0 + y1) / 2,
        [x, z] = put(o, a, 0),
        yaw = -Math.atan2(o.s, o.c);
      m.paint(ROAD);
      m.slab(o, a0, y0, a1, y1, 0, b.half * 2, 1.1, P);
      m.paint(WALK);
      for (const s of [-1, 1])
        m.slab(o, a0, y0 + 0.05, a1, y1 + 0.05, s * (b.half - 1.5), 3, 0.05, P);
      if (galata) m.slab(o, a0, y0 + 0.03, a1, y1 + 0.03, 0, 6.6, 0.03, P);
      m.paint(WHITE);
      for (const s of [-1, 1]) {
        for (const e of [-1, 1])
          m.slab(
            o,
            a0,
            y0 + 0.04,
            a1,
            y1 + 0.04,
            s * b.lane + e * 4.4,
            0.14,
            0.03,
            P,
          );
        if (i % 2)
          m.slab(
            o,
            a0 + 2,
            y0 + 0.04 + ((y1 - y0) * 2) / step,
            a1 - 2.5,
            y1 + 0.04 - ((y1 - y0) * 2.5) / step,
            s * b.lane,
            0.14,
            0.03,
            P,
          );
      }
      if (galata) {
        m.paint(DARK);
        for (const t of [-2.4, -0.96, 0.96, 2.4])
          m.slab(o, a0, y0 + 0.05, a1, y1 + 0.05, t, 0.09, 0.03, P);
      }
      for (const s of [-1, 1]) {
        m.paint([92, 104, 112]);
        m.slab(
          o,
          a0,
          y0 + 1.08,
          a1,
          y1 + 1.08,
          s * (b.half - 0.1),
          0.12,
          0.09,
          P,
        );
        m.slab(
          o,
          a0,
          y0 + 0.6,
          a1,
          y1 + 0.6,
          s * (b.half - 0.1),
          0.05,
          0.05,
          P,
        );
        for (let k = 0; k < 4; k++)
          m.block(
            o,
            a0 + (k + 0.5) * (step / 4),
            s * (b.half - 0.1),
            y - 0.1,
            0.07,
            1.2,
            0.07,
            false,
            P,
          );
        const [rx, rz] = put(o, a, s * b.half);
        col.addBox(rx, rz, a1 - a0, 0.5, yaw, -12, Math.max(y0, y1) + 1.05);
        if (i % 3 === 1) {
          m.paint([52, 58, 64]);
          m.drum(o, a, s * (b.half - 0.6), y, 0.1, 0.07, 6.4, P);
          m.block(o, a, s * (b.half - 1.3), y + 6.3, 0.16, 0.12, 1.6, false, P);
          m.paint([255, 226, 170]);
          m.block(
            o,
            a,
            s * (b.half - 1.9),
            y + 6.16,
            0.34,
            0.14,
            0.7,
            false,
            P,
          );
        }
      }
      if (i % 4 === 2 && y > 4) {
        m.paint(STONE);
        m.block(o, a, 0, -14, 3.2, y + 13.1, b.half * 1.7, false, P);
      }
      void x;
      void z;
      if (galata && y > 6 && Math.abs(a - b.len / 2) > 42) {
        m.paint(PALE);
        for (const s of [-1, 1]) {
          m.block(
            o,
            a,
            s * (b.half - 4),
            1.1,
            a1 - a0,
            y - 2.2,
            6.4,
            false,
            SKIN.glass,
          );
          m.paint(WALK);
          m.block(o, a, s * (b.half - 2.4), 0.7, a1 - a0, 0.4, 5.6, false, P);
          m.paint(PALE);
        }
      } // the fish restaurants under the road
    }
    if (galata)
      for (const a of [b.len / 2 - 42, b.len / 2 + 42])
        for (const s of [-1, 1]) {
          m.paint(PALE);
          m.block(o, a, s * (b.half + 2.1), -14, 4.2, 28, 4.2, true, W);
          m.paint([60, 92, 112]);
          m.block(o, a, s * (b.half + 2.1), 11, 4.4, 2, 4.4, false, SKIN.glass);
          lead(m, o, a, s * (b.half + 2.1), 14, 2.9, 1.3, false);
        }
  }
  {
    // the metro crosses higher up, on cables; nobody can drive there
    const a = [-748, -583] as const,
      b = [-1100, -160] as const,
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      o = turn(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), 0),
      Y = 12.5;
    m.paint([206, 210, 212]);
    m.block(o, len / 2, 0, Y, len, 1.5, 12, true, P);
    for (const s of [-1, 1])
      m.block(o, len / 2, s * 5.9, Y + 1.5, len, 1.1, 0.1, false, SKIN.railing);
    m.block(o, len / 2, 0, Y + 5.6, 90, 0.4, 11, false, P);
    for (const c of [len * 0.36, len * 0.64])
      for (const s of [-1, 1]) {
        m.paint([206, 210, 212]);
        const [x, z] = put(o, c, s * 7.4);
        m.drum(o, c, s * 7.4, -14, 1.7, 0.5, 69, P);
        col.addCircle(x, z, 1.7, 54);
        m.paint([232, 234, 236]);
        for (let k = 1; k <= 8; k++)
          for (const e of [-1, 1])
            m.slab(
              o,
              e > 0 ? c : c - k * 8.5,
              e > 0 ? 52 - (8 - k) * 2.4 : Y + 1.6,
              e > 0 ? c + k * 8.5 : c,
              e > 0 ? Y + 1.6 : 52 - (8 - k) * 2.4,
              s * 6.8,
              0.12,
              0.12,
              P,
            );
      }
    m.paint(STONE);
    for (const c of [30, 80, len - 80, len - 30])
      m.block(o, c, 0, -14, 3, Y + 14, 7, true, P);
  }
}

/** The ferries that do not run, and the bridge to Asia far up the Bosphorus. */
function water(m: Mason) {
  for (const [x, z, yaw, i] of [
    [-352, 92, 0.62, 0],
    [-318, 62, 0.62, 1],
    [42, 214, 0.05, 2],
    [-92, -288, 1.3, 3],
    [1420, -1440, -0.9, 4],
    [1760, -420, 0.4, 5],
    [2020, 700, -0.5, 6],
  ] as const) {
    const o = turn(x, z, yaw, 0);
    m.paint([30, 34, 44]);
    m.block(o, 0, 0, -2, 46, 4, 9.6, true, P);
    for (const s of [-1, 1])
      for (let k = 1; k < 5; k++)
        m.block(
          o,
          s * (22.5 + k * 1.3),
          0,
          -1 + k * 0.1,
          1.5,
          3 - k * 0.1 + 0.4,
          9.6 - k * 1.9,
          false,
          P,
        );
    m.paint(WHITE);
    m.block(o, 0, 0, 2, 42, 2.9, 9, true, P);
    m.paint([92, 60, 40]);
    m.block(o, 0, 0, 4.9, 44, 0.16, 9.8, false, P);
    m.paint(WHITE);
    m.block(o, 0, 0, 5, 30, 2.7, 7.4, true, P);
    m.block(o, 0, 0, 7.7, 34, 0.16, 9.4, false, P);
    m.block(o, 9.5, 0, 7.8, 5, 2.4, 6, false, P);
    m.paint([40, 52, 62]);
    for (const s of [-1, 1]) {
      m.block(o, 0, s * 4.53, 3.1, 39, 1, 0.08, false, P);
      m.block(o, 0, s * 3.73, 5.9, 28, 1, 0.08, false, P);
    }
    m.block(o, 12.05, 0, 8.6, 0.08, 1.1, 5.4, false, P);
    m.paint(GOLD);
    m.drum(o, -2, 0, 7.8, 1.5, 1.4, 4, P);
    m.paint([178, 40, 44]);
    m.drum(o, -2, 0, 9.4, 1.5, 1.48, 1, P);
    m.paint(DARK);
    m.drum(o, -2, 0, 11.8, 1.45, 1.5, 0.9, P);
    m.paint([184, 92, 40]);
    for (let k = 0; k < 5; k++)
      m.drum(o, -13 + k * 0.9, (k % 2 ? -1 : 1) * 3.3, 7.9, 0.4, 0.4, 0.5, P);
    void i;
  }
  const o = turn(4700, -2950, 0.32, 0),
    span = 1074,
    Y = 62;
  m.paint([128, 138, 146]);
  m.block(o, 0, 0, Y, 1560, 3, 34, false, P);
  for (const s of [-1, 1]) {
    for (const b of [-15, 15])
      m.block(o, (s * span) / 2, b, -20, 7, 185, 6, false, P);
    for (const y of [90, 160])
      m.block(o, (s * span) / 2, 0, y, 6, 6, 30, false, P);
  }
  for (const b of [-16, 16]) {
    const cable = (a: number) => Y + 5 + 96 * (a / (span / 2)) ** 2;
    for (let i = 0; i < 24; i++) {
      const a0 = -span / 2 + (i * span) / 24,
        a1 = a0 + span / 24;
      m.slab(o, a0, cable(a0), a1, cable(a1), b, 1.2, 1.2, P);
      m.block(o, a0, b, Y, 0.4, cable(a0) - Y, 0.4, false, P);
    }
    for (const s of [-1, 1])
      m.slab(
        o,
        s > 0 ? span / 2 : -780,
        s > 0 ? Y + 101 : Y,
        s > 0 ? 780 : -span / 2,
        s > 0 ? Y : Y + 101,
        b,
        1.2,
        1.2,
        P,
      );
  }
}
