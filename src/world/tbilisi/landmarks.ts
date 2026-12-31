import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {frame} from '../realcity/ground.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {CABLE} from './layout.ts';
import places from './places.json' with {type: 'json'};

const P = SKIN.plain,
  S = SKIN.stone,
  SAND = [214, 188, 140],
  PALE = [226, 212, 184],
  GREY = [150, 146, 138],
  GOLD = [218, 170, 66],
  LEAD = [96, 112, 112],
  BRICK = [178, 112, 78],
  STEEL = [206, 212, 216],
  GLASS = [140, 190, 196],
  RED = [172, 44, 48],
  WHITE = [232, 230, 224],
  DARK = [58, 56, 56];
type Tint = readonly number[];

/** The skyline of Tbilisi: the fortress on the ridge, the church on its rock, the cathedral on the hill, the baths, the clock tower that leans, the glass bridge, and the tower on the mountain with its cable car. */
export function raiseTbilisi(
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
    };
  church(m, mid(places.sameba, 0.02), 34, 44, 30, 6.8, GOLD);
  church(m, mid(places.metekhi, 0.1), 15, 19, 15, 3.6, LEAD);
  church(m, mid(places.sioni), 15, 21, 14, 3.6, LEAD);
  wall(m, col);
  baths(m, at(934, 707, 2.098));
  clock(m, mid(places.clock, 0.8));
  bridge(m, col);
  tower(m, at(-1190.6, -88.9));
  mother(m, at(382, 765, 0.3));
  {
    const o = at(124, 179);
    m.paint(PALE);
    m.drum(o, 0, 0, 0, 5, 4.4, 3, S, 3);
    m.column(o, 0, 0, 3, 1.5, 27);
    m.paint(GOLD);
    m.drum(o, 0, 0, 30, 1.2, 0.5, 5.5, P);
    m.block(o, 1, 0, 33.6, 3.2, 0.4, 0.4, false, P);
  }
  for (const [x, z, h] of [CABLE.low, CABLE.top]) {
    const o = at(x, z, 1.18);
    m.paint(WHITE);
    for (const b of [-4, 4]) m.block(o, 0, b, -2, 1.2, h + 4, 1.2, true, P);
    m.block(o, 0, 0, h + 2, 9, 0.7, 11, false, P);
  }
  const all = m.finish(material);
  all.add(cable(col));
  return all;
}

