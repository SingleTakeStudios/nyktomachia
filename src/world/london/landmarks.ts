import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, turn, type Plot} from '../realcity/mason.ts';
import {raiseSpans} from '../realcity/spans.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  ST = SKIN.stone,
  HONEY = [196, 170, 122],
  PALE = [222, 218, 206],
  LEAD = [98, 108, 116],
  GOLD = [226, 180, 66],
  RED = [178, 24, 34],
  SKY = [120, 164, 196],
  GLASS = [150, 176, 196],
  NAVY = [110, 124, 138],
  DARK = [44, 48, 56],
  CREAM = [244, 236, 204];
/** Where the van drives between the two towers of the bridge: its middle, and which way it runs. */
const DRAW = {x: 2370, z: -4, yaw: Math.atan2(295, -125)};

/** What no map can draw in London: the clock, the dome, the wheel, a splinter of glass, the bridge that opens, an admiral on a very high column, and buses. */
export function raiseLondon(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  raiseSpans(m, col, [170, 160, 144]);
  {
    const [x, z, yaw] = BEN,
      y = col.ground(x, z);
    col.addBox(x, z, 14.4, 14.4, -yaw, y - 3, y + 75);
  }
  victoria(m, at(-1100, 792, 0.1));
  cathedral(m, at(768, -922, 0.16));
  minster(m, at(-1242, 682, 0.12));
  shard(m, at(1603, 125, 0.4));
  gherkin(m, at(2025, -998));
  drawbridge(m, turn(DRAW.x, DRAW.z, DRAW.yaw, 0));
  admiral(m, at(-1279, -252));
  belfast(m, turn(1956, -119, 0.27, 0));
  for (const [x, z, yaw] of [
    [-1306, -212, 0.3],
    [-535, 150, 1.2],
    [905, -822, 0.1],
    [-1165, 590, 1.5],
    [330, 1062, 0.6],
  ] as const)
    bus(m, at(x, z, yaw));
  canary(m);
  const g = m.finish(material);
  g.add(wheel(col.ground(-706, 240)));
  return g;
}
/** Everybody calls the tower by the name of the bell. The bell does not mind. It is a model (monuments.ts). */
export const BEN = [-1045, 533, 0.1] as const;
const pyramid = (
  m: Mason,
  o: Plot,
  y: number,
  w0: number,
  w1: number,
  h: number,
  n = 9,
) => {
  for (let i = 0; i < n; i++) {
    const w = w0 + (w1 - w0) * ((i + 0.5) / n);
    m.block(o, 0, 0, y + (i / n) * h, w, h / n + 0.05, w, false, P);
  }
};
function victoria(m: Mason, o: Plot) {
  m.paint(HONEY);
  m.block(o, 0, 0, -1, 22, 84, 22, true, P);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      m.drum(o, a * 11, b * 11, 0, 2, 2, 90, P);
      m.paint(LEAD);
      m.cone(o, a * 11, b * 11, 90, 2.3, 0.2, 9, P);
      m.paint(HONEY);
    }
  m.paint([150, 126, 88]);
  for (const s of [-1, 1])
    for (const c of [-5, 0, 5]) {
      m.block(o, c, s * 11.05, 18, 3, 58, 0.1, false, P);
      m.block(o, s * 11.05, c, 18, 0.1, 58, 3, false, P);
    }
  m.paint(LEAD);
  pyramid(m, o, 83, 18, 6, 6, 5);
  m.paint(DARK);
  m.drum(o, 0, 0, 89, 0.4, 0.2, 24, P);
  m.paint(RED);
  m.block(o, 2.6, 0, 108, 5, 3, 0.08, false, P);
}
/** The dome that stood when everything round it was on fire. */
function cathedral(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, -2, 0, -1, 152, 31, 36, true, ST);
  m.block(o, 14, 0, -1, 34, 31, 76, true, ST);
  m.block(o, -66, 0, -1, 24, 33, 54, true, ST);
  m.paint(LEAD);
  m.roof(o, -36, 30, 62, 20, 5);
  m.roof(o, 52, 30, 40, 20, 5);
  m.paint(PALE);
  for (const s of [-1, 1]) {
    m.drum(o, -70, s * 20, 32, 6, 5.4, 18, P);
    m.drum(o, -70, s * 20, 50, 4.2, 3, 9, P);
    m.paint(LEAD);
    m.cone(o, -70, s * 20, 59, 3.4, 0.4, 5, P);
    m.paint(GOLD);
    m.drum(o, -70, s * 20, 64, 0.7, 0.2, 2, P);
    m.paint(PALE);
  }
  for (let i = -3; i <= 3; i++) m.drum(o, -80, i * 5, 0, 1.4, 1.2, 17, ST, 17);
  m.block(o, -80, 0, 17, 6, 4, 38, false, P);
  m.drum(o, 14, 0, 30, 21, 20, 14, P);
  for (let i = 0; i < 32; i++) {
    const e = turn(o.x + o.c * 14, o.z + o.s * 14, (i / 32) * 6.283, o.y);
    m.drum(e, 20.6, 0, 43, 0.75, 0.65, 13, P);
  }
  m.drum(o, 14, 0, 43, 17.4, 17.4, 13, P);
  m.drum(o, 14, 0, 56, 21.4, 21.4, 1.6, P);
  m.drum(o, 14, 0, 57.6, 17.6, 17.2, 7, P);
  m.paint(LEAD);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 1.38,
      b = ((i + 1) / 9) * 1.38;
    m.drum(
      o,
      14,
      0,
      64.6 + Math.sin(a) * 21,
      Math.cos(a) * 17.2,
      Math.cos(b) * 17.2,
      (Math.sin(b) - Math.sin(a)) * 21 + 0.02,
      P,
    );
  }
  m.paint(PALE);
  m.drum(o, 14, 0, 85, 3.6, 3.2, 11, P);
  m.paint(LEAD);
  m.cone(o, 14, 0, 96, 3.2, 0.7, 5, P);
  m.paint(GOLD);
  m.drum(o, 14, 0, 101, 1.4, 1.4, 2.6, P);
  m.block(o, 14, 0, 103.6, 0.4, 6, 0.4, false, P);
  m.block(o, 14, 0, 106.6, 0.4, 0.5, 3, false, P);
}
function minster(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 0, 0, -1, 140, 32, 24, true, ST);
  m.block(o, 14, 0, -1, 22, 32, 58, true, ST);
  m.block(o, 0, 0, -1, 130, 14, 40, true, ST);
  m.paint(LEAD);
  m.roof(o, 0, 31, 140, 24, 8);
  m.paint(PALE);
  for (const s of [-1, 1]) {
    m.block(o, -72, s * 10, -1, 11, 69, 11, true, ST);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        m.cone(o, -72 + a * 4.8, s * 10 + b * 4.8, 68, 0.9, 0.05, 6, P);
  }
}
/** Three hundred and ten metres of glass that was never quite finished at the top. */
function shard(m: Mason, o: Plot) {
  m.paint(GLASS);
  for (let i = 0; i < 22; i++) {
    const w = 56 * (1 - i / 24.5);
    m.block(o, 0, 0, i * 12.2 - 1, w, 12.3, w * 0.86, i < 3, G);
  }
  m.paint(SKY);
  for (let q = 0; q < 4; q++) {
    const e = turn(o.x, o.z, Math.atan2(o.s, o.c) + (q * Math.PI) / 2, o.y);
    m.slab(e, 6.2, 262, 1.6 + (q % 2), 296 + q * 5, 0, 6 - q * 0.6, 0.5, P);
  }
}
function gherkin(m: Mason, o: Plot) {
  const R = (t: number) =>
    24.6 *
    (1 + 0.15 * Math.sin(t * Math.PI)) *
    Math.sqrt(Math.max(0, 1 - Math.max(0, t - 0.36) ** 2 / 0.42));
  for (let i = 0; i < 20; i++) {
    m.paint(i % 2 ? GLASS : [84, 112, 128]);
    m.drum(
      o,
      0,
      0,
      i * 9 - 1,
      R(i / 20),
      Math.max(0.6, R((i + 1) / 20)),
      9.05,
      i < 18 ? G : P,
      i < 2 ? 18 : 0,
    );
  }
}
/** Two towers that look eight hundred years old and are full of steam engines. */
function drawbridge(m: Mason, o: Plot) {
  for (const s of [-1, 1]) {
    const a = s * 40;
    m.paint([150, 142, 128]);
    m.block(o, a, 0, -10, 24, 17, 46, false, P);
    m.paint(PALE);
    for (const b of [-1, 1]) {
      m.block(o, a, b * 9.6, 5, 17, 38, 5, true, ST);
    }
    m.block(o, a, 0, 16, 17, 27, 24, false, ST);
    for (const c of [-1, 1])
      for (const b of [-1, 1]) {
        m.paint(PALE);
        m.drum(o, a + c * 8.4, b * 12, 5, 1.8, 1.8, 44, P);
        m.paint(LEAD);
        m.cone(o, a + c * 8.4, b * 12, 49, 2, 0.1, 9, P);
      }
    m.paint(LEAD);
    pyramid(m, o2(o, a), 43, 17, 2, 17);
    m.paint(GOLD);
    m.drum(o, a, 0, 60, 0.3, 0.1, 4, P);
  }
  m.paint(SKY);
  for (const b of [-1, 1]) {
    m.block(o, 0, b * 6.5, 38, 64, 4.4, 3.4, false, G);
    for (const s of [-1, 1])
      for (let i = 0; i < 10; i++) {
        const y = (t: number) => 38 - 30 * (1 - (1 - t) ** 2),
          x = (t: number) => s * (49 + 76 * t);
        m.slab(
          o,
          x(i / 10),
          y(i / 10),
          x((i + 1) / 10),
          y((i + 1) / 10),
          b * 9.4,
          0.9,
          1.4,
          P,
        );
        m.block(
          o,
          x((i + 0.5) / 10),
          b * 9.4,
          7,
          0.24,
          Math.max(0.2, y((i + 0.5) / 10) - 7),
          0.24,
          false,
          P,
        );
      }
  }
}
const o2 = (o: Plot, a: number): Plot => ({
  ...o,
  x: o.x + o.c * a,
  z: o.z + o.s * a,
});
function admiral(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 0, 0, -0.5, 9, 6, 9, true, P);
  m.drum(o, 0, 0, 5.5, 1.9, 1.6, 38, P);
  m.block(o, 0, 0, 43.5, 4.4, 2, 4.4, false, P);
  m.paint(DARK);
  m.cone(o, 0, 0, 45.5, 0.9, 0.5, 4.4, P);
  m.drum(o, 0, 0, 49.9, 0.42, 0.36, 0.9, P);
  m.block(o, 0, 0, 50.7, 0.4, 0.5, 1.7, false, P);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      m.block(o, a * 9, b * 9, -0.2, 6, 2, 2.6, true, P);
      m.block(o, a * 9, b * 9, 1.8, 5, 1.6, 1.6, false, P);
      m.drum(o, a * 9 + 2.2, b * 9, 2.8, 0.9, 0.7, 1.6, P);
    }
}
function belfast(m: Mason, o: Plot) {
  m.paint(NAVY);
  m.block(o, 0, 0, -3, 150, 9, 18, true, P);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      m.block(
        o,
        s * (78 + i * 5),
        0,
        -3,
        5.2,
        9 + i * 0.5,
        16 - i * 4,
        false,
        P,
      );
  m.paint([140, 152, 164]);
  m.block(o, 8, 0, 6, 62, 6, 13, true, G);
  m.block(o, 24, 0, 12, 18, 7, 10, false, G);
  for (const a of [-6, 14]) m.drum(o, a, 0, 12, 2.4, 2.2, 13, P);
  for (const [a, s] of [
    [56, 1],
    [46, 1],
    [-44, -1],
    [-54, -1],
  ] as const) {
    m.block(o, a, 0, 6, 8, 3, 8, false, P);
    for (const b of [-2, 0, 2])
      m.slab(o, a + s * 3, 8, a + s * 11, 9, b, 0.4, 0.4, P);
  }
  m.drum(o, 30, 0, 19, 0.5, 0.3, 20, P);
}
/** Red, two floors, and never when one needs it. */
function bus(m: Mason, o: Plot) {
  m.paint(RED);
  m.block(o, 0, 0, 0.45, 10.6, 1.05, 2.5, true, P);
  m.paint(DARK);
  m.block(o, 0, 0, 1.5, 10.5, 0.85, 2.44, false, P);
  m.paint(RED);
  m.block(o, 0, 0, 2.35, 10.6, 0.55, 2.5, false, P);
  m.paint(DARK);
  m.block(o, 0, 0, 2.9, 10.5, 0.85, 2.44, false, P);
  m.paint(RED);
  m.block(o, 0, 0, 3.75, 10.6, 0.5, 2.5, false, P);
  for (const a of [-5.2, -2.6, 0, 2.6, 5.2])
    m.block(o, a, 0, 1.5, 0.18, 2.3, 2.52, false, P);
  m.paint(CREAM);
  m.block(o, 0, 0, 2.55, 7.6, 0.24, 2.54, false, P);
  m.paint(DARK);
  for (const a of [-3.4, 3.2])
    for (const b of [-1, 1])
      m.block(o, a, b * 1.05, 0, 1, 0.95, 0.35, false, P);
}
/** The other city, downstream. */
function canary(m: Mason) {
  for (const [x, z, w, h] of [
    [6350, 60, 58, 235],
    [6280, 170, 54, 200],
    [6440, 180, 54, 200],
    [6180, 60, 48, 150],
    [6540, 40, 50, 170],
    [6260, 330, 44, 220],
    [6420, 340, 46, 140],
  ] as const) {
    const o = turn(x, z, 0.1, 0);
    m.paint(GLASS);
    m.block(o, 0, 0, -5, w, h + 5, w, false, G);
    if (h > 230) {
      m.paint(LEAD);
      pyramid(m, o, h, w, 2, 38, 7);
    }
  }
}
/** A hundred and thirty-five metres across, thirty-two eggs of glass, half an hour a turn. It has stopped, as one does when there is nobody one can believe. */
function wheel(y: number): THREE.Group {
  const g = new THREE.Group(),
    white = new THREE.MeshStandardMaterial({
      color: 0xe8ecf0,
      roughness: 0.4,
      metalness: 0.3,
    }),
    glass = new THREE.MeshStandardMaterial({
      color: 0xa8c8dc,
      roughness: 0.1,
      metalness: 0.5,
      emissive: 0xffc890,
      emissiveIntensity: 0.3,
    }),
    R = 60,
    hub = 68,
    disc = new THREE.Group();
  for (const [r, d, w] of [
    [R, 2.4, 0.45],
    [R, -2.4, 0.45],
    [R - 4, 0, 0.4],
  ] as const) {
    const o = new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 96), white);
    o.position.z = d;
    disc.add(o);
  }
  const spokes = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.09, 0.09, R - 4, 4).translate(
        0,
        (R - 4) / 2,
        0,
      ),
      white,
      64,
    ),
    pods = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 14, 10).scale(2, 2, 3.9),
      glass,
      32,
    ),
    q = new THREE.Matrix4(),
    t = new THREE.Matrix4();
  for (let i = 0; i < 64; i++)
    spokes.setMatrixAt(i, q.makeRotationZ((i / 64) * Math.PI * 2));
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    pods.setMatrixAt(
      i,
      t.makeTranslation(Math.cos(a) * (R + 3.2), Math.sin(a) * (R + 3.2), 0),
    );
  }
  disc.add(spokes, pods);
  disc.position.y = hub;
  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 22, 16).rotateX(Math.PI / 2),
    white,
  );
  axle.position.set(0, hub, 5);
  g.add(disc, axle);
  for (const s of [-1, 1]) {
    const a = new THREE.Vector3(s * 15, 0, 30),
      b = new THREE.Vector3(0, hub, 12),
      d = new THREE.Vector3().subVectors(b, a),
      leg = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1.8, d.length(), 10),
        white,
      );
    leg.position.copy(a).addScaledVector(d, 0.5);
    leg.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      d.normalize(),
    );
    g.add(leg);
  }
  g.traverse(o => {
    o.castShadow = true;
  });
  g.position.set(-706, y, 240);
  g.rotation.y = 1.62;
  return g;
}
