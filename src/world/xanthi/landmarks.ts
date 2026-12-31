import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {frame} from '../realcity/ground.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {BOULDERS, FLAGS, PYRE} from './layout.ts';
import places from './places.json' with {type: 'json'};

const FIELDSTONE = [168, 156, 136],
  BRICK = [172, 108, 80],
  CREAM = [232, 220, 192],
  OCHRE = [214, 172, 104],
  LEAD = [112, 120, 126],
  WHITE = [232, 230, 224],
  DARK = [22, 20, 20],
  WOOD = [104, 74, 48],
  STRAW = [206, 172, 96],
  BANDS = 600;

/** The monuments of Xanthi, the straw king by the river, and the flags of a carnival that has not begun. */
export function raiseXanthi(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    W = SKIN.rampart,
    P = SKIN.plain,
    on = (p: number[][]): Plot => {
      const f = frame(p);
      return turn(
        f.x,
        f.z,
        Math.atan2(f.uz, f.ux),
        Math.min(...p.map(q => col.height(q[0]!, q[1]!))),
      );
    };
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
        P,
      );
    }
    m.drum(o, a, b, y + h - 0.1, 0.14, 0.03, 1.3, P);
  };
  const minaret = (o: Plot, a: number, b: number, tall: number) => {
    m.paint(CREAM);
    m.block(o, a, b, -1, 3.4, 7, 3.4, true, W);
    m.drum(o, a, b, 6, 1.3, 1.15, tall, W);
    m.drum(o, a, b, 6 + tall, 1.15, 1.9, 0.9, W);
    m.drum(o, a, b, 6.9 + tall, 1.9, 1.9, 0.9, W);
    m.disc(o, a, b, 7 + tall, 1.8, P);
    m.drum(o, a, b, 6.9 + tall, 0.9, 0.85, 4.6, W);
    m.paint(LEAD);
    m.cone(o, a, b, 11.5 + tall, 1.1, 0, 4, P);
  };
  {
    // the clock tower on the main square: four storeys, each a little narrower, a clock on every side and a small spire
    const o = on(places.clock),
      dial = (y: number, r: number, reach: number) => {
        for (const [a, b, along] of [
          [reach, 0, false],
          [-reach, 0, false],
          [0, reach, true],
          [0, -reach, true],
        ] as const) {
          m.paint(WHITE);
          for (let i = 0; i < 11; i++) {
            const q = (i - 5) / 5.5,
              w = Math.sqrt(1 - q * q) * r * 2;
            m.block(
              o,
              a,
              b,
              y + q * r - r / 11,
              along ? w : 0.16,
              r * 0.19,
              along ? 0.16 : w,
              false,
              P,
            );
          }
          m.paint(DARK);
          const k = 1.09;
          m.block(
            o,
            a * k,
            b * k,
            y - 0.05,
            along ? 0.09 : 0.1,
            r * 0.8,
            along ? 0.1 : 0.09,
            false,
            P,
          );
          m.block(
            o,
            a * k + (along ? r * 0.28 : 0),
            b * k + (along ? 0 : r * 0.28),
            y - 0.05,
            along ? r * 0.56 : 0.1,
            0.1,
            along ? 0.1 : r * 0.56,
            false,
            P,
          );
        }
      };
    m.paint(FIELDSTONE);
    m.block(o, 0, 0, -1, 4.6, 1.5, 4.6, true, W);
    m.paint(CREAM);
    m.block(o, 0, 0, 0.5, 3.5, 5.4, 3.5, true, SKIN.stone);
    m.block(o, 0, 0, 6.4, 3.2, 4.6, 3.2, false, SKIN.stone);
    m.block(o, 0, 0, 11.5, 2.95, 4.1, 2.95, false, SKIN.stone);
    m.paint(WHITE);
    for (const [y, w] of [
      [5.9, 4.1],
      [11, 3.75],
      [15.6, 3.6],
    ] as const)
      m.block(o, 0, 0, y, w, 0.5, w, false, P);
    dial(13.6, 1.05, 1.52);
    m.paint(CREAM);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        m.block(o, a, b, 16.1, 0.42, 2.2, 0.42, false, P);
    m.paint(BRICK);
    m.drum(o, 0, 0, 16.6, 0.55, 0.4, 0.9, P);
    m.paint(WHITE);
    m.block(o, 0, 0, 18.3, 2.9, 0.3, 2.9, false, P);
    m.paint(LEAD);
    m.cone(o, 0, 0, 18.6, 1.55, 0, 3.6, P);
    m.paint(DARK);
    for (const [a, b] of [
      [1.78, 0],
      [-1.78, 0],
      [0, 1.78],
      [0, -1.78],
    ] as const)
      m.block(o, a, b, 1.6, a ? 0.1 : 0.8, 2.2, a ? 0.8 : 0.1, false, P);
  }
  {
    // the merchants' mansion: two houses under one roof line, brick and ochre with painted bands
    const o = on(places.mansion);
    for (const s of [-1, 1]) {
      m.paint(FIELDSTONE);
      m.block(o, s * 5.7, 0, -1.5, 11.2, 3.2, 10, true, W);
      m.paint(s < 0 ? OCHRE : BRICK);
      m.block(o, s * 5.7, 0, 1.7, 11, 7.6, 9.8, true, SKIN.stone);
      m.eaves(o, s * 5.7, 0, 9.3, 12, 11, 5, 2, 2.3);
      m.paint(WHITE);
      for (const y of [1.7, 5.3, 8.9])
        m.block(o, s * 5.7, 0, y, 11.3, 0.3, 10.1, false, P);
      m.paint(DARK);
      for (const f of [-1, 1])
        for (const a of [-3.4, 0, 3.4])
          for (const y of [2.6, 6.2])
            m.block(o, s * 5.7 + a, f * 4.95, y, 1.15, 2, 0.1, false, P);
      m.paint(WHITE);
      m.block(o, s * 5.7, -5.5, 5.3, 3.2, 0.2, 1.4, false, P);
    }
  }
  {
    // the cathedral of the Forerunner: a basilica with a bell tower
    const o = on(places.prodromos);
    m.paint(CREAM);
    m.block(o, 0, 0, -1.5, 23, 8.5, 16.5, true, SKIN.stone);
    m.eaves(o, 0, 0, 7, 24, 17.5, 23.4, 9.4, 1.6);
    m.block(o, 0, 0, 7, 22.6, 3.2, 8.6, false, SKIN.stone);
    m.roof(o, 0, 10.2, 23.6, 9.4, 2.4);
    m.gable(o, -11.2, 10.2, 8.6, 2.2, 0.4);
    m.gable(o, 11.2, 10.2, 8.6, 2.2, 0.4);
    m.paint(DARK);
    for (const s of [-1, 1])
      for (const a of [-8, -4, 0, 4, 8]) {
        m.block(o, a, s * 8.28, 2.4, 1.1, 2.7, 0.1, false, P);
        m.block(o, a, s * 4.34, 7.9, 0.8, 1.4, 0.1, false, P);
      }
    m.paint(CREAM);
    m.block(o, -9.4, 5.9, 7, 4, 7.5, 4, false, SKIN.stone);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        m.block(o, -9.4 + a * 1.6, 5.9 + b * 1.6, 14.5, 0.7, 3, 0.7, false, P);
    m.paint(BRICK);
    m.cone(o, -9.4, 5.9, 15.4, 0.8, 0.4, 1.1, P);
    m.paint(WHITE);
    m.block(o, -9.4, 5.9, 17.5, 4.4, 0.4, 4.4, false, P);
    m.cone(o, -9.4, 5.9, 17.9, 2.9, 0, 2.8, SKIN.tiles);
  }
  {
    const o = on(places.chinar);
    m.paint(FIELDSTONE, BANDS);
    m.block(o, 0, 0, -1.5, 23, 8, 21, true, W);
    m.eaves(o, 0, 0, 6.5, 24.4, 22.4, 12, 12, 2.6);
    m.drum(o, 0, 0, 8.6, 5.6, 5.6, 1.5, W);
    lead(o, 0, 0, 10.1, 5.9, 4);
    minaret(o, 12.6, 8, 15);
    m.paint(DARK);
    for (const s of [-1, 1])
      for (const a of [-7, 0, 7])
        m.block(o, a, s * 10.54, 1.8, 1.3, 2.6, 0.12, false, P);
  }
  {
    const o = on(places.achrian);
    m.paint(CREAM);
    m.block(o, 0, 0, -2, 12, 8, 10, true, W);
    m.eaves(o, 0, 0, 6, 13.2, 11.2, 0.4, 0.4, 2.8);
    minaret(o, -7.4, 3, 11);
    m.paint(DARK);
    for (const s of [-1, 1])
      for (const a of [-3.4, 0, 3.4])
        m.block(o, a, s * 5.04, 1.4, 1, 2.3, 0.12, false, P);
  }
  {
    // Agia Sofia: a cross in a square under a dome
    const o = on(places.sofia);
    m.paint(BRICK, BANDS);
    m.block(o, 0, 0, -1.5, 26, 8.5, 19, true, W);
    m.eaves(o, 0, 0, 7, 27, 20, 25, 8.4, 1.7);
    m.block(o, 0, 0, 7, 25, 4, 8, false, W);
    m.block(o, 0, 0, 7, 8, 4, 19, false, W);
    m.roof(o, 0, 11, 26, 9, 2.3);
    m.roof(
      turn(o.x, o.z, Math.atan2(o.s, o.c) + Math.PI / 2, o.y),
      0,
      11,
      20,
      9,
      2.3,
    );
    m.drum(o, 0, 0, 11, 4.4, 4.4, 4.8, W);
    m.dome(o, 0, 0, 15.8, 4.8, 3.5);
    m.paint(DARK);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      m.block(
        o,
        Math.cos(a) * 4.36,
        Math.sin(a) * 4.36,
        12.4,
        0.6,
        2.2,
        0.6,
        false,
        P,
      );
    }
  }
  king(m, col);
  boulders(m, col);
  const flags = bunting(m, col),
    out = m.finish(material);
  out.add(flags);
  return out;
}