/** A Georgian church: a cross of stone, a high drum and a pointed roof. */
function church(
  m: Mason,
  o: Plot,
  w: number,
  d: number,
  h: number,
  r: number,
  roof: Tint,
) {
  m.paint(SAND);
  m.block(o, 0, 0, -4, d, h * 0.62 + 4, w, true, S);
  m.block(o, 0, 0, h * 0.62, d * 0.94, h * 0.38, w * 0.42, false, S);
  m.block(o, 0, 0, h * 0.62, d * 0.4, h * 0.38, w * 0.94, false, S);
  m.paint(GREY);
  m.block(o, 0, 0, h * 0.62, d + 0.6, 0.4, w + 0.6, false, P);
  m.block(o, 0, 0, h, d * 0.96, 0.5, w * 0.45, false, P);
  m.block(o, 0, 0, h, d * 0.43, 0.5, w * 0.96, false, P);
  for (const s of [-1, 1]) {
    m.paint(SAND);
    m.gable(o, s * d * 0.46, h, w * 0.42, w * 0.14, 1);
  }
  m.paint(PALE);
  m.drum(o, 0, 0, h, r, r, r * 2.5, S);
  m.paint(GREY);
  m.drum(o, 0, 0, h + r * 2.5, r * 1.12, r * 1.12, 0.6, P);
  m.paint(roof);
  m.drum(o, 0, 0, h + r * 2.5 + 0.6, r * 1.1, 0.2, r * 2.3, P);
  m.paint(GOLD);
  m.drum(o, 0, 0, h + r * 4.8, 0.14, 0.08, r * 0.8, P);
  m.block(o, 0, 0, h + r * 5.2, 0.12, 0.16, r * 0.4, false, P);
}
/** The walls of the fortress, following the ridge, with a tower at every bend that is sharp enough. */
function wall(m: Mason, col: CollisionWorld) {
  for (const line of (places as unknown as {ramparts: number[][][]}).ramparts)
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1] as [number, number],
        [bx, bz] = line[i] as [number, number],
        l = Math.hypot(bx - ax, bz - az);
      if (l < 0.4) continue;
      const g = Math.min(col.ground(ax, az), col.ground(bx, bz)),
        o = turn((ax + bx) / 2, (az + bz) / 2, Math.atan2(bz - az, bx - ax), g);
      m.paint(BRICK, 600);
      m.block(o, 0, 0, -4, l + 0.6, 12, 1.6, true, SKIN.rampart);
      for (let k = 0; k < Math.floor(l / 2); k++)
        m.block(
          o,
          (k + 0.5) * 2 - l / 2,
          0.4,
          8,
          1,
          1.2,
          0.6,
          false,
          SKIN.rampart,
        );
      if (i % 5 === 2) {
        m.drum(
          turn(ax, az, 0, col.ground(ax, az)),
          0,
          0,
          -4,
          4,
          3.6,
          18,
          SKIN.rampart,
          14,
        );
      }
    }
}
/** Brick domes that grow out of the ground. */
function baths(m: Mason, o: Plot) {
  m.paint(BRICK, 600);
  m.block(o, 0, 0, -3, 64, 6.4, 19, true, SKIN.rampart);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 2; j++) {
      const r = (i + j) % 2 ? 3.4 : 4.3,
        a = i * 10.2 - 25.5,
        b = j * 9.2 - 4.6;
      m.paint(BRICK, 600);
      for (let k = 0; k < 5; k++) {
        const t0 = (k / 5) * 1.5,
          t1 = ((k + 1) / 5) * 1.5;
        m.drum(
          o,
          a,
          b,
          3.4 + Math.sin(t0) * r,
          Math.cos(t0) * r,
          Math.cos(t1) * r,
          (Math.sin(t1) - Math.sin(t0)) * r,
          SKIN.rampart,
        );
      }
      m.paint(GREY);
      m.drum(o, a, b, 3.4 + r * 0.97, 0.7, 0.5, 1, P);
    }
}
/** The clock tower of the puppet theatre: boxes that do not sit straight, held up by a steel beam. */
function clock(m: Mason, o: Plot) {
  const W = [5, 4.4, 4.6, 3.8, 3.2],
    T: Tint[] = [BRICK, SAND, PALE, BRICK, SAND];
  let y = 0;
  W.forEach((w, i) => {
    const q: Plot = turn(
      o.x + Math.sin(i * 1.7) * 0.45,
      o.z + Math.cos(i * 2.1) * 0.45,
      0.8 + (i % 2 ? 0.09 : -0.07),
      o.y,
    );
    m.paint(T[i]!, i % 2 ? 7 : 600);
    m.block(
      q,
      0,
      0,
      y - (i ? 0 : 2),
      w,
      3.6 + (i ? 0 : 2),
      w,
      i === 0,
      i % 2 ? S : SKIN.rampart,
    );
    y += 3.6;
  });
  m.paint(WHITE);
  m.block(o, 0, 0, 13, 4.2, 2.4, 2.4, false, P);
  m.paint(DARK);
  m.slab(o, 6.5, 0, 1.6, 15, 0, 0.5, 0.5, P);
  m.paint([64, 122, 110]);
  m.drum(o, 0, 0, y, 2.6, 0.2, 3.4, P);
  m.paint(GOLD);
  m.drum(o, 0, 0, y + 3.4, 0.1, 0.05, 1.4, P);
}
/** A bow of steel and glass over the river. */
function bridge(m: Mason, col: CollisionWorld) {
  const p = places.peace as number[][],
    ax = (p[0]![0]! + p[1]![0]!) / 2,
    az = (p[0]![1]! + p[1]![1]!) / 2,
    bx = (p[2]![0]! + p[3]![0]!) / 2,
    bz = (p[2]![1]! + p[3]![1]!) / 2,
    l = Math.hypot(bx - ax, bz - az),
    o = turn(
      (ax + bx) / 2,
      (az + bz) / 2,
      Math.atan2(bz - az, bx - ax),
      Math.max(2.6, Math.min(col.ground(ax, az), col.ground(bx, bz))),
    ),
    N = 30,
    rise = (t: number) => 4 * t * (1 - t);
  for (let i = 0; i < N; i++) {
    const t0 = i / N,
      t1 = (i + 1) / N,
      a0 = (t0 - 0.5) * l,
      a1 = (t1 - 0.5) * l;
    m.paint(STEEL);
    m.slab(o, a0, 3 + rise(t0) * 3.4, a1, 3 + rise(t1) * 3.4, 0, 5, 0.5, P);
    const top = (t: number) => 5 + rise(t) * 9.5;
    m.paint(GLASS);
    m.slab(
      o,
      a0,
      top(t0),
      a1,
      top(t1),
      0,
      4 + rise((t0 + t1) / 2) * 6,
      0.16,
      SKIN.glass,
    );
    m.paint(WHITE);
    for (const s of [-1, 1])
      m.slab(
        o,
        a0,
        top(t0) + 0.2,
        a1,
        top(t1) + 0.2,
        s * (2 + rise((t0 + t1) / 2) * 3),
        0.35,
        0.35,
        P,
      );
    if (i % 3 === 0)
      for (const s of [-1, 1])
        m.block(
          o,
          a0,
          s * 2.4,
          3 + rise(t0) * 3.4,
          0.2,
          top(t0) - 3 - rise(t0) * 3.4,
          0.2,
          false,
          P,
        );
  }
}
/** The television tower: two legs of lattice that lean on each other, 270 m above the mountain. */
function tower(m: Mason, o: Plot) {
  m.paint(GREY);
  m.block(o, 0, 0, -3, 26, 7, 20, true, S);
  m.paint(RED);
  for (const [b, w] of [
    [-5, 3.4],
    [5, 3.4],
  ] as const)
    for (let k = 0; k < 9; k++) {
      m.paint(k % 2 ? WHITE : RED);
      m.block(
        o,
        0,
        b * (1 - k * 0.09),
        4 + k * 13,
        w - k * 0.12,
        13,
        w - k * 0.12,
        k === 0,
        P,
      );
    }
  for (let k = 0; k < 4; k++) {
    m.paint(k % 2 ? RED : WHITE);
    m.slab(
      o,
      34 - k * 8.2,
      4 + k * 29,
      34 - (k + 1) * 8.2,
      4 + (k + 1) * 29,
      0,
      2.4,
      2.4,
      P,
    );
  }
  m.paint(STEEL);
  m.drum(o, 0, 0, 118, 7, 9, 5, SKIN.glass);
  m.drum(o, 0, 0, 123, 9, 6, 4, P);
  for (let k = 0; k < 6; k++) {
    m.paint(k % 2 ? WHITE : RED);
    m.drum(o, 0, 0, 127 + k * 14, 1.7 - k * 0.25, 1.5 - k * 0.25, 14, P);
  }
}
/** A woman of metal, twenty metres tall, with a bowl for friends and a sword for the others. */
function mother(m: Mason, o: Plot) {
  m.paint(STEEL);
  m.drum(o, 0, 0, -2, 3, 3, 5, S, 4);
  m.drum(o, 0, 0, 3, 2.7, 1.7, 9, P);
  m.drum(o, 0, 0, 12, 1.7, 2.1, 4, P);
  m.drum(o, 0, 0, 16, 0.6, 0.6, 0.8, P);
  m.drum(o, 0, 0, 16.6, 0.9, 1, 1.2, P);
  m.drum(o, 0, 0, 17.8, 1, 0.5, 1, P);
  m.block(o, 0, 2.2, 13.4, 0.8, 0.8, 3, false, P);
  m.drum(o, 0, 3.8, 14, 0.4, 1, 0.8, P);
  m.block(o, 1, -2, 10.8, 5, 0.4, 0.4, false, P);
}

