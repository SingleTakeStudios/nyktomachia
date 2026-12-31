import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, put, turn, type Plot} from '../realcity/mason.ts';
import {raiseSpans} from '../realcity/spans.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  ST = SKIN.stone,
  STEEL = [96, 104, 110],
  GRANITE = [176, 168, 152],
  SAND = [206, 178, 134],
  GOLD = [214, 170, 74],
  PALE = [226, 222, 212],
  ROOF = [92, 88, 82],
  PINK = [196, 160, 140];

/** What no map can draw in Sydney: the sails, the arch over the harbour, the tower like a needle, the fort on its rock, the cathedral, and a face with a very wide smile. */
export function raiseSydney(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  raiseSpans(m, col, GRANITE);
  arch(m);
  needle(m, at(-287, 932));
  fort(m, turn(1258.5, -787.5, -0.6, 2));
  spires(m, at(131, 1024, 1.69));
  const sails = opera(m, turn(292, -545, -1.36, 2.6)),
    face = smile(m, turn(-314, -1957, 1.0, col.ground(-314, -1957)));
  const g = m.finish(material);
  g.add(sails, face);
  return g;
}
/** Five hundred metres of steel, with four pylons that carry nothing. The street hangs below it. */
function arch(m: Mason) {
  const ax = -254,
    az = -824,
    bx = 13,
    bz = -1331,
    len = Math.hypot(bx - ax, bz - az),
    o = turn(ax, az, Math.atan2(bz - az, bx - ax), 0),
    N = 28,
    A = (i: number) => 26 + (i / N) * (len - 52),
    low = (i: number) => 9 + 96 * (1 - (2 * (i / N) - 1) ** 2),
    top = (i: number) => 58 + 74 * (1 - Math.abs(2 * (i / N) - 1) ** 2.1),
    deck = 37;
  for (const s of [-1, 1]) {
    const b = s * 15;
    m.paint(STEEL);
    for (let i = 0; i <= N; i++) {
      m.block(o, A(i), b, low(i), 1.1, top(i) - low(i), 1.1, false, P);
      if (low(i) > deck + 3)
        m.block(o, A(i), b, deck - 2, 0.7, low(i) - deck + 2, 0.7, false, P);
      if (i === N) break;
      m.slab(o, A(i), low(i) + 1, A(i + 1), low(i + 1) + 1, b, 2.2, 2.4, P);
      m.slab(o, A(i), top(i) + 1, A(i + 1), top(i + 1) + 1, b, 2, 1.8, P);
      if (i < N / 2) m.slab(o, A(i), top(i), A(i + 1), low(i + 1), b, 1, 1, P);
      else m.slab(o, A(i), low(i), A(i + 1), top(i + 1), b, 1, 1, P);
    }
  }
  m.paint(STEEL);
  for (let i = 0; i <= N; i++) {
    if (low(i) > deck + 9) m.block(o, A(i), 0, low(i), 1, 1, 30, false, P);
    m.block(o, A(i), 0, top(i), 1, 1, 30, false, P);
  }
  m.block(o, len / 2, 0, deck - 3.2, len - 40, 1.6, 31, false, P);
  for (const a of [4, len - 4])
    for (const s of [-1, 1]) {
      m.paint(GRANITE);
      m.block(o, a, s * 22, -14, 20, 56, 15, true, ST);
      m.block(o, a, s * 22, 42, 17, 40, 12.5, false, ST);
      m.block(o, a, s * 22, 82, 18.4, 3, 13.8, false, ST);
      m.block(o, a, s * 22, 85, 14, 4, 10, false, ST);
    }
}
/** Three hundred and nine metres, held up by fifty-six cables. */
function needle(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 0, 0, -3, 48, 47, 44, true, G);
  m.drum(o, 0, 0, 40, 3.6, 3.6, 208, P, 250);
  m.paint(STEEL);
  for (let i = 0; i < 28; i++) {
    const t = (i / 28) * Math.PI * 2,
      e = turn(o.x, o.z, t, o.y);
    m.slab(e, 3.6, 176, 15.5, 252, 0, 0.18, 0.18, P);
    m.slab(e, 18, 44, 3.6, 176, 0, 0.18, 0.18, P);
  }
  m.paint(GOLD);
  m.drum(o, 0, 0, 246, 9, 15.5, 8, P);
  m.paint([120, 96, 40]);
  m.drum(o, 0, 0, 254, 16, 16.6, 13, G);
  m.paint(GOLD);
  m.drum(o, 0, 0, 267, 16.6, 13, 6, P);
  m.disc(o, 0, 0, 273, 13, P);
  m.drum(o, 0, 0, 273, 6, 4, 9, P);
  m.paint(PALE);
  m.drum(o, 0, 0, 282, 1.4, 0.3, 27, P);
}
/** A round tower on a small rock. Its gun used to tell the ships the time. */
function fort(m: Mason, o: Plot) {
  m.paint(SAND);
  m.block(o, 0, 0, -8, 72, 9.5, 24, true, ST);
  m.drum(o, -24, 0, 1, 8.6, 7.4, 12, ST, 12.5);
  m.drum(o, -24, 0, 13, 7.9, 7.9, 1.2, ST);
  m.block(o, 10, 0, 1, 34, 6, 9, true, ST);
  m.roof(o, 10, 7, 34, 10, 3);
  m.paint(PALE);
  m.drum(o, 32, 0, 1, 1.6, 1.3, 7, P, 8);
  m.paint([190, 40, 36]);
  m.cone(o, 32, 0, 8, 1.7, 0.1, 1.8, P);
}
/** The cathedral of golden stone: a long nave and two spires to the south. */
function spires(m: Mason, o: Plot) {
  m.paint(SAND);
  for (const s of [-1, 1]) {
    m.block(o, 47, s * 11, -1, 10, 40, 10, true, ST);
    m.cone(o, 47, s * 11, 39, 5.4, 0.2, 32, P);
  }
  m.block(o, -8, 0, 0, 14, 44, 14, false, ST);
  m.paint(ROOF);
  m.roof(o, 0, 27, 100, 18, 9);
}
/** The sails: every half is a triangle bent over a ball. `v` holds the three corners, `k` how far it swells. */
function opera(m: Mason, o: Plot): THREE.Group {
  m.paint(PINK);
  m.block(o, 0, 0, -8, 186, 13, 104, true, ST);
  m.block(o, -58, 0, 5, 60, 4, 84, true, ST);
  m.block(o, 8, 0, 5, 120, 7, 86, true, ST);
  m.paint([84, 60, 44]);
  for (const [b, w] of [
    [-21, 30],
    [23, 25],
  ] as const)
    m.block(o, 14, b, 12, 96, 9, w, false, G);
  const pos: number[] = [],
    idx: number[] = [],
    n = 9,
    W = (a: number, b: number, y: number) => {
      const [x, z] = put(o, a, b);
      return new THREE.Vector3(x, o.y + y, z);
    };
  const half = (
    c: [THREE.Vector3, THREE.Vector3, THREE.Vector3],
    k: number,
    out: THREE.Vector3,
  ) => {
    const at = pos.length / 3,
      q = new THREE.Vector3();
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const u = i / n,
          v = j / n,
          w = 1 - u - v;
        q.set(0, 0, 0)
          .addScaledVector(c[0], u)
          .addScaledVector(c[1], v)
          .addScaledVector(c[2], w)
          .addScaledVector(out, k * (1 - u * u - v * v - w * w));
        pos.push(q.x, q.y, q.z);
      }
    let row = at;
    for (let i = 0; i < n; i++) {
      const len = n - i + 1;
      for (let j = 0; j < len - 1; j++) {
        idx.push(row + j, row + j + 1, row + len + j);
        if (j < len - 2)
          idx.push(row + j + 1, row + len + j + 1, row + len + j);
      }
      row += len;
    }
  };
  /** One sail over the axis at `b`: feet at `a`, the peak leans `lean` metres ahead of them (north is positive). */
  const sail = (a: number, b: number, w: number, h: number, lean: number) => {
    for (const s of [-1, 1]) {
      const foot = W(a, b + s * w, 11),
        peak = W(a + lean, b, 12 + h),
        back = W(a - lean * 0.85, b, 12 + h * 0.12),
        side = W(a, b + s * 10, 20)
          .sub(W(a, b, 11))
          .normalize();
      half([foot, peak, back], w * 0.42, side);
    }
  };
  for (const [b, k] of [
    [-21, 1],
    [23, 0.82],
  ] as const) {
    sail(48, b, 15 * k, 34 * k, 34 * k);
    sail(18, b, 18 * k, 46 * k, 34 * k);
    sail(-14, b, 19 * k, 55 * k, 30 * k);
    sail(-40, b, 15 * k, 27 * k, -26 * k);
  }
  sail(-70, -34, 8, 13, 12);
  sail(-82, -34, 7, 10, -10);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      color: 0xf4f0e6,
      roughness: 0.32,
      side: THREE.DoubleSide,
      emissive: 0xfff0d8,
      emissiveIntensity: 0.22,
    }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
