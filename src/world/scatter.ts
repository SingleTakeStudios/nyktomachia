import * as THREE from 'three';
import type {Assets} from '../core/assets.ts';
import {Rng, fbm, hash2, noise2} from '../core/math.ts';
import type {PropSpot} from './city.ts';
import type {Circle, CollisionWorld} from './collision.ts';
import {RUNWAY, SITES, TOWNS, runwayDistance, townDistance} from './layout.ts';
import {CELL as GCELL, GRID, gridIndex, type WorldData} from './worldgen.ts';
import {CITY, HALF_WORLD} from '../config.ts';
import {grassVert, grassFrag} from '../shaders/index.ts';

const TILE = 80,
  NEAR_MAX = 700;
interface Kind {
  range: number;
  max: number;
  shadow: boolean;
  trunk: number;
  /** Has a flat version for the distance. */ lod?: boolean;
}
const KINDS: Record<string, Kind> = {
  palm: {range: 1000, max: 5000, shadow: true, trunk: 0.25, lod: true},
  pine: {range: 1100, max: 9000, shadow: true, trunk: 0.3, lod: true},
  broadleaf: {range: 1000, max: 7000, shadow: true, trunk: 0.35, lod: true},
  olive: {range: 1000, max: 7000, shadow: true, trunk: 0.38, lod: true},
  bush: {range: 260, max: 1800, shadow: false, trunk: 0, lod: true},
  bush2: {range: 260, max: 1800, shadow: false, trunk: 0, lod: true},
  rock: {range: 320, max: 900, shadow: true, trunk: 0.9},
  rock2: {range: 320, max: 900, shadow: true, trunk: 0.9},
  rock3: {range: 320, max: 900, shadow: true, trunk: 0.8},
  streetlight: {range: 420, max: 900, shadow: false, trunk: 0},
  bin: {range: 130, max: 160, shadow: true, trunk: 0},
  hydrant: {range: 110, max: 120, shadow: true, trunk: 0},
  trashbag: {range: 110, max: 200, shadow: true, trunk: 0},
  trashbag2: {range: 110, max: 200, shadow: true, trunk: 0},
  crate: {range: 110, max: 160, shadow: true, trunk: 0},
  barrel: {range: 130, max: 80, shadow: true, trunk: 0},
  block: {range: 160, max: 40, shadow: true, trunk: 0},
  plastic_barrier: {range: 160, max: 40, shadow: true, trunk: 0},
  cone: {range: 110, max: 120, shadow: true, trunk: 0},
  goal: {range: 350, max: 12, shadow: true, trunk: 0},
  bench: {range: 140, max: 90, shadow: true, trunk: 0},
  shelter: {range: 300, max: 40, shadow: true, trunk: 0},
  stall: {range: 180, max: 50, shadow: true, trunk: 0},
  kiosk: {range: 350, max: 30, shadow: true, trunk: 0},
  parasol: {range: 500, max: 60, shadow: true, trunk: 0},
  parasol2: {range: 500, max: 60, shadow: true, trunk: 0},
  cablecar: {range: 900, max: 4, shadow: true, trunk: 0},
  house_a: {range: 1500, max: 160, shadow: true, trunk: 0},
  house_b: {range: 1500, max: 160, shadow: true, trunk: 0},
  house_c: {range: 1500, max: 160, shadow: true, trunk: 0},
  house_d: {range: 1500, max: 160, shadow: true, trunk: 0},
  house_e: {range: 1500, max: 160, shadow: true, trunk: 0},
  house_f: {range: 1500, max: 160, shadow: true, trunk: 0},
  barn: {range: 2500, max: 12, shadow: true, trunk: 0},
  windmill: {range: 2500, max: 24, shadow: true, trunk: 0},
  church: {range: 2200, max: 60, shadow: true, trunk: 0},
  church_brick: {range: 2200, max: 4, shadow: true, trunk: 0},
  cypress: {range: 1000, max: 3600, shadow: true, trunk: 0.3, lod: true},
};
/** Kinds with more than one shape. */
const SHAPES: Record<string, readonly string[]> = {
  bush: ['bush', 'bush2'],
  rock: ['rock', 'rock2', 'rock3'],
};
const DEAD_LAMP = new THREE.MeshStandardMaterial({
  color: 0x2a2c30,
  roughness: 0.6,
});
interface Item {
  x: number;
  y: number;
  z: number;
  yaw: number;
  s: number;
}
interface Tile {
  items: Map<string, Item[]>;
  col: Circle[];
}

/** Streams instanced vegetation and props around the camera. Placement is a pure function of tile coordinates. */
export class Scatter {
  readonly group = new THREE.Group();
  private tiles = new Map<string, Tile>();
  private meshes = new Map<string, THREE.InstancedMesh[]>();
  private placed = new Map<string, PropSpot[]>();
  private last = new THREE.Vector3(1e9, 0, 0);
  private world: WorldData;
  private col: CollisionWorld;
  private density: number;
  private readonly near: number;

