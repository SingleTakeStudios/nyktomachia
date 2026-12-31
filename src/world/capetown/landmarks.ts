import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, put, turn, type Plot} from '../realcity/mason.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  ST = SKIN.stone,
  OCHRE = [226, 186, 110],
  SAND = [214, 190, 148],
  PALE = [236, 230, 216],
  RED = [186, 46, 40],
  DARK = [44, 46, 52],
  LEAD = [98, 108, 116],
  CRANE = [232, 128, 40],
  BLUE = [70, 120, 170],
  WHITE = [244, 244, 240],
  IRON = [58, 60, 62],
  CLAY = [150, 72, 44];

/** What no map can draw in Cape Town: the castle that is a star, the red clock, the gun that says when it is noon, the cranes. */
export function raiseCapetown(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  castle(m, at(889, -235, 0.32));
  clock(m, at(384, -2387, 0.6));
  hall(m, at(556, -302, 0.77));
  guns(m, at(-597, -1436, 0.9));
  cableway(m, col);
  for (const [x, z, yaw] of [
    [760, -1960, -0.78],
    [860, -1860, -0.78],
    [1560, -1330, -0.78],
    [1650, -1240, -0.78],
  ] as const)
    crane(m, at(x, z, yaw));
  const g = m.finish(material);
  g.add(mountain(col));
  return g;
}
/** The edge of the table: where the rock breaks off towards the city. */
export const EDGE_Z = (x: number) =>
  3190 +
  70 * Math.sin(x / 210) +
  45 * Math.sin(x / 83 + 1) +
  Math.max(0, Math.abs(x + 180) - 1150) ** 1.35 * 0.35;
const MESA = 1062,
  ramp = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