/** Where the cabin hangs, from 0 at the lower station to 1 on the mountain. */
export function onCable(
  col: {ground(x: number, z: number): number},
  t: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const [ax, az, ah] = CABLE.low,
    [bx, bz, bh] = CABLE.top,
    y0 = col.ground(ax, az) + ah,
    y1 = col.ground(bx, bz) + bh;
  return out.set(
    ax + (bx - ax) * t,
    y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 16,
    az + (bz - az) * t,
  );
}
export function cabin(): THREE.Group {
  const g = new THREE.Group(),
    box = (w: number, h: number, d: number, y: number, c: number, glow = 0) => {
      const o = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({
          color: c,
          roughness: 0.5,
          emissive: c,
          emissiveIntensity: glow,
        }),
      );
      o.position.y = y;
      o.castShadow = true;
      g.add(o);
    };
  box(2.5, 1, 4.2, -4.4, 0xb8323a);
  box(2.4, 1.3, 4.1, -3.3, 0xffe2a4, 0.5);
  box(2.6, 0.3, 4.3, -2.5, 0xf2ead8);
  box(0.16, 2.5, 0.16, -1.2, 0x2a2c30);
  return g;
}
function cable(col: CollisionWorld): THREE.Group {
  const g = new THREE.Group(),
    p: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++)
    p.push(onCable(col, i / 40, new THREE.Vector3()));
  const line = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 60, 0.09, 5),
    new THREE.MeshStandardMaterial({color: 0x1d1f23, roughness: 0.7}),
  );
  g.add(line);
  const c = cabin();
  onCable(col, 0.012, c.position);
  c.rotation.y = Math.atan2(
    CABLE.top[0] - CABLE.low[0],
    CABLE.top[1] - CABLE.low[1],
  );
  g.add(c);
  return g;
}