  constructor(
    assets: Assets,
    world: WorldData,
    col: CollisionWorld,
    props: PropSpot[],
    density: number,
  ) {
    this.world = world;
    this.col = col;
    this.density = density;
    for (const p of props) {
      const k = `${Math.floor(p.x / TILE)},${Math.floor(p.z / TILE)}`;
      const l = this.placed.get(k);
      if (l) l.push(p);
      else this.placed.set(k, [p]);
    }
    this.near = 60 + 65 * density;
    for (const [kind, k] of Object.entries(KINDS))
      if (assets.has(kind))
        for (const name of k.lod ? [kind, `${kind}_far`] : [kind]) {
          this.meshes.set(
            name,
            assets.parts(name).map(part => {
              const m = new THREE.InstancedMesh(
                part.geometry,
                part.material,
                k.lod && name === kind ? NEAR_MAX : k.max,
              );
              m.count = 0;
              m.frustumCulled = false;
              m.castShadow = k.shadow && !name.endsWith('_far');
              m.receiveShadow = true;
              this.group.add(m);
              return m;
            }),
          );
        }
  }

  /** Street lamps lose their light in a blackout. */
  lamps(on: boolean) {
    for (const m of this.meshes.get('streetlight')!) {
      const was = (m.userData.lit ??= m.material) as THREE.Material;
      if (was instanceof THREE.MeshBasicMaterial)
        m.material = on ? was : DEAD_LAMP;
    }
  }

  private tile(i: number, j: number): Tile {
    const key = `${i},${j}`;
    let t = this.tiles.get(key);
    if (t) return t;
    t = {items: new Map(), col: []};
    const add = (
      what: string,
      x: number,
      z: number,
      yaw: number,
      s: number,
      solid: boolean,
    ) => {
      const shapes = SHAPES[what],
        kind = shapes
          ? shapes[Math.floor(Math.abs(yaw) * 100) % shapes.length]!
          : what,
        y = this.col.ground(x, z),
        l = t!.items.get(kind) ?? [];
      l.push({x, y, z, yaw, s});
      t!.items.set(kind, l);
      const tr = KINDS[kind]!.trunk;
      if (solid && tr) t!.col.push(this.col.addCircle(x, z, tr * s, y + 6 * s));
    };
    for (const p of this.placed.get(key) ?? [])
      add(p.kind, p.x, p.z, p.yaw, p.scale, CITY);
    const rng = new Rng(hash2(i, j, 5)),
      n = CITY ? 0 : Math.round(26 * this.density); // the map of a real city already knows its trees
    for (let k = 0; k < n; k++) {
      const x = (i + rng.next()) * TILE,
        z = (j + rng.next()) * TILE,
        roll = rng.next(),
        s = rng.range(0.75, 1.35),
        yaw = rng.range(0, 6.28);
      const h = this.col.ground(x, z);
      if (h < 2.2 || h > 420) continue;
      const q = gridIndex(z) * GRID + gridIndex(x);
      if (this.world.road[q * 4 + 2]! < (this.world.road[q * 4 + 3]! % 100) + 7)
        continue;
      if (Math.hypot(x + 3164, z - 1657) < 26) continue; // keep the menu's beach clear
      if (
        runwayDistance(x, z) < 12 ||
        TOWNS.some(t => townDistance(t, x, z) < 14) ||
        SITES.some(
          v => Math.hypot(v.x - x, v.z - z) < Math.max(v.flat * 0.95, 30),
        )
      )
        continue;
      const slope =
          Math.hypot(
            this.col.ground(x + 3, z) - h,
            this.col.ground(x, z + 3) - h,
          ) / 3,
        forest =
          fbm(x / 520, z / 520, 3, 88) + noise2(x / 90, z / 90, 3) * 0.12;
      const field = x > 1500 && x < 3600 && z > -800 && z < 2100;
      if (slope > 0.75) {
        if (roll < 0.25) add('rock', x, z, yaw, s * 1.8, true);
        continue;
      }
      if (h < 9) {
        if (roll < 0.28) add('palm', x, z, yaw, s, true);
        else if (roll < 0.36) add('bush', x, z, yaw, s, true);
        continue;
      }
      const grove = field && Math.floor(x / 160 + 40) % 2 === 0; // olive groves between open fields
      const dense = field ? (grove ? 0.55 : 0.04) : forest > 0.02 ? 0.85 : 0.13;
      if (roll < dense)
        add(
          h > 105 || z < -1700
            ? 'pine'
            : (pick =>
                pick < 0.14
                  ? 'cypress'
                  : grove || pick < 0.55
                    ? 'olive'
                    : 'broadleaf')(rng.next()),
          x,
          z,
          yaw,
          s,
          true,
        );
      else if (roll < dense + 0.13 && !field)
        add(rng.chance(0.8) ? 'bush' : 'rock', x, z, yaw, s * 0.9, true);
    }
    this.tiles.set(key, t);
    return t;
  }

