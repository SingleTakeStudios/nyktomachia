import type * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {frame, ICE} from '../realcity/ground.ts';
import {Mason, put, turn, type Plot} from '../realcity/mason.ts';
import {CLOCK_TOWER, DECKS} from './layout.ts';
import places from './places.json' with {type: 'json'};

const W = SKIN.rampart,
  P = SKIN.plain,
  BRICK = [150, 58, 46],
  WHITE = [226, 224, 216],
  GREEN = [44, 92, 72],
  GOLD = [222, 172, 62],
  STONE = [176, 172, 164],
  DARK = [34, 34, 38],
  SAND = [206, 190, 158],
  GLASS = [150, 178, 190];
type Tint = readonly number[];
/** The towers of the red wall, one after the other: where, how high, how wide, and which of them are gates. */
const TOWERS: readonly (readonly [
  x: number,
  z: number,
  tall: number,
  wide: number,
  gate?: true,
])[] = [
  [-224, -573, 60, 17],
  [-131, -500, 70, 14],
  [-25, -393, 34, 13],
  [94, -278, 71, 17, true],
  [97, -240, 17, 7],
  [111, -203, 38, 12],
  [145, -128, 37, 12],
  [200, 30, 46, 14],
  [126, 32, 27, 11],
  [19, 45, 30, 11],
  [-68, 58, 34, 11],
  [-136, 76, 38, 12],
  [-302, 145, 31, 11],
  [-401, 189, 59, 16],
  [-467, 114, 54, 15, true],
  [-456, 63, 33, 11],
  [-401, -73, 41, 12],
  [-328, -261, 76, 17, true],
  [-278, -409, 29, 11],
];

/** The skyline of Moscow: the wall and its towers, the painted domes, the theatre, the white cathedral, the tower by the river, and the banks of its bridges. */
export function raiseMoscow(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    low = (p: number[][]) => Math.min(...p.map(q => col.ground(q[0]!, q[1]!))),
    mid = (p: number[][], yaw?: number): Plot => {
      const f = frame(p);
      return turn(f.x, f.z, yaw ?? Math.atan2(f.uz, f.ux), low(p));
    };
  fortress(m, col);
  domes(m, turn(189, -276, 0.3, col.ground(189, -276)));
  cathedrals(m, col);
  theatre(m, col);
  river(m, mid(places.kotelniki, 0.72));
  arcade(m, mid(places.gum));
  museum(m, mid(places.history));
  bridges(m, col);
  return m.finish(material);
}

/** An onion: rings that swell and close to a point, in two colours by turns. */
function onion(
  m: Mason,
  o: Plot,
  a: number,
  b: number,
  y: number,
  r: number,
  h: number,
  one: Tint,
  two: Tint = one,
) {
  const R = [0.62, 0.86, 1, 0.97, 0.82, 0.58, 0.34, 0.16, 0.05],
    H = [0, 0.1, 0.24, 0.38, 0.52, 0.65, 0.77, 0.88, 1];
  for (let i = 0; i < R.length - 1; i++) {
    m.paint(i % 2 ? two : one);
    m.drum(
      o,
      a,
      b,
      y + H[i]! * h,
      r * R[i]!,
      r * R[i + 1]!,
      (H[i + 1]! - H[i]!) * h,
      P,
    );
  }
  m.paint(GOLD);
  m.drum(o, a, b, y + h, 0.12, 0.06, h * 0.32, P);
  m.drum(o, a, b, y + h * 1.08, 0.34, 0.34, 0.5, P);
}
const spike = (
  m: Mason,
  o: Plot,
  a: number,
  b: number,
  y: number,
  r: number,
  h: number,
  tint: Tint = GREEN,
) => {
  m.paint(tint);
  m.drum(o, a, b, y, r, 0.35, h, P);
  m.paint(GOLD);
  m.drum(o, a, b, y + h, 0.14, 0.05, 3.4, P);
  m.drum(o, a, b, y + h + 1, 0.55, 0.55, 1, P);
};

