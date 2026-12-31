import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {frame} from '../realcity/ground.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {LAP} from './layout.ts';
import places from './places.json' with {type: 'json'};

const FIELDSTONE = [172, 158, 136],
  BRICK = [170, 112, 82],
  CREAM = [226, 212, 182],
  LEAD = [112, 120, 126],
  WHITE = [228, 228, 224],
  RED = [176, 34, 28],
  DARK = [20, 20, 22],
  STEEL = [92, 96, 102],
  BANDS = 600;
/** Half the width of the race track. */
const TRACK = 6;

/** The monuments of Serres, and its race track. */
export function raiseSerres(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    W = SKIN.rampart,
    on = (p: number[][]): Plot => {
      const f = frame(p);
      return turn(f.x, f.z, Math.atan2(f.uz, f.ux), col.height(f.x, f.z));
    };
  /** A dome under sheets of lead. */
  const lead = (
    o: Plot,
    a: number,
    b: number,
    y: number,
    r: number,
    h: number,
  ) => {
    m.paint(LEAD);
    for (let i = 0; i < 6; i++) {
      const t0 = ((i / 6) * Math.PI) / 2,
        t1 = (((i + 1) / 6) * Math.PI) / 2;
      m.cone(
        o,
        a,
        b,
        y + Math.sin(t0) * h,
        Math.cos(t0) * r,
        Math.cos(t1) * r,
        (Math.sin(t1) - Math.sin(t0)) * h,
        SKIN.plain,
      );
    }
    m.drum(o, a, b, y + h - 0.1, 0.16, 0.03, 1.5, SKIN.plain);
  };
  const minaret = (o: Plot, a: number, b: number, tall: number) => {
    m.paint(CREAM);
    m.block(o, a, b, -1, 4.2, 8, 4.2, true, W);
    m.drum(o, a, b, 7, 1.6, 1.45, tall, W);
    m.drum(o, a, b, 7 + tall, 1.45, 2.3, 1, W);
    m.drum(o, a, b, 8 + tall, 2.3, 2.3, 1, W);
    m.disc(o, a, b, 8.1 + tall, 2.2, SKIN.plain);
    m.drum(o, a, b, 8 + tall, 1.1, 1.05, 5.5, W);
    m.paint(LEAD);
    m.cone(o, a, b, 13.5 + tall, 1.35, 0, 4.6, SKIN.plain);
  };
  {
    // Orestes' Tower: what still stands of the citadel, stone with belts of brick, broken at the top
    const p = places.koulas,
      o = on(p),
      low = Math.min(...p.map(q => col.height(q[0]!, q[1]!))) - o.y;
    m.paint(FIELDSTONE, BANDS);
    m.block(o, 0, 0, low - 1.5, 13.4, 19.5 - low, 12.4, true, W);
    for (const [a, b, w, h, d] of [
      [-4.6, 0, 4.2, 2.6, 12.4],
      [4.9, -3.4, 3.6, 1.5, 5.6],
      [0.6, 4.7, 6.2, 0.9, 3],
    ] as const)
      m.block(o, a, b, 18, w, h, d, false, W);
    m.paint(DARK);
    for (const y of [6.5, 12.4])
      for (const b of [-2.8, 2.8])
        for (const s of [-1, 1])
          m.block(o, s * 6.62, b, y, 0.3, 2.1, 0.9, false, SKIN.plain);
    for (const a of [-3, 3])
      for (const s of [-1, 1])
        m.block(o, a, s * 6.12, 9.4, 0.9, 1.9, 0.3, false, SKIN.plain);
    m.paint(WHITE);
    m.block(o, -4.6, 0, 20.6, 0.12, 7, 0.12, false, SKIN.plain);
    m.paint([28, 78, 158]);
    m.block(o, -3.1, 0, 25.7, 2.9, 1.9, 0.05, false, SKIN.plain);
    m.paint(WHITE);
    for (const y of [26.05, 26.8])
      m.block(o, -3.1, 0, y, 2.91, 0.33, 0.07, false, SKIN.plain);
  }
  {
    // the Bezesteni: a covered market under six domes of lead
    const o = on(places.bezesteni);
    m.paint(FIELDSTONE, BANDS);
    m.block(o, 0, 0, -1.5, 31.6, 9.3, 21.2, true, W);
    m.paint(CREAM);
    m.block(o, 0, 0, 7.7, 32.2, 0.5, 21.8, false, W);
    for (const a of [-10.2, 0, 10.2])
      for (const b of [-5.1, 5.1]) {
        m.paint(FIELDSTONE, BANDS);
        m.drum(o, a, b, 8.2, 4.7, 4.7, 1.2, W);
        lead(o, a, b, 9.4, 4.9, 3.5);
      }
    m.paint(DARK);
    for (const s of [-1, 1]) {
      m.block(o, 0, s * 10.6, 0, 2.6, 3.6, 0.3, false, SKIN.plain);
      m.block(o, s * 15.8, 0, 0, 0.3, 3.6, 2.6, false, SKIN.plain);
      for (const a of [-11.5, -6.5, 6.5, 11.5])
        m.block(o, a, s * 10.6, 4.8, 1.1, 1.6, 0.3, false, SKIN.plain);
    }
  }
  {
    // Tzincirli: a hall with a dome, galleries on three sides and a porch
    const o = on(places.tzincirli);
    m.paint(FIELDSTONE, BANDS);
    m.block(o, 0, 0, -1.5, 22, 8.2, 19, true, W);
    m.block(o, 1.2, 0, 6.7, 15.6, 5.2, 15.6, false, W);
    m.drum(o, 1.2, 0, 11.9, 7.3, 7.3, 2, W);
    lead(o, 1.2, 0, 13.9, 7.6, 5.4);
    for (const b of [-7, 0, 7]) lead(o, -8.8, b, 6.7, 2.6, 1.9);
    minaret(o, 8.6, 10.6, 17);
    m.paint(DARK);
    m.block(o, -11.1, 0, 0, 0.3, 3.4, 2, false, SKIN.plain);
    for (const s of [-1, 1])
      for (const a of [-5, 0, 5]) {
        m.block(o, a, s * 9.6, 2, 1.2, 2.6, 0.3, false, SKIN.plain);
        m.block(o, a + 1.2, s * 7.9, 8.3, 0.9, 1.8, 0.3, false, SKIN.plain);
      }
  }
  {
    // Mehmet Bey: a great ruined dome on a quiet street
    const o = turn(1681, -390, 0.913, col.height(1681, -390));
    m.paint(FIELDSTONE, BANDS);
    m.block(o, 0, 0, -1.5, 21.2, 9.4, 30.8, false, W);
    m.block(o, 0, 0, 7.9, 17, 3.2, 17, false, W);
    m.drum(o, 0, 0, 11.1, 8, 8, 1.6, W);
    lead(o, 0, 0, 12.7, 8.3, 5.8);
    for (const b of [-11.6, 11.6]) lead(o, 0, b, 7.9, 3.4, 2.2);
  }
  {
    // the cathedral of the Taxiarches: a cross with a dome and two bell towers
    const o = on(places.cathedral);
    m.paint(CREAM);
    m.block(o, 0, 0, -1.5, 37, 10, 16, true, SKIN.stone);
    m.eaves(o, 0, 0, 8.5, 38, 17, 30, 9, 1.8);
    m.block(o, 0, 0, 8.5, 35, 4.6, 8.4, false, SKIN.stone);
    m.block(o, 4, 0, 8.5, 9, 4.6, 19, false, SKIN.stone);
    m.roof(o, 0, 13.1, 36, 9.4, 2.6);
    m.roof(
      turn(
        o.x + 4 * o.c,
        o.z + 4 * o.s,
        Math.atan2(o.s, o.c) + Math.PI / 2,
        o.y,
      ),
      0,
      13.1,
      20,
      10,
      2.6,
    );
    m.drum(o, 4, 0, 13.4, 4.3, 4.3, 4.6, W);
    m.dome(o, 4, 0, 18, 4.7, 3.6);
    for (const s of [-1, 1]) {
      m.paint(CREAM);
      m.block(o, -17, s * 7, -1.5, 5, 21, 5, true, SKIN.stone);
      m.cone(o, -17, s * 7, 19.5, 3.6, 0, 3, SKIN.tiles);
    }
  }
  {
    // Agioi Theodoroi, the old metropolis: a long basilica with a chapel at its side
    const o = on(places.theodoroi);
    m.paint(BRICK, BANDS);
    m.block(o, 0, 0, -2, 28.4, 8, 17, true, W);
    m.eaves(o, 0, 0, 6, 29.4, 18, 28, 9.4, 1.9);
    m.block(o, 0, 0, 6, 27.6, 5, 9, false, W);
    m.roof(o, 0, 11, 28.6, 10, 2.7);
    m.gable(o, -13.6, 11, 9, 2.6, 0.4);
    m.gable(o, 13.6, 11, 9, 2.6, 0.4);
    m.drum(o, 14.2, 0, -2, 4.2, 4.2, 10.5, W);
    m.cone(o, 14.2, 0, 8.5, 4.5, 0, 2, SKIN.tiles);
    m.block(o, -9, -11.4, -2, 7, 7.4, 6.4, true, W);
    m.drum(o, -9, -11.4, 5.4, 2.4, 2.4, 2, W);
    m.dome(o, -9, -11.4, 7.4, 2.7, 2);
  }
  const hearth = oven(m, col);
  track(m, col);
  const out = m.finish(material);
  out.add(hearth);
  return out;
}

