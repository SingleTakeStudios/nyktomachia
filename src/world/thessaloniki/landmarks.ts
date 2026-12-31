import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {QUAY, frame} from '../realcity/ground.ts';
import {Mason, put, turn, type Plot} from '../realcity/mason.ts';
import places from './places.json' with {type: 'json'};

const LIME = [214, 206, 188],
  BYZANTINE = [196, 172, 140],
  BRICK = [176, 116, 84],
  CONCRETE = [176, 176, 172],
  WHITE = [226, 226, 222],
  DARK = [22, 22, 24],
  BANDS = 600;

/** The monuments of Thessaloniki, its walls and its quay. */
export function raiseThessaloniki(
  col: CollisionWorld,
  material: THREE.Material,
  _props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    on = (p: number[][], back = 0): Plot => {
      const f = frame(p);
      return turn(
        f.x,
        f.z,
        Math.atan2(f.uz, f.ux),
        col.height(f.x, f.z) + back,
      );
    },
    W = SKIN.rampart;
  const teeth = (
    o: Plot,
    r: number,
    y: number,
    n: number,
    w: number,
    h: number,
  ) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      m.block(
        turn(o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, a, o.y),
        0,
        0,
        y,
        0.7,
        h,
        w,
        false,
        W,
      );
    }
  };
  const slits = (
    o: Plot,
    r: number,
    ys: number[],
    n: number,
    w: number,
    h: number,
  ) => {
    m.paint(DARK);
    ys.forEach((y, k) => {
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) * 0.5) / n) * Math.PI * 2;
        m.block(
          turn(o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, a, o.y),
          0,
          0,
          y,
          0.3,
          h,
          w,
          false,
          SKIN.plain,
        );
      }
    });
  };
  {
    // the White Tower: six floors, battlements, and a turret on the roof
    const o = on(places.tower);
    m.paint(LIME);
    m.drum(o, 0, 0, -2, 11.6, 11.2, 3.2, W);
    m.drum(o, 0, 0, 1.2, 11.2, 10.9, 24.4, W, 28);
    m.drum(o, 0, 0, 25.6, 10.9, 11.5, 0.9, W);
    m.drum(o, 0, 0, 26.5, 11.5, 11.5, 1.1, W);
    m.disc(o, 0, 0, 27.2, 11.4, SKIN.terrace);
    teeth(o, 11.15, 27.6, 24, 1.7, 1.3);
    m.drum(o, 0, 0, 27.2, 6.1, 6, 5, W);
    m.drum(o, 0, 0, 32.2, 6, 6.35, 0.5, W);
    m.disc(o, 0, 0, 32.7, 6.35, SKIN.terrace);
    teeth(o, 6, 32.7, 14, 1.4, 1.2);
    slits(o, 11.02, [5.2, 9.2, 13.2, 17.2, 21.2], 9, 0.62, 1.5);
    slits(o, 6, [29.4], 6, 0.6, 1.4);
    const door = turn(o.x, o.z, -0.5, o.y);
    m.paint(DARK);
    m.block(door, 11.05, 0, 0, 0.5, 3.2, 2, false, SKIN.plain);
    m.paint(WHITE);
    m.block(o, 0, 0, 32.7, 0.12, 8, 0.12, false, SKIN.plain);
    m.paint([28, 78, 158]);
    m.block(o, 1.55, 0, 38.6, 3, 2, 0.05, false, SKIN.plain);
    m.paint(WHITE);
    for (const y of [38.95, 39.75])
      m.block(o, 1.55, 0, y, 3.01, 0.35, 0.07, false, SKIN.plain);
  }
  {
    // the Rotunda of Galerius: brick rings one above the other under a low cone of tiles, and the last minaret of the city
    const p = places.rotunda,
      xs = p.map(q => q[0]!),
      zs = p.map(q => q[1]!),
      mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2,
      o = turn(mid(xs), mid(zs), 0.6, col.height(mid(xs), mid(zs)));
    m.paint(BRICK, BANDS);
    m.drum(o, 0, 0, -2, 18.4, 18.4, 17, W, 25);
    m.cone(o, 0, 0, 15, 18.7, 15.4, 2, SKIN.tiles);
    m.drum(o, 0, 0, 16.6, 15.6, 15.6, 6.4, W);
    m.cone(o, 0, 0, 23, 16, 0, 5.2, SKIN.tiles);
    m.drum(o, 19, 0, -2, 7.5, 7.5, 12.5, W, 11.5);
    m.cone(o, 19, 0, 10.5, 7.8, 0, 2.6, SKIN.tiles);
    slits(o, 18.35, [8.2], 8, 3.2, 4.6);
    slits(o, 15.55, [18.4], 8, 2, 3);
    const t: Plot = {...o, y: o.y};
    m.paint(LIME);
    m.block(t, -25, -9, -1, 4.6, 7, 4.6, true, W);
    m.drum(t, -25, -9, 6, 1.75, 1.6, 17.5, W);
    m.drum(t, -25, -9, 23.5, 1.6, 2.5, 1.1, W);
    m.drum(t, -25, -9, 24.6, 2.5, 2.5, 1, W);
    m.disc(t, -25, -9, 24.7, 2.4, SKIN.plain);
    m.drum(t, -25, -9, 24.6, 1.25, 1.2, 7, W);
    m.paint([92, 100, 108]);
    m.cone(t, -25, -9, 31.6, 1.5, 0, 5, SKIN.plain);
  }
  {
    // the Arch of Galerius: what is left are three piers and two arches
    const o = on(places.arch);
    m.paint([204, 190, 166]);
    const piers = [-10.2, 4.6, 11.4],
      wide = [4.4, 4.4, 3];
    piers.forEach((a, i) => {
      m.block(o, a, 0, -1.5, wide[i]!, 9.4, 5.6, true, W);
      m.block(o, a, 0, 7.9, wide[i]! + 0.5, 0.5, 6.1);
      for (const y of [0.4, 2.6, 4.6, 6.6])
        m.block(o, a, 0, y, wide[i]! + 0.22, 0.22, 5.85);
    });
    m.paint(BRICK, BANDS);
    m.arch(o, -2.8, 10.4, 8.4, 14, 5, 18, W);
    m.arch(o, 8.4, 3.4, 8.4, 11.6, 4.6, 10, W);
    m.block(o, -10.2, 0, 8.4, 4.4, 5.6, 5, false, W);
    m.block(o, 4.6, 0, 8.4, 4.4, 5.6, 5, false, W);
    m.block(o, 11.4, 0, 8.4, 3, 3.2, 4.6, false, W);
  }
  {
    // the tower of the telephone company, with its turning café
    const o = on(places.ote);
    m.paint(CONCRETE);
    m.drum(o, 0, 0, -2, 7.6, 7.6, 6, SKIN.plain, 4);
    m.disc(o, 0, 0, 4, 7.6, SKIN.terrace);
    m.drum(o, 0, 0, 4, 3.6, 3.4, 52, SKIN.plain, 56);
    for (const y of [16, 21, 26]) {
      m.paint(WHITE);
      m.disc(o, 0, 0, y, 8.6, SKIN.plain, true);
      m.drum(o, 0, 0, y, 8.6, 8.6, 1.3, SKIN.plain);
      m.disc(o, 0, 0, y + 1.3, 8.6, SKIN.plain);
      m.paint(CONCRETE);
      m.drum(o, 0, 0, y + 1.3, 6.8, 6.8, 3.7, SKIN.glass);
    }
    m.paint(WHITE);
    m.cone(o, 0, 0, 31, 8.8, 3.6, 1.2, SKIN.plain);
    m.cone(o, 0, 0, 43, 3.6, 9.6, 2.2, SKIN.plain);
    m.paint(CONCRETE);
    m.drum(o, 0, 0, 45.2, 9.6, 9.6, 3.6, SKIN.glass);
    m.paint(WHITE);
    m.drum(o, 0, 0, 48.8, 10, 10, 1, SKIN.plain);
    m.cone(o, 0, 0, 49.8, 10, 3.4, 1.4, SKIN.plain);
    for (let i = 0; i < 5; i++) {
      m.paint(i % 2 ? WHITE : [186, 42, 34]);
      m.drum(o, 0, 0, 56 + i * 4, 1.2 - i * 0.2, 1 - i * 0.2, 4, SKIN.plain);
    }
  }
  {
    // Hagia Sophia: a cross under one broad dome
    const o = on(places.sofia);
    o.c = Math.cos(0.6);
    o.s = Math.sin(0.6);
    m.paint(BYZANTINE, BANDS);
    m.block(o, 0, 0, -1.5, 36, 9.5, 34, true, SKIN.stone);
    m.eaves(o, 0, 0, 8, 37, 35, 18, 18, 2.6);
    for (const [w, d] of [
      [33, 13],
      [13, 31],
    ] as const)
      m.block(o, 0, 0, 8, w, 5.4, d, false, W);
    m.roof(o, 0, 13.4, 33.6, 13.8, 2.2);
    m.roof(turn(o.x, o.z, 0.6 + Math.PI / 2, o.y), 0, 13.4, 31.6, 13.8, 2.2);
    m.block(o, 0, 0, 13, 14.4, 5.6, 14.4, false, SKIN.stone);
    m.drum(o, 0, 0, 18.6, 6.5, 6.5, 1.4, W);
    m.dome(o, 0, 0, 20, 6.8, 4.6);
    for (const b of [-9, 0, 9]) {
      const r = b ? 2.6 : 5;
      m.drum(o, 18, b, -1.5, r, r, b ? 8 : 10, W, b ? 6.5 : 8.5);
      m.cone(o, 18, b, b ? 6.5 : 8.5, r + 0.2, 0, 1.6, SKIN.tiles);
    }
  }
  {
    // Hagios Demetrios: a long nave with a gallery, lower aisles and two towers at the west door
    const o = on(places.demetrios);
    m.paint(BYZANTINE, BANDS);
    m.block(o, 0, 0, -2, 54, 9.5, 33, true, SKIN.stone);
    m.eaves(o, 0, 0, 7.5, 55, 34, 52, 21, 2.4);
    m.block(o, 0, 0, 7.5, 52, 6, 21, false, SKIN.stone);
    m.eaves(o, 0, 0, 13.5, 53, 22, 50, 12, 1.6);
    m.block(o, 0, 0, 13.5, 50, 4.2, 12, false, SKIN.stone);
    m.roof(o, 0, 17.7, 51, 13, 3.2);
    m.gable(o, -25, 17.7, 12, 3, 0.4);
    m.gable(o, 25, 17.7, 12, 3, 0.4);
    m.block(o, 17, 0, 7.5, 11, 10, 34, false, SKIN.stone);
    m.roof(
      turn(...put(o, 17, 0), Math.atan2(o.s, o.c) + Math.PI / 2, o.y),
      0,
      17.5,
      35,
      12,
      3,
    );
    m.drum(o, 27, 0, -2, 5.6, 5.6, 14, W, 12);
    m.cone(o, 27, 0, 12, 5.9, 0, 2.6, SKIN.tiles);
    for (const s of [-1, 1]) {
      m.block(o, -26, s * 8.6, -2, 5.4, 23, 5.4, true, SKIN.stone);
      m.cone(o, -26, s * 8.6, 21, 4, 0, 2.4, SKIN.tiles);
    }
  }
  {
    // Panagia Chalkeon, the red church of the coppersmiths
    const o = on(places.chalkeon);
    m.paint(BRICK, BANDS);
    m.block(o, 0, 0, -1.5, 18, 8, 11.6, true, SKIN.stone);
    m.eaves(o, 0, 0, 6.5, 18.8, 12.4, 10, 6, 1.4);
    m.roof(o, 0, 6.5, 15, 5, 3.2);
    m.drum(o, 1.6, 0, 7, 2.6, 2.6, 5, W);
    m.dome(o, 1.6, 0, 12, 2.9, 2);
    for (const s of [-1, 1]) {
      m.drum(o, -6.4, s * 3.6, 6.5, 1.5, 1.5, 3.6, W);
      m.dome(o, -6.4, s * 3.6, 10.1, 1.7, 1.2);
    }
  }
  {
    // the Trigonion Tower, the corner of the walls above the city
    const o = on(places.trigonion),
      low =
        Math.min(...places.trigonion.map(q => col.height(q[0]!, q[1]!))) - o.y;
    m.paint(BYZANTINE);
    m.drum(o, 0, 0, low - 1, 11.9, 11.4, 6, W);
    m.drum(o, 0, 0, low + 5, 11.4, 11.2, 13, W, low + 19);
    m.drum(o, 0, 0, low + 18, 11.6, 11.6, 1, W);
    m.disc(o, 0, 0, low + 18.4, 11.4, SKIN.terrace);
    teeth(o, 11.2, low + 19, 22, 1.8, 1.2);
  }
  // the Byzantine walls, cut where a street goes through
  for (const [k, line] of (places.ramparts as number[][][]).entries())
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1] as [number, number],
        [bx, bz] = line[i] as [number, number],
        l = Math.hypot(bx - ax, bz - az),
        n = Math.max(1, Math.round(l / 9)),
        yaw = Math.atan2(bz - az, bx - ax);
      if (l < 1.5) continue;
      for (let j = 0; j < n; j++) {
        const x = ax + ((bx - ax) * (j + 0.5)) / n,
          z = az + ((bz - az) * (j + 0.5)) / n,
          w = l / n,
          dx = Math.cos(yaw) * w * 0.5,
          dz = Math.sin(yaw) * w * 0.5,
          lo = Math.min(col.height(x - dx, z - dz), col.height(x + dx, z + dz)),
          o = turn(x, z, yaw, lo),
          h = 7.4 + ((k * 7) % 5) * 0.35,
          worn = (k * 13 + i * 5 + j * 3) % 7 === 0;
        m.paint(BYZANTINE, BANDS);
        m.block(
          o,
          0,
          0,
          -1.5,
          w + 0.3,
          h + 1.5 - (worn ? 1.6 : 0),
          2.2,
          true,
          W,
        );
        if (!worn)
          for (let q = 1; q < w; q += 2.3)
            m.block(o, q - w / 2, -0.75, h, 1.3, 1.1, 0.7, false, W);
      }
    }
  // the quay: a rim of stone over the water
  for (const line of places.coast as number[][][])
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1] as [number, number],
        [bx, bz] = line[i] as [number, number],
        l = Math.hypot(bx - ax, bz - az);
      if (l < 0.5) continue;
      const o = turn(
        (ax + bx) / 2,
        (az + bz) / 2,
        Math.atan2(bz - az, bx - ax),
        QUAY,
      );
      m.paint([188, 184, 174]);
      m.block(o, 0, 0.35, -3.6, l + 1.2, 3.66, 2.6, false, SKIN.quay);
    }
  const out = m.finish(material);
  out.add(umbrellas(col), alexander(col));
  return out;
}