function fortress(m: Mason, col: CollisionWorld) {
  TOWERS.forEach(([x, z, tall, wide, gate], i) => {
    const [px, pz] = TOWERS[(i + TOWERS.length - 1) % TOWERS.length]!,
      [nx, nz, , nw] = TOWERS[(i + 1) % TOWERS.length]!,
      clock = tall === 71,
      o = turn(
        x,
        z,
        clock ? CLOCK_TOWER.yaw : Math.atan2(nz - pz, nx - px),
        col.ground(x, z),
      ),
      base = tall * 0.42;
    m.paint(BRICK, 600);
    if (gate) {
      const leg = (wide - 6) / 2;
      for (const s of [-1, 1])
        m.block(o, s * (3 + leg / 2), 0, -3, leg, base + 3, wide, true, W);
      m.block(o, 0, 0, 7.5, 6, base - 7.5, wide, true, W);
      m.arch(o, 0, 6, 4.5, 7.6, wide, 9, W);
    } else m.block(o, 0, 0, -4, wide, base + 4, wide, true, W);
    m.paint(WHITE);
    m.block(o, 0, 0, base, wide + 0.8, 0.7, wide + 0.8, false, P);
    m.paint(BRICK, 600);
    for (let k = 0; k < 6; k++)
      for (const s of [-1, 1]) {
        m.block(
          o,
          (k - 2.5) * (wide / 6),
          s * (wide / 2 - 0.4),
          base + 0.7,
          wide / 9,
          1.8,
          0.8,
          false,
          W,
        );
        m.block(
          o,
          s * (wide / 2 - 0.4),
          (k - 2.5) * (wide / 6),
          base + 0.7,
          0.8,
          1.8,
          wide / 9,
          false,
          W,
        );
      }
    const w2 = clock ? CLOCK_TOWER.half * 2 : wide * 0.66,
      h2 = clock ? CLOCK_TOWER.up + 5 - base : tall * 0.18;
    m.block(o, 0, 0, base, w2, h2, w2, true, W);
    m.paint(WHITE);
    m.block(o, 0, 0, base + h2, w2 + 0.6, 0.6, w2 + 0.6, false, P);
    const top = base + h2 + 0.6;
    if (clock) {
      m.paint(SAND);
      m.drum(o, 0, 0, top, 4.6, 4.2, 5, SKIN.stone);
      spike(m, o, 0, 0, top + 5, 4.8, tall - top - 5);
      for (const s of [-1, 1])
        for (const e of [-1, 1]) spike(m, o, s * 5.8, e * 5.8, top, 1, 5, SAND);
    } else spike(m, o, 0, 0, top, w2 * 0.66, tall - top);
    const L = Math.hypot(nx - x, nz - z),
      from = wide / 2 - 1,
      to = L - nw / 2 + 1,
      n = Math.max(1, Math.round((to - from) / 11)),
      run = turn(x, z, Math.atan2(nz - z, nx - x), 0);
    if (to - from < 4) return; // the wall to the next tower
    for (let k = 0; k < n; k++) {
      const l = (to - from) / n,
        a = from + (k + 0.5) * l,
        [qx, qz] = put(run, a, 0),
        g = col.ground(qx, qz),
        y = g + 9.5;
      m.paint(BRICK, 600);
      m.block(run, a, 0, g - 5, l + 0.05, y - g + 5, 4.2, true, W);
      m.paint(WHITE);
      m.block(run, a, 0, y, l, 0.25, 4.5, false, P);
      m.paint(BRICK, 600);
      for (let j = 0; j < 4; j++)
        m.block(
          run,
          a + (j - 1.5) * (l / 4),
          1.7,
          y + 0.25,
          l / 6.5,
          2.2,
          0.7,
          false,
          W,
        );
    }
  });
}

/** Nine churches on one foundation, no two domes alike. */
function domes(m: Mason, o: Plot) {
  m.paint(WHITE);
  m.block(o, 0, 0, -3, 46, 7, 46, true, SKIN.stone);
  m.paint(BRICK, 600);
  m.block(o, 0, 0, 4, 40, 6, 40, true, W);
  m.drum(o, 0, 0, 10, 7.4, 6.4, 18, W, 28);
  m.paint(WHITE);
  for (let k = 0; k < 4; k++)
    m.drum(o, 0, 0, 27 - k * 4, 7.4 - k * 0.1, 7.4 - k * 0.1, 0.6, P);
  m.paint([186, 70, 52]);
  m.drum(o, 0, 0, 28, 6.6, 1.4, 18, W);
  onion(m, o, 0, 0, 46, 2.3, 5.4, GOLD);
  const TINTS: readonly (readonly [Tint, Tint])[] = [
    [
      [42, 122, 84],
      [226, 190, 70],
    ],
    [
      [52, 98, 170],
      [232, 232, 226],
    ],
    [
      [186, 52, 44],
      [48, 128, 96],
    ],
    [
      [226, 160, 44],
      [46, 110, 84],
    ],
    [
      [44, 92, 160],
      [210, 72, 54],
    ],
    [
      [62, 140, 92],
      [186, 52, 44],
    ],
    [
      [232, 196, 84],
      [52, 98, 170],
    ],
    [
      [176, 48, 50],
      [236, 226, 200],
    ],
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2,
      big = i % 2 === 0,
      d = big ? 15.5 : 16.5,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      r = big ? 4.3 : 3.2,
      h = big ? 19 : 11;
    m.paint(BRICK, 600);
    m.drum(o, x, z, 8, r, r * 0.92, h, W, 8 + h);
    m.paint(WHITE);
    for (const q of [0.35, 0.7, 1])
      m.drum(o, x, z, 8 + h * q - 0.6, r * 1.04, r * 1.04, 0.6, P);
    onion(m, o, x, z, 8 + h, r * 1.22, r * 2.5, ...TINTS[i]!);
  }
}