/** Fotini's oven on Eleftherias Square: the last one in town that is still lit. */
function oven(m: Mason, col: CollisionWorld): THREE.Group {
  const x = 893.6,
    z = -352.8,
    yaw = 1.17,
    o = turn(x, z, yaw, col.height(x, z));
  m.paint(FIELDSTONE);
  m.block(o, 0, 0, -0.5, 3.3, 1.4, 3.1, true, SKIN.rampart);
  m.paint(BRICK);
  m.drum(o, -0.1, 0, 0.9, 1.45, 1.4, 0.45, SKIN.plain);
  for (let i = 0; i < 5; i++) {
    const a = ((i / 5) * Math.PI) / 2,
      b = (((i + 1) / 5) * Math.PI) / 2;
    m.cone(
      o,
      -0.1,
      0,
      1.35 + Math.sin(a) * 1.05,
      Math.cos(a) * 1.4,
      Math.cos(b) * 1.4,
      (Math.sin(b) - Math.sin(a)) * 1.05,
      SKIN.plain,
    );
  }
  m.block(o, 1.2, 0, 0.9, 0.7, 1.15, 1.6, false, SKIN.plain);
  m.paint(DARK);
  m.drum(o, -0.8, 0, 2, 0.2, 0.2, 2.1, SKIN.plain);
  m.block(o, 1.8, 0, 0.82, 0.8, 0.08, 1.9, false, SKIN.plain);
  const g = new THREE.Group(),
    fire = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.62),
      new THREE.MeshBasicMaterial({color: new THREE.Color(3.2, 1.15, 0.28)}),
    ),
    glow = new THREE.PointLight(0xff8a3c, 26, 15, 1.6),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  fire.position.set(x + c * 1.57, o.y + 1.32, z + s * 1.57);
  fire.rotation.y = Math.PI / 2 - yaw;
  glow.position.set(x + c * 2.5, o.y + 1.6, z + s * 2.5);
  g.add(fire, glow);
  return g;
}