/** George Zongolopoulos's Umbrellas: steel poles that lean out over the sea, some of them open. */
function umbrellas(col: CollisionWorld): THREE.Group {
  const [x, z] = places.points.umbrellas as [number, number],
    y = col.height(x, z),
    g = new THREE.Group(),
    steel = new THREE.MeshStandardMaterial({
      color: 0xb9c0c6,
      roughness: 0.32,
      metalness: 0.75,
      side: THREE.DoubleSide,
    }),
    poles: THREE.Matrix4[] = [],
    tops: THREE.Matrix4[] = [],
    up = new THREE.Vector3(0, 1, 0),
    dir = new THREE.Vector3(),
    q = new THREE.Quaternion();
  for (let i = 0; i < 34; i++) {
    const u = (i % 6) - 2.5,
      v = Math.floor(i / 6) - 2.5,
      w = Math.sin(i * 12.9) * 0.5;
    dir
      .set(u * 0.035 + w * 0.12, 1, v * 0.035 + Math.cos(i * 7.7) * 0.06)
      .normalize();
    q.setFromUnitVectors(up, dir);
    const l = 7.5 + Math.abs(Math.sin(i * 4.1)) * 5.5,
      at = new THREE.Vector3(x + u * 0.8, y + 0.3, z + v * 0.8);
    poles.push(new THREE.Matrix4().compose(at, q, new THREE.Vector3(1, l, 1)));
    if (i % 5 !== 4)
      tops.push(
        new THREE.Matrix4().compose(
          at.clone().addScaledVector(dir, l - 0.42),
          q,
          new THREE.Vector3(1, 1, 1),
        ),
      );
  }
  const all = (geo: THREE.BufferGeometry, list: THREE.Matrix4[]) => {
    const m = new THREE.InstancedMesh(geo, steel, list.length);
    list.forEach((a, i) => m.setMatrixAt(i, a));
    m.castShadow = true;
    m.computeBoundingSphere();
    g.add(m);
  };
  all(
    new THREE.CylinderGeometry(0.035, 0.05, 1, 6).translate(0, 0.5, 0),
    poles,
  );
  all(
    new THREE.ConeGeometry(0.85, 0.42, 8, 1, true).translate(0, 0.21, 0),
    tops,
  );
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.6, 5.2).translate(x, y, z),
    steel,
  );
  base.receiveShadow = true;
  g.add(base);
  col.addBox(x, z, 5.2, 5.2, 0, y - 1, y + 9);
  return g;
}