/** A pile of old wood, and on top of it a king of straw with a paper crown. */
function king(m: Mason, col: CollisionWorld) {
  const P = SKIN.plain,
    y = col.height(PYRE.x, PYRE.z);
  for (let i = 0; i < 16; i++) {
    const o = turn(PYRE.x, PYRE.z, i * 0.79, y);
    m.paint(i % 3 ? WOOD : [82, 60, 42]);
    m.block(
      o,
      0,
      ((i % 4) - 1.5) * 0.62,
      -0.2 + Math.floor(i / 4) * 0.42,
      4.4 - Math.floor(i / 4) * 0.55,
      0.36,
      0.36,
      false,
      P,
    );
  }
  col.addCircle(PYRE.x, PYRE.z, 2.1, y + 2);
  const o = turn(PYRE.x, PYRE.z, 0.5, y);
  m.paint(WOOD);
  m.block(o, 0, 0, 0, 0.22, 6.6, 0.22, false, P);
  m.block(o, 0, 0, 4.35, 0.2, 0.2, 3.4, false, P);
  m.paint(STRAW);
  m.drum(o, 0, 0, 1.6, 1.05, 0.6, 1.7, P);
  m.drum(o, 0, 0, 3.2, 0.55, 0.72, 1.35, P);
  for (const s of [-1, 1])
    m.block(o, 0, s * 1.15, 4.12, 0.5, 0.62, 1.1, false, P);
  m.drum(o, 0, 0, 4.75, 0.42, 0.46, 0.9, P);
  m.paint([198, 44, 52]);
  m.drum(o, 0, 0, 3.05, 0.68, 0.68, 0.3, P);
  m.paint([232, 186, 60]);
  m.drum(o, 0, 0, 5.6, 0.48, 0.62, 0.5, P);
  m.paint(DARK);
  for (const s of [-1, 1])
    m.block(o, 0.42, s * 0.17, 5.25, 0.1, 0.13, 0.13, false, P);
}