function cathedrals(m: Mason, col: CollisionWorld) {
  const at = (x: number, z: number, yaw = 0.12) =>
    turn(x, z, yaw, col.ground(x, z));
  {
    const o = at(-117, -75);
    m.paint(WHITE);
    m.drum(o, 0, 0, -2, 8, 7.4, 30, SKIN.stone, 30);
    m.drum(o, 0, 0, 28, 6.4, 5.8, 22, SKIN.stone, 50);
    m.drum(o, 0, 0, 50, 5, 4.6, 12, SKIN.stone);
    m.paint(DARK);
    m.drum(o, 0, 0, 60, 4.7, 4.7, 2.4, P);
    onion(m, o, 0, 0, 62.4, 5.4, 12, GOLD);
    m.paint(WHITE);
    m.block(o, 0, -19, -2, 16, 24, 20, true, SKIN.stone);
    m.drum(o, 0, -19, 22, 4.6, 4.2, 7, SKIN.stone);
    onion(m, o, 0, -19, 29, 4.8, 9, GOLD);
  }
  for (const [x, z, w, d, h, r] of [
    [-173, -122, 27, 35, 24, 4.2],
    [-123, -26, 24, 34, 21, 3.8],
    [-182, 9, 24, 24, 18, 3.2],
  ] as const) {
    const o = at(x, z);
    m.paint(WHITE);
    m.block(o, 0, 0, -3, w, h + 3, d, true, SKIN.stone);
    m.paint(STONE);
    m.block(o, 0, 0, h, w + 0.8, 0.8, d + 0.8, false, P);
    for (const [a, b, k] of [
      [0, 0, 1.25],
      [-w * 0.3, -d * 0.3, 1],
      [w * 0.3, -d * 0.3, 1],
      [-w * 0.3, d * 0.3, 1],
      [w * 0.3, d * 0.3, 1],
    ] as const) {
      m.paint(WHITE);
      m.drum(o, a, b, h, r * k * 0.86, r * k * 0.86, 6 * k, SKIN.stone);
      onion(m, o, a, b, h + 6 * k, r * k, r * k * 2.1, GOLD);
    }
  }
  {
    // the white cathedral above the river
    const o = at(-857, 690, 0.62);
    m.paint(STONE);
    m.block(o, 0, 0, -4, 96, 7, 96, true, SKIN.stone);
    m.paint(WHITE);
    m.block(o, 0, 0, 3, 74, 34, 44, true, SKIN.stone);
    m.block(o, 0, 0, 3, 44, 34, 74, true, SKIN.stone);
    for (const s of [-1, 1]) {
      m.gable(o, s * 36, 37, 42, 9, 2);
      m.block(o, 0, s * 36, 37, 30, 6, 2, false, SKIN.stone);
    }
    m.drum(o, 0, 0, 37, 15.5, 15, 24, SKIN.stone, 60);
    m.paint(GOLD);
    m.drum(o, 0, 0, 60.5, 15.6, 15.6, 0.8, P);
    onion(m, o, 0, 0, 61.3, 16, 29, GOLD);
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        m.paint(WHITE);
        m.block(o, s * 24, e * 24, 3, 17, 42, 17, true, SKIN.stone);
        m.drum(o, s * 24, e * 24, 45, 5.4, 5.4, 7, SKIN.stone);
        onion(m, o, s * 24, e * 24, 52, 6, 12, GOLD);
      }
  }
}

/** Eight columns under a gable, turned to its square. */
function theatre(m: Mason, col: CollisionWorld) {
  const f = frame(places.bolshoi),
    s = f.uz * 130 - f.ux * -31 > 0 ? 1 : -1,
    yaw = Math.atan2(f.uz * s, f.ux * s),
    p = places.bolshoi as number[][],
    far = Math.max(
      ...p.map(q => (q[0]! - f.x) * f.ux * s + (q[1]! - f.z) * f.uz * s),
    ),
    o = turn(
      f.x,
      f.z,
      yaw,
      col.ground(f.x + f.ux * s * (far + 6), f.z + f.uz * s * (far + 6)),
    );
  m.paint(STONE);
  m.block(o, far + 4, 0, -2, 12, 2.8, 40, false, P);
  m.paint(WHITE);
  for (let i = 0; i < 8; i++)
    m.column(o, far + 8, (i - 3.5) * 4.7, 0.8, 0.95, 14.5);
  m.block(o, far + 4.6, 0, 16.2, 10.4, 2.6, 38, false, P);
  m.gable(o, far + 5, 18.8, 38, 6.5, 9);
  m.paint([120, 126, 120]);
  for (const b of [-2.4, -0.8, 0.8, 2.4])
    m.block(o, far + 7, b, 25.4, 3.4, 2.6, 0.7, false, P);
}