/** Kerbs in the bends, the starting line with its gantry, and walls of tyres. */
function track(m: Mason, col: CollisionWorld) {
  const n = LAP.length,
    at = (i: number) => LAP[((i % n) + n) % n]!,
    way = (i: number) => {
      const a = at(i - 1),
        b = at(i + 1);
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    },
    bend = (i: number) => {
      const d = way(i + 1) - way(i - 1);
      return Math.atan2(Math.sin(d), Math.cos(d));
    };
  for (let i = 0; i < n; i++) {
    const k = bend(i);
    if (Math.abs(k) < 0.16) continue;
    const [ax, az] = at(i),
      [bx, bz] = at(i + 1),
      len = Math.hypot(bx - ax, bz - az),
      count = Math.max(1, Math.round(len / 2)),
      y0 = way(i),
      y1 =
        y0 + Math.atan2(Math.sin(way(i + 1) - y0), Math.cos(way(i + 1) - y0));
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count,
        x = ax + (bx - ax) * t,
        z = az + (bz - az) * t,
        o = turn(x, z, y0 + (y1 - y0) * t, 0);
      m.paint((i * 13 + j) % 2 ? WHITE : RED);
      for (const s of [-1, 1]) {
        const kx = x - o.s * s * (TRACK + 0.4),
          kz = z + o.c * s * (TRACK + 0.4);
        m.block(
          {...o, y: col.height(kx, kz)},
          0,
          s * (TRACK + 0.4),
          -0.3,
          len / count + 0.06,
          0.48,
          1,
          false,
          SKIN.plain,
        );
      }
    }
    if (Math.abs(k) > 0.5 && i % 2 === 0) {
      const out = -Math.sign(k) * (TRACK + 9),
        o = turn(at(i)[0], at(i)[1], way(i), 0),
        x = o.x - o.s * out,
        z = o.z + o.c * out;
      if (LAP.every(p => Math.hypot(p[0] - x, p[1] - z) > TRACK + 6))
        for (let j = 0; j < 5; j++) {
          m.paint(j % 2 ? WHITE : DARK);
          m.block(
            {...o, y: col.height(x, z)},
            (j - 2) * 2,
            out,
            -0.4,
            1.94,
            1.5,
            1.1,
            true,
            SKIN.plain,
          );
        }
    }
  }
  const [x, z] = at(0),
    o = turn(x, z, way(0), col.height(x, z)); // the line, and the gantry over it
  for (let r = 0; r < 3; r++)
    for (let q = 0; q < 12; q++) {
      const b = q - 5.5,
        a = (r - 1) * 0.8,
        px = x + a * o.c - b * o.s,
        pz = z + a * o.s + b * o.c;
      m.paint((r + q) % 2 ? WHITE : DARK);
      m.block(
        {...o, y: col.height(px, pz)},
        a,
        b,
        -0.2,
        0.8,
        0.23,
        1,
        false,
        SKIN.plain,
      );
    }
  m.paint(STEEL);
  for (const s of [-1, 1])
    m.block(o, 0, s * (TRACK + 2.6), -1, 0.9, 8.4, 0.9, true, SKIN.plain);
  m.block(o, 0, 0, 6.2, 0.9, 1.4, TRACK * 2 + 6, false, SKIN.plain);
  for (let q = 0; q < 16; q++)
    for (let r = 0; r < 2; r++) {
      m.paint((q + r) % 2 ? WHITE : DARK);
      m.block(o, 0, q - 7.5, 6.3 + r * 0.6, 1, 0.6, 1, false, SKIN.plain);
    }
  m.paint(DARK);
  m.block(o, -0.5, 0, 5.1, 0.4, 1, 5, false, SKIN.plain);
  m.paint(RED);
  for (let q = 0; q < 5; q++)
    m.block(o, -0.75, q - 2, 5.35, 0.12, 0.5, 0.5, false, SKIN.plain);
}