/** Six hundred million years old, a kilometre high and flat enough for a picnic. The public heights have worn it round, and it stands outside the map, so it is drawn here: slopes, a wall of rock with gullies, and the top. Beside it Devil's Peak. */
function mountain(col: CollisionWorld): THREE.Mesh {
  const NX = 260,
    NZ = 120,
    X0 = -2560,
    X1 = 3000,
    Z0 = 2520,
    Z1 = 6200,
    pos: number[] = [],
    rgb: number[] = [],
    idx: number[] = [],
    c = new THREE.Color(),
    rock = new THREE.Color(0xa59a8a),
    dark = new THREE.Color(0x6b6257),
    bush = new THREE.Color(0x8a7f6c),
    top = new THREE.Color(0x958b78);
  for (let j = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++) {
      const x = X0 + ((X1 - X0) * i) / NX,
        z = Z0 + (Z1 - Z0) * Math.pow(j / NZ, 1.7),
        g0 = col.ground(Math.max(-2540, Math.min(2540, x)), 2540),
        e = EDGE_Z(x),
        cut =
          26 * Math.abs(Math.sin(x / 31)) + 34 * Math.abs(Math.sin(x / 77 + 2)),
        foot = g0 + (Math.max(g0 + 60, 640) - g0) * ramp(2540, e - 60, z),
        wide = ramp(-2300, -1420, x) * ramp(1750, 1150, x),
        wall = ramp(e - 70 + cut, e + 40 + cut, z),
        dp =
          1000 *
          Math.exp(
            -(Math.hypot((x - 2000) / 620, (z - 3050) / 700) ** 1.5) * 1.5,
          );
      const mesa = foot + (MESA + 9 * Math.sin(x / 140) - foot) * wall * wide,
        y =
          Math.max(
            mesa * (1 - 0.35 * ramp(4600, 6200, z)),
            dp,
            foot * (0.55 + 0.45 * wide),
          ) -
          (j === 0 ? 40 : 0) +
          8 * Math.sin(x / 19 + z / 23) * (1 - wall);
      pos.push(x, y, z);
      const steep = wall * (1 - wall) * 4 * wide + (dp > mesa ? 0.5 : 0);
      c.copy(bush)
        .lerp(top, wall)
        .lerp(rock, Math.min(1, steep * 1.4))
        .lerp(dark, Math.min(1, steep) * (cut > 34 ? 0.55 : 0.12));
      rgb.push(c.r, c.g, c.b);
    }
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i,
        b = a + NX + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const o = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      flatShading: true,
      fog: false,
      transparent: true,
    }),
  );
  o.renderOrder = 5.9;
  /* after the plasma, before the lights: the wall must not hide the mountain */ return o;
}
/** Five corners, so that no wall has to be alone. */
function castle(m: Mason, o: Plot) {
  const R = 92,
    pts = Array.from({length: 5}, (_, i) => {
      const a = (i / 5) * 6.283;
      return [Math.cos(a) * R, Math.sin(a) * R] as const;
    });
  pts.forEach(([a, b], i) => {
    const [c, d] = pts[(i + 1) % 5]!,
      mid = put(o, (a + c) / 2, (b + d) / 2),
      yaw = Math.atan2(o.s, o.c) + Math.atan2(d - b, c - a),
      w = Math.hypot(c - a, d - b),
      e = turn(mid[0], mid[1], yaw, o.y);
    m.paint(OCHRE);
    if (i === 2) {
      for (const s of [-1, 1])
        m.block(e, s * (w / 4 + 2.5), 0, -3, w / 2 - 5, 12, 6, true, ST);
      m.block(e, 0, 0, 6, 10, 3, 6, false, ST);
      m.paint(PALE);
      m.block(e, 0, 0, 9, 5, 7, 5, false, P);
      m.paint(DARK);
      m.cone(e, 0, 0, 16, 2.6, 0.2, 3, P);
    } else m.block(e, 0, 0, -3, w, 12, 6, true, ST);
    const tip = turn(
      ...put(o, a * 1.1, b * 1.1),
      Math.atan2(o.s, o.c) + Math.atan2(b, a) + Math.PI / 4,
      o.y,
    );
    m.paint(SAND);
    m.block(tip, 0, 0, -3, 30, 13, 30, true, ST);
  });
  m.paint(OCHRE);
  m.block(o, 0, 0, -1, 14, 9, 96, true, ST);
  m.paint(CLAY);
  m.roof(o, 0, 8, 14, 96, 2.5);
}
function clock(m: Mason, o: Plot) {
  for (let i = 0; i < 3; i++) {
    m.paint(i % 2 ? WHITE : RED);
    m.drum(
      o,
      0,
      0,
      -1 + i * 6,
      3.9 - i * 0.3,
      3.7 - i * 0.3,
      6.05,
      P,
      i ? 0 : 18,
    );
  }
  m.paint(WHITE);
  for (let i = 0; i < 6; i++)
    m.disc(turn(o.x, o.z, 0, o.y), 0, 0, 17.05 + i * 0.01, 3.4, P);
  m.paint(PALE);
  for (let q = 0; q < 6; q++) {
    const e = turn(o.x, o.z, (q / 6) * 6.283, o.y);
    m.block(e, 3.4, 0, 12.4, 0.3, 2.6, 2.4, false, P);
    m.paint(DARK);
    m.block(e, 3.6, 0, 13.6, 0.1, 1, 0.14, false, P);
    m.block(e, 3.6, 0.35, 13.6, 0.1, 0.14, 0.8, false, P);
    m.paint(PALE);
  }
  m.paint(RED);
  m.cone(o, 0, 0, 17, 4, 0.3, 6.5, P);
  m.paint(DARK);
  m.drum(o, 0, 0, 23.4, 0.12, 0.06, 3, P);
}
function hall(m: Mason, o: Plot) {
  m.paint(SAND);
  m.block(o, 0, 0, 14, 11, 34, 11, false, ST);
  m.paint(PALE);
  for (let q = 0; q < 4; q++) {
    const e = turn(o.x, o.z, Math.atan2(o.s, o.c) + (q * Math.PI) / 2, o.y);
    m.block(e, 5.6, 0, 38, 0.2, 5, 5, false, P);
    m.paint(DARK);
    m.block(e, 5.75, 0, 40.3, 0.1, 2, 0.24, false, P);
    m.block(e, 5.75, 0.7, 40.3, 0.1, 0.24, 1.6, false, P);
    m.paint(PALE);
  }
  m.paint(LEAD);
  m.drum(o, 0, 0, 48, 4.6, 4, 6, P);
  m.cone(o, 0, 0, 54, 4.2, 0.2, 8, P);
}
/** Every day but Sunday, for two hundred years, and still somebody jumps. */
function guns(m: Mason, o: Plot) {
  m.paint(PALE);
  m.block(o, 0, 0, -1.5, 14, 1.62, 6, true, P);
  m.block(o, -9, -3, -1, 6, 4, 5, true, ST);
  m.paint(CLAY);
  m.roof(
    turn(...put(o, 0, -3), Math.atan2(o.s, o.c), o.y),
    -9,
    3,
    6.6,
    5.6,
    1.6,
  );
  for (const a of [-3, 3]) {
    m.paint([92, 62, 40]);
    m.block(o, a, 0.4, 0.12, 1.1, 0.7, 2.2, true, P);
    m.paint(IRON);
    const e = turn(...put(o, a, 0), Math.atan2(o.s, o.c) + Math.PI / 2, o.y);
    m.slab(e, -1.5, 1.25, 2, 1.55, 0, 0.52, 0.52, P);
    m.slab(e, 1.7, 1.6, 2.1, 1.63, 0, 0.64, 0.64, P);
  }
}
function crane(m: Mason, o: Plot) {
  m.paint(CRANE);
  for (const a of [-13, 13])
    for (const b of [-9, 9]) {
      m.block(o, a, b, -1, 1.6, 46, 1.6, true, P);
      m.block(o, 0, b, 40, 28, 2, 1.4, false, P);
    }
  m.block(o, 14, 0, 44, 96, 2.4, 3, false, P);
  m.block(o, -8, 0, 46, 10, 5, 8, false, G);
  for (const b of [-9, 9]) m.slab(o, -13, 46, 0, 66, b * 0.4, 0.8, 0.8, P);
  m.slab(o, 0, 66, 58, 46.6, 0, 0.5, 0.5, P);
  m.paint(BLUE);
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 1 + (i % 3); k++) {
      m.paint([BLUE, RED, SAND, CRANE, LEAD][(i + k) % 5]!);
      m.block(o, -34, -14 + i * 7, k * 2.6, 12.2, 2.55, 2.45, k === 0, P);
    }
}
/** A thread up to the edge of the table. The mountain itself comes from the heights. */
function cableway(m: Mason, col: CollisionWorld) {
  const a = [-1370, 2280] as const,
    b = [-1290, EDGE_Z(-1290) + 60] as const,
    y0 = col.ground(...a) + 10,
    yaw = Math.atan2(b[1] - a[1], b[0] - a[0]),
    o = turn(a[0], a[1], yaw, 0),
    L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    y1 = MESA + 10;
  m.paint(PALE);
  m.block(
    turn(a[0], a[1], yaw, col.ground(...a)),
    0,
    0,
    -3,
    26,
    15,
    18,
    true,
    G,
  );
  m.paint(DARK);
  for (const s of [-2.5, 2.5]) m.slab(o, 0, y0, L, y1, s, 0.12, 0.12, P);
  m.paint([210, 60, 50]);
  const k = 0.36,
    e = turn(...put(o, L * k, 2.5), yaw, y0 + (y1 - y0) * k);
  m.drum(e, 0, 0, -4.4, 2.6, 2.6, 2.6, G);
  m.drum(e, 0, 0, -1.8, 2.6, 0.4, 0.6, P);
}
/** They had never seen the point of flying. */