/** The way into the fun fair leads through its mouth. */
function smile(m: Mason, o: Plot): THREE.Object3D {
  for (const s of [-1, 1]) {
    m.paint([232, 208, 150]);
    m.block(o, 0, s * 12.5, -2, 8, 24, 7, true, P);
    m.paint([70, 150, 190]);
    m.block(o, 0, s * 12.5, 22, 6, 5, 5, false, P);
    m.paint([230, 90, 60]);
    m.cone(o, 0, s * 12.5, 27, 3, 0.2, 6, P);
  }
  if (typeof document === 'undefined') return new THREE.Group(); // the tests have no page
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const p = c.getContext('2d')!;
  const disc = (x: number, y: number, r: number, f: string, sy = 1) => {
    p.save();
    p.translate(x, y);
    p.scale(1, sy);
    p.fillStyle = f;
    p.beginPath();
    p.arc(0, 0, r, 0, 7);
    p.fill();
    p.restore();
  };
  p.strokeStyle = '#ffd24a';
  p.lineWidth = 12;
  for (let i = 0; i < 24; i++) {
    const a = Math.PI + (i / 23) * Math.PI;
    p.beginPath();
    p.moveTo(256, 250);
    p.lineTo(256 + Math.cos(a) * 252, 250 + Math.sin(a) * 246);
    p.stroke();
  }
  disc(256, 262, 190, '#f7c9a0');
  disc(150, 300, 40, '#ee7f6a');
  disc(362, 300, 40, '#ee7f6a');
  for (const x of [185, 327]) {
    disc(x, 205, 42, '#ffffff', 0.86);
    disc(x, 208, 24, '#2f7fc4');
    disc(x, 208, 11, '#101820');
    p.strokeStyle = '#7a3a1e';
    p.lineWidth = 10;
    p.beginPath();
    p.arc(x, 205, 58, Math.PI * 1.15, Math.PI * 1.85);
    p.stroke();
  }
  disc(256, 275, 20, '#eda27c');
  p.fillStyle = '#c8202a';
  p.beginPath();
  p.moveTo(108, 330);
  p.quadraticCurveTo(256, 372, 404, 330);
  p.quadraticCurveTo(400, 505, 256, 510);
  p.quadraticCurveTo(112, 505, 108, 330);
  p.fill();
  p.fillStyle = '#ffffff';
  p.beginPath();
  p.moveTo(122, 340);
  p.quadraticCurveTo(256, 380, 390, 340);
  p.lineTo(384, 372);
  p.quadraticCurveTo(256, 412, 128, 372);
  p.fill();
  p.fillStyle = '#1a0a0c';
  p.beginPath();
  p.ellipse(256, 470, 92, 56, 0, 0, 7);
  p.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(21, 21),
    new THREE.MeshStandardMaterial({
      map: t,
      emissiveMap: t,
      emissive: 0xffffff,
      emissiveIntensity: 0.4,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.6,
    }),
  );
  face.position.set(o.x, o.y + 12.5, o.z);
  face.rotation.y = Math.atan2(o.c, o.s);
  return face;
}