/** One of the seven towers that look like a wedding cake with a spire. */
function river(m: Mason, o: Plot) {
  m.paint(SAND);
  m.block(o, 0, 0, -3, 34, 82, 34, true, SKIN.front);
  m.block(o, 0, 0, 79, 25, 26, 25, true, SKIN.front);
  m.block(o, 0, 0, 105, 17, 17, 17, true, SKIN.front);
  m.drum(o, 0, 0, 122, 6.5, 5, 14, SKIN.stone);
  m.paint(STONE);
  m.drum(o, 0, 0, 136, 5, 0.6, 24, P);
  m.paint(GOLD);
  m.drum(o, 0, 0, 160, 0.5, 0.1, 14, P);
  for (const s of [-1, 1]) {
    m.paint(SAND);
    m.block(o, s * 28, 6, -3, 24, 55, 22, true, SKIN.front);
    m.block(o, 6, s * 28, -3, 22, 55, 24, true, SKIN.front);
    for (const [a, b] of [
      [s * 28, 6],
      [6, s * 28],
    ] as const) {
      m.block(o, a, b, 52, 14, 10, 14, false, SKIN.front);
      spike(m, o, a, b, 62, 3, 9, STONE);
    }
    for (const e of [-1, 1]) {
      m.paint(SAND);
      m.block(o, s * 10.5, e * 10.5, 79, 3, 8, 3, false, P);
      spike(m, o, s * 10.5, e * 10.5, 87, 1.2, 6, STONE);
    }
  }
}
/** Three glass vaults over the long store beside the square. */
function arcade(m: Mason, o: Plot) {
  const top = 18.5;
  for (const b of [-25, 0, 25])
    for (let i = 0; i < 8; i++) {
      const t0 = (i / 8) * Math.PI,
        t1 = ((i + 1) / 8) * Math.PI,
        b0 = b - Math.cos(t0) * 7,
        b1 = b - Math.cos(t1) * 7,
        h0 = Math.sin(t0) * 5,
        h1 = Math.sin(t1) * 5;
      m.paint(GLASS);
      m.block(
        o,
        0,
        (b0 + b1) / 2,
        top + Math.min(h0, h1),
        200,
        Math.abs(h1 - h0) + 0.4,
        Math.abs(b1 - b0) + 0.1,
        false,
        SKIN.glass,
      );
    }
  for (const s of [-1, 1]) {
    m.paint(SAND);
    m.drum(o, s * 14, 0, 0, 0.1, 0.1, 0.1, P);
  }
}
/** Red towers with silver tents at both ends of the museum. */
function museum(m: Mason, o: Plot) {
  for (const a of [-32, 32])
    for (const b of [-16, 16]) {
      m.paint(BRICK, 600);
      m.block(o, a, b, -3, 10, 35, 10, true, W);
      m.paint(WHITE);
      m.block(o, a, b, 32, 10.6, 0.6, 10.6, false, P);
      spike(m, o, a, b, 32.6, 5, 17, [150, 156, 160]);
    }
}

/** The banks on which the streets cross the ice: granite, with the shape of the arches that the frost has closed. */
function bridges(m: Mason, col: CollisionWorld) {
  for (const [ax, az, bx, bz] of DECKS) {
    const l = Math.hypot(bx - ax, bz - az),
      x = (ax + bx) / 2,
      z = (az + bz) / 2,
      nx = -(bz - az) / l,
      nz = (bx - ax) / l,
      one = col.ground(x + nx * 3, z + nz * 3),
      two = col.ground(x - nx * 3, z - nz * 3),
      y = Math.max(one, two),
      out = one > two ? -1 : 1,
      o = turn(x, z, Math.atan2(bz - az, bx - ax), 0);
    if (y < ICE + 1) continue;
    m.paint(STONE);
    m.block(o, 0, 0, ICE - 1.5, l + 0.3, y - ICE + 2.4, 0.9, true, P);
    m.paint(DARK);
    if (y > 2)
      m.block(
        o,
        0,
        out * 0.47,
        ICE - 1,
        l * 0.72,
        y - ICE - 0.1,
        0.06,
        false,
        P,
      );
    m.paint(WHITE);
    m.block(o, 0, 0, y + 0.9, l + 0.3, 0.18, 1.2, false, P);
  }
}