  update(cam: THREE.Vector3, force = false) {
    if (!force && Math.hypot(cam.x - this.last.x, cam.z - this.last.z) < 40)
      return;
    this.last.copy(cam);
    const counts: Record<string, number> = {},
      m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      p = new THREE.Vector3(),
      sc = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0);
    const R = 1500,
      ci = Math.floor(cam.x / TILE),
      cj = Math.floor(cam.z / TILE),
      n = Math.ceil(R / TILE);
    for (let j = cj - n; j <= cj + n; j++)
      for (let i = ci - n; i <= ci + n; i++) {
        const d =
          Math.hypot((i + 0.5) * TILE - cam.x, (j + 0.5) * TILE - cam.z) -
          TILE * 0.7;
        if (d > 1100 && !this.placed.has(`${i},${j}`)) continue;
        const t = this.tile(i, j);
        for (const [kind, items] of t.items) {
          const k = KINDS[kind]!;
          if (d > k.range) continue;
          for (const it of items) {
            const di = Math.hypot(it.x - cam.x, it.z - cam.z);
            if (di > k.range) continue;
            let name = kind;
            if (
              k.lod &&
              (Math.hypot(di, cam.y - it.y) >
                this.near * (kind.startsWith('bush') ? 0.6 : 1) ||
                (counts[kind] ?? 0) >= NEAR_MAX)
            )
              name = `${kind}_far`;
            const c = counts[name] ?? 0;
            if (c >= k.max) continue;
            const s = it.s * Math.min(1, (k.range - di) / 60); // grow in at the edge instead of popping
            m.compose(
              p.set(it.x, it.y - 0.1, it.z),
              q.setFromAxisAngle(up, it.yaw),
              sc.setScalar(s),
            );
            for (const mesh of this.meshes.get(name)!) mesh.setMatrixAt(c, m);
            counts[name] = c + 1;
          }
        }
      }
    for (const [kind, list] of this.meshes)
      for (const mesh of list) {
        mesh.count = counts[kind] ?? 0;
        mesh.visible = mesh.count > 0;
        if (!mesh.count) continue;
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
        mesh.instanceMatrix.needsUpdate = true;
      } // sends only the part in use
    let spare = 60; // forgets a few old tiles at a time: dropping them all at once froze the game
    if (this.tiles.size > 2600)
      for (const [k, t] of this.tiles) {
        if (spare <= 0) break;
        const [i, j] = k.split(',').map(Number) as [number, number];
        if (Math.hypot(i - ci, j - cj) * TILE > R + 400) {
          for (const c of t.col) this.col.removeCircle(c);
          this.tiles.delete(k);
          spare--;
        }
      }
  }
}

/** Grass that lives entirely on the GPU: a fixed patch of tufts wraps around the camera and reads height and roads from textures. */
export function createGrass(
  heightTex: THREE.Texture,
  roadTex: THREE.Texture,
  count: number,
  ground: THREE.Texture | null = null,
) {
  const g = new THREE.InstancedBufferGeometry(),
    v: number[] = [];
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1,
      c = Math.cos(a) * 0.07,
      s = Math.sin(a) * 0.07,
      ox = Math.cos(a * 3) * 0.16,
      oz = Math.sin(a * 3) * 0.16;
    v.push(
      ox - c,
      0,
      oz - s,
      ox + c,
      0,
      oz + s,
      ox + s * 1.5,
      0.5 + k * 0.1,
      oz + c * 1.5,
    );
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const off = new Float32Array(count * 3),
    rng = new Rng(3),
    SIZE = 110;
  for (let i = 0; i < count; i++) {
    off[i * 3] = rng.next() * SIZE;
    off[i * 3 + 1] = rng.next() * SIZE;
    off[i * 3 + 2] = rng.next();
  }
  g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 3));
  g.instanceCount = count;
  const u = {
    uH: {value: heightTex},
    uR: {value: roadTex},
    cam: {value: new THREE.Vector3()},
    time: {value: 0},
    light: {value: new THREE.Color()},
    fogC: {value: new THREE.Color()},
    uGround: {value: ground},
  };
  const towns = TOWNS.map(
    t =>
      new THREE.Vector4(
        t.x,
        t.z,
        (t.cols * t.block) / 2,
        (t.rows * t.block) / 2,
      ),
  );
  towns.push(
    new THREE.Vector4(RUNWAY.x, RUNWAY.z, RUNWAY.half - 4, RUNWAY.width - 6),
  );
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      defines: {
        GRID,
        HALF_WORLD: HALF_WORLD.toFixed(1),
        CELL: GCELL.toFixed(1),
        PATCH_SIZE: SIZE.toFixed(1),
        TOWN_COUNT: TOWNS.length,
        ...(CITY ? {REAL_CITY: ''} : {}),
      },
      uniforms: {...u, towns: {value: towns}},
      side: THREE.DoubleSide,
      vertexShader: grassVert,
      fragmentShader: grassFrag,
    }),
  );
  mesh.frustumCulled = false;
  return {
    mesh,
    update(dt: number, cam: THREE.Vector3, light: THREE.Color) {
      u.cam.value.copy(cam);
      u.time.value += dt;
      u.light.value.copy(light);
    },
  };
}