/** Alexander on Bucephalus, on the promenade. */
function alexander(col: CollisionWorld): THREE.Group {
  const [x, z] = places.points.alexander as [number, number],
    y = col.height(x, z),
    g = new THREE.Group(),
    bronze = new THREE.MeshStandardMaterial({
      color: 0x4d5a46,
      roughness: 0.45,
      metalness: 0.6,
    }),
    stone = new THREE.MeshStandardMaterial({color: 0xc9c2b2, roughness: 0.8}),
    horse = new THREE.Group();
  const add = (
      geo: THREE.BufferGeometry,
      at: [number, number, number],
      r: [number, number, number] = [0, 0, 0],
      s: [number, number, number] = [1, 1, 1],
      mat = bronze,
      into: THREE.Object3D = horse,
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...at);
      m.rotation.set(...r);
      m.scale.set(...s);
      m.castShadow = m.receiveShadow = true;
      into.add(m);
    },
    ball = new THREE.SphereGeometry(1, 16, 12),
    limb = (
      a: [number, number, number],
      b: [number, number, number],
      r0: number,
      r1: number,
    ) => {
      const u = new THREE.Vector3(...a),
        v = new THREE.Vector3(...b),
        d = v.clone().sub(u),
        m = new THREE.Mesh(
          new THREE.CapsuleGeometry(1, 1, 4, 10).scale(
            r0,
            1 / 3,
            r0 * 0.9 + r1 * 0.1,
          ),
          bronze,
        );
      m.position.copy(u).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        d.clone().normalize(),
      );
      m.scale.y = d.length() + r1;
      m.castShadow = true;
      horse.add(m);
    };
  add(
    new THREE.BoxGeometry(3.6, 5, 7),
    [x, y + 2.5, z],
    [0, 0.7, 0],
    [1, 1, 1],
    stone,
    g,
  );
  add(
    new THREE.BoxGeometry(9, 0.6, 13),
    [x, y + 0.2, z],
    [0, 0.7, 0],
    [1, 1, 1],
    stone,
    g,
  );
  col.addBox(x, z, 3.6, 7, 0.7, y - 1, y + 5);
  // the horse rears towards +z
  add(ball, [0, 2.1, 0], [-0.42, 0, 0], [0.62, 0.72, 1.5]);
  limb([0, 2.6, 1.05], [0, 3.9, 1.75], 0.42, 0.3);
  limb([0, 3.95, 1.7], [0, 3.55, 2.45], 0.25, 0.16);
  for (const s of [-1, 1]) {
    limb([s * 0.35, 1.6, -0.95], [s * 0.38, 0.95, -0.5], 0.28, 0.2);
    limb([s * 0.38, 0.95, -0.5], [s * 0.38, 0, -0.95], 0.15, 0.1);
    limb([s * 0.33, 2.2, 1.1], [s * 0.36, 2.15, 2.05], 0.2, 0.14);
    limb([s * 0.36, 2.15, 2.05], [s * 0.36, 1.35, 2], 0.12, 0.09);
    limb([s * 0.6, 2.85, 0.05], [s * 0.72, 1.75, 0.35], 0.17, 0.13);
  }
  limb([0, 2, -1.35], [0, 0.6, -1.75], 0.16, 0.08);
  limb([0, 2.85, 0], [0, 3.95, 0.05], 0.34, 0.3);
  add(ball, [0, 4.5, 0.08], [0, 0, 0], [0.2, 0.26, 0.22]);
  limb([0.35, 3.85, 0.05], [0.75, 3.2, 0.45], 0.11, 0.09);
  limb([-0.35, 3.85, 0.05], [-0.6, 3.3, 0.6], 0.11, 0.09);
  limb([0, 3.8, -0.25], [0, 2.7, -1.05], 0.4, 0.2);
  add(new THREE.BoxGeometry(1.4, 0.12, 3.4), [0, 0, 0]);
  horse.position.set(x, y + 5.05, z);
  horse.rotation.y = 0.7;
  horse.scale.setScalar(1.35);
  g.add(horse);
  return g;
}
