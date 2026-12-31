import * as THREE from 'three';
import {
  CITY,
  HALF_WORLD,
  WORLD_SIZE,
  CAPITAL,
  FACTORY,
  THEIRS,
} from '../config.ts';
import {cityMap} from './realcity/map.ts';
import {TOWNS} from './layout.ts';
import {frost} from './snow.ts';
import {CELL, GRID, type WorldData} from './worldgen.ts';
import {terrainPars, terrainColor} from '../shaders/index.ts';

const QUADS = 64; // per chunk side
const LEAF = QUADS * CELL; // 320 m on the island, 160 m in the cities

/** What covers the ground in a real city, one byte per place. */
export function groundTexture(): THREE.DataTexture | null {
  if (!CITY) return null;
  const m = cityMap(),
    t = new THREE.DataTexture(
      m.ground,
      m.groundSize,
      m.groundSize,
      THREE.RedFormat,
      THREE.UnsignedByteType,
    );
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
interface Chunk {
  mesh: THREE.Mesh;
  used: number;
}

/** Quadtree terrain. Chunks are built on demand from the shared heightfield; roads and biomes are painted in the fragment shader. */
export class Terrain {
  readonly group = new THREE.Group();
  readonly heightTex: THREE.DataTexture;
  readonly roadTex: THREE.DataTexture;
  readonly groundTex = groundTexture();
  private chunks = new Map<string, Chunk>();
  private index = buildIndex();
  private material: THREE.MeshStandardMaterial;
  readonly night = {value: 0};
  private frame = 0;
  /** Share of the street lamps that still work. */
  readonly power = {value: 1};
  /** Alien growth on the ground: x, z, radius, strength. */ readonly creep = {
    value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)),
  };
  /** The mothership's shadow, for views from outside it. */ readonly cover = {
    value: new THREE.Vector4(0, 0, 1, 0),
  };
  private world: WorldData;

  constructor(world: WorldData) {
    this.world = world;
    this.heightTex = new THREE.DataTexture(
      world.height,
      GRID,
      GRID,
      THREE.RedFormat,
      THREE.FloatType,
    );
    this.heightTex.needsUpdate = true;
    const half = new Uint16Array(world.road.length);
    for (let i = 0; i < half.length; i++)
      half[i] = THREE.DataUtils.toHalfFloat(world.road[i]!);
    this.roadTex = new THREE.DataTexture(
      half,
      GRID,
      GRID,
      THREE.RGBAFormat,
      THREE.HalfFloatType,
    );
    this.roadTex.magFilter = this.roadTex.minFilter = THREE.LinearFilter;
    this.roadTex.needsUpdate = true;
    this.material = this.buildMaterial();
  }

  /** Builds missing chunks around the camera. `budget` caps new chunks per frame to avoid hitches. */
  update(cam: THREE.Vector3, budget = 3): number {
    this.frame++;
    for (const c of this.chunks.values()) c.mesh.visible = false;
    const left = {n: budget};
    this.visit(-HALF_WORLD, -HALF_WORLD, WORLD_SIZE, cam, left);
    if (this.chunks.size > 420)
      for (const [k, c] of this.chunks)
        if (this.frame - c.used > 240) {
          c.mesh.geometry.dispose();
          this.group.remove(c.mesh);
          this.chunks.delete(k);
        }
    return budget - left.n;
  }

  private visit(
    x: number,
    z: number,
    size: number,
    cam: THREE.Vector3,
    left: {n: number},
  ) {
    const dx = Math.max(x - cam.x, 0, cam.x - x - size),
      dz = Math.max(z - cam.z, 0, cam.z - z - size);
    const near = Math.hypot(dx, dz, cam.y * 0.4) < size * 1.15;
    if (size > LEAF && near) {
      const h = size / 2,
        kids: [number, number][] = [
          [x, z],
          [x + h, z],
          [x, z + h],
          [x + h, z + h],
        ];
      // Only split once all four children exist, so there is never a hole.
      if (kids.map(([a, b]) => this.ensure(a, b, h, left)).every(Boolean)) {
        for (const [a, b] of kids) this.visit(a, b, h, cam, left);
        return;
      }
    }
    const c = this.ensure(x, z, size, left, true);
    if (c) {
      c.mesh.visible = true;
      c.used = this.frame;
    }
  }

  private ensure(
    x: number,
    z: number,
    size: number,
    left: {n: number},
    force = false,
  ): Chunk | null {
    const k = `${x},${z},${size}`;
    let c = this.chunks.get(k);
    if (c) {
      c.used = this.frame;
      return c;
    }
    if (left.n <= 0 && !force) return null;
    left.n--;
    const mesh = new THREE.Mesh(this.buildGeometry(x, z, size), this.material);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.position.set(x, 0, z);
    mesh.updateMatrix();
    mesh.visible = false;
    this.group.add(mesh);
    c = {mesh, used: this.frame};
    this.chunks.set(k, c);
    return c;
  }

  private buildGeometry(
    x0: number,
    z0: number,
    size: number,
  ): THREE.BufferGeometry {
    const H = this.world.height,
      step = size / QUADS / CELL,
      n = QUADS + 1;
    const gi = Math.round((x0 + HALF_WORLD) / CELL),
      gj = Math.round((z0 + HALF_WORLD) / CELL);
    const pos = new Float32Array((n * n + n * 4) * 3),
      nor = new Int8Array((n * n + n * 4) * 4);
    const at = (i: number, j: number) =>
      H[
        Math.min(GRID - 1, Math.max(0, j)) * GRID +
          Math.min(GRID - 1, Math.max(0, i))
      ]!;
    let lo = Infinity,
      hi = -Infinity;
    const put = (v: number, i: number, j: number, drop: number) => {
      const a = gi + i * step,
        b = gj + j * step,
        h = at(a, b);
      pos[v * 3] = i * step * CELL;
      pos[v * 3 + 1] = h - drop;
      pos[v * 3 + 2] = j * step * CELL;
      const nx = at(a - step, b) - at(a + step, b),
        nz = at(a, b - step) - at(a, b + step),
        ny = 2 * step * CELL,
        l = 127 / Math.hypot(nx, ny, nz);
      nor[v * 4] = nx * l;
      nor[v * 4 + 1] = ny * l;
      nor[v * 4 + 2] = nz * l;
      lo = Math.min(lo, h - drop);
      hi = Math.max(hi, h);
    };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) put(j * n + i, i, j, 0);
    const skirt = 1 + size * 0.012; // hides cracks between LOD levels
    for (let i = 0; i < n; i++) {
      put(n * n + i, i, 0, skirt);
      put(n * n + n + i, i, QUADS, skirt);
      put(n * n + 2 * n + i, 0, i, skirt);
      put(n * n + 3 * n + i, QUADS, i, skirt);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setIndex(this.index);
    g.boundingBox = new THREE.Box3(
      new THREE.Vector3(0, lo, 0),
      new THREE.Vector3(size, hi, size),
    );
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    return g;
  }

  private buildMaterial(): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({roughness: 0.95, metalness: 0});
    Object.assign(m.defines!, {
      GRID,
      HALF_WORLD: HALF_WORLD.toFixed(1),
      CELL: CELL.toFixed(1),
      TOWN_COUNT: TOWNS.length,
      ...(CITY ? {REAL_CITY: ''} : {}),
      ...(THEIRS
        ? {
            THEIRS: FACTORY
              ? 'vec3(1.25, .82, .66)'
              : CAPITAL
                ? 'vec3(1.08, 1.02, 1.2)'
                : 'vec3(.95, 1.08, 1.02)',
          }
        : {}),
    });
    const rects = TOWNS.map(
      t =>
        new THREE.Vector4(
          t.x,
          t.z,
          (t.cols * t.block) / 2,
          (t.rows * t.block) / 2,
        ),
    );
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, {
        uRoad: {value: this.roadTex},
        uTowns: {value: rects},
        uNight: this.night,
        uPower: this.power,
        uCreep: this.creep,
        uCover: this.cover,
        uGround: {value: this.groundTex},
        uSnow: frost,
      });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vW; varying vec3 vN2;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vN2 = normal;',
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + terrainPars)
        .replace('#include <color_fragment>', terrainColor)
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor = gRough;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance += gGlow;',
        );
    };
    return m;
  }
}

function buildIndex(): THREE.BufferAttribute {
  const n = QUADS + 1,
    idx: number[] = [];
  for (let j = 0; j < QUADS; j++)
    for (let i = 0; i < QUADS; i++) {
      const a = j * n + i,
        b = a + 1,
        c = a + n,
        d = c + 1;
      idx.push(a, c, d, a, d, b); // same diagonal as sampleHeight()
    }
  const base = n * n;
  for (let i = 0; i < QUADS; i++) {
    const t = i,
      b = QUADS * n + i,
      l = i * n,
      r = i * n + QUADS;
    const T = base + i,
      B = base + n + i,
      L = base + 2 * n + i,
      R = base + 3 * n + i;
    idx.push(
      t,
      t + 1,
      T,
      t + 1,
      T + 1,
      T,
      b,
      B,
      b + 1,
      b + 1,
      B,
      B + 1,
      l,
      L,
      l + n,
      l + n,
      L,
      L + 1,
      r,
      r + n,
      R,
      r + n,
      R + 1,
      R,
    );
  }
  return new THREE.BufferAttribute(new Uint16Array(idx), 1);
}