/** What the river has rolled down from the mountains, big enough to stand behind. */
function boulders(m: Mason, col: CollisionWorld) {
  for (const [x, z, r, h] of BOULDERS) {
    const o = turn(x, z, x * 0.7, col.height(x, z));
    m.paint([138 + (x % 5) * 5, 132 + (x % 5) * 5, 122 + (x % 5) * 4]);
    m.drum(o, 0, 0, -0.6, r * 0.92, r, h * 0.45 + 0.6, SKIN.plain, h);
    m.cone(o, 0, 0, h * 0.45, r, r * 0.72, h * 0.37, SKIN.plain);
    m.cone(o, 0, 0, h * 0.82, r * 0.72, 0.01, h * 0.18, SKIN.plain);
  }
}

/** Lines of little flags between poles, over the squares. */
function bunting(m: Mason, col: CollisionWorld): THREE.Object3D {
  const at: THREE.Matrix4[] = [],
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    tints = [0xe8453c, 0xffc83d, 0x35a7e0, 0x5cc45a, 0xf27fc2, 0xf5f0e2],
    poles = new Set<string>();
  for (const [ax, az, bx, bz] of FLAGS) {
    for (const [x, z] of [
      [ax, az],
      [bx, bz],
    ] as const) {
      const k = `${x},${z}`;
      if (poles.has(k)) continue;
      poles.add(k);
      const o = turn(x, z, 0, col.height(x, z));
      m.paint([70, 76, 84]);
      m.drum(o, 0, 0, -0.3, 0.09, 0.06, 6.4, SKIN.plain);
      m.paint([232, 186, 60]);
      m.drum(o, 0, 0, 6.05, 0.12, 0.02, 0.3, SKIN.plain);
      col.addCircle(x, z, 0.14, o.y + 6);
    }
    const len = Math.hypot(bx - ax, bz - az),
      n = Math.round(len / 0.55),
      ya = col.height(ax, az) + 5.9,
      yb = col.height(bx, bz) + 5.9,
      yaw = Math.atan2(-(bz - az), bx - ax),
      sag = len * 0.055;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      at.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(
            ax + (bx - ax) * t,
            ya + (yb - ya) * t - Math.sin(Math.PI * t) * sag,
            az + (bz - az) * t,
          ),
          q.setFromAxisAngle(up, yaw).clone(),
          new THREE.Vector3(1, 1, 1),
        ),
      );
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-0.21, 0, 0, 0.21, 0, 0, 0, -0.42, 0], 3),
  );
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3),
  );
  const mesh = new THREE.InstancedMesh(
    g,
    new THREE.MeshStandardMaterial({side: THREE.DoubleSide, roughness: 0.9}),
    at.length,
  );
  at.forEach((v, i) => {
    mesh.setMatrixAt(i, v);
    mesh.setColorAt(i, new THREE.Color(tints[i % tints.length]!));
  });
  mesh.castShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}
