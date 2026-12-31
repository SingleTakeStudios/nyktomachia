import * as THREE from 'three';
import {facadeReal, facadePars} from '../../shaders/index.ts';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {
  FLOOR,
  GROUND_FLOOR,
  SKIN,
  plaster,
  type CityMesh,
} from './buildings.ts';
import {cityMap} from './map.ts';
import {ANTARCTICA, THEIRS, byCity} from '../../config.ts';
import {raiseAthens} from '../athens/landmarks.ts';
import {raiseSerres} from '../serres/landmarks.ts';
import {raiseXanthi} from '../xanthi/landmarks.ts';
import {raiseCapital, raiseFactory, raiseHarbour} from '../theirs/landmarks.ts';
import {raiseCairo} from '../cairo/landmarks.ts';
import {raiseNairobi} from '../nairobi/landmarks.ts';
import {raiseCapetown} from '../capetown/landmarks.ts';
import {raiseParis} from '../paris/landmarks.ts';
import {raiseLondon} from '../london/landmarks.ts';
import {raiseNewyork} from '../newyork/landmarks.ts';
import {raiseSanfrancisco} from '../sanfrancisco/landmarks.ts';
import {raiseRio} from '../rio/landmarks.ts';
import {raiseAntarctica} from '../antarctica/landmarks.ts';
import {raiseSydney} from '../sydney/landmarks.ts';
import {raiseTokyo} from '../tokyo/landmarks.ts';
import {raiseShanghai} from '../shanghai/landmarks.ts';
import {raiseMumbai} from '../mumbai/landmarks.ts';
import {raiseDubai} from '../dubai/landmarks.ts';
import {raiseTbilisi} from '../tbilisi/landmarks.ts';
import {raiseMoscow} from '../moscow/landmarks.ts';
import {raiseIstanbul} from '../istanbul/landmarks.ts';
import {frost} from '../snow.ts';
import {raiseThessaloniki} from '../thessaloniki/landmarks.ts';

const CELL = 64,
  KEEP = 230;
const TREE_KINDS = [
  'pine',
  'broadleaf',
  'cypress',
  'olive',
  'palm',
  'bush',
  'streetlight',
];
interface House {
  corners: number;
  n: number;
  base: number;
  tall: number;
  seed: number;
}

/** The real buildings of a city centre. Far away they are painted walls; around the camera they grow balconies, railings, awnings and water heaters. */
export class RealCity {
  readonly group = new THREE.Group();
  readonly props: PropSpot[] = [];
  readonly night = {value: 0};
  readonly power = {value: 1};
  private cells = new Map<string, House[]>();
  private near = new Map<string, THREE.Mesh | null>();
  private material: THREE.MeshStandardMaterial;
  private range: number;
  private tiles: {mesh: THREE.Mesh; x: number; z: number}[] = [];

  constructor(
    col: CollisionWorld,
    mesh: CityMesh,
    reach: number,
    balconies: number,
  ) {
    this.range = ANTARCTICA || THEIRS ? 0 : balconies;
    /* huts have none */ this.material = this.skin();
    const m = cityMap();
    for (const t of mesh.tiles) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(t.position, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(t.normal, 4, true));
      g.setAttribute('color', new THREE.BufferAttribute(t.color, 4, true));
      g.setAttribute('facade', new THREE.BufferAttribute(t.facade, 4));
      g.setIndex(new THREE.BufferAttribute(t.index, 1));
      g.computeBoundingSphere();
      const o = new THREE.Mesh(g, this.material);
      o.castShadow = o.receiveShadow = true;
      o.matrixAutoUpdate = false;
      this.group.add(o);
      this.tiles.push({mesh: o, x: t.x, z: t.z});
    }
    for (let i = 0, at = 0; i < m.bld.length / 3; i++) {
      const n = m.bld[i * 3]!,
        tall = m.tall[i]!,
        base = mesh.base[i]!,
        p = new Float32Array(n * 2);
      for (let k = 0; k < n * 2; k++) p[k] = m.corner[at * 2 + k]! / 10;
      col.addPrism(p, base - 4, base + tall);
      if (m.bld[i * 3 + 2] === 0 && tall > 6) {
        const k = `${Math.floor(p[0]! / CELL)},${Math.floor(p[1]! / CELL)}`,
          l = this.cells.get(k),
          h = {corners: at, n, base, tall, seed: (i * 7919) % 997};
        if (l) l.push(h);
        else this.cells.set(k, [h]);
      }
      at += n;
    }
    for (let i = 0; i < m.treeKind.length / 2; i++) {
      const k = m.treeKind[i * 2]!,
        r = ((i * 37) % 100) / 100;
      this.props.push({
        kind: TREE_KINDS[k === 9 ? 1 : k]!,
        x: m.tree[i * 2]! / 10,
        z: m.tree[i * 2 + 1]! / 10,
        yaw: (m.treeKind[i * 2 + 1]! / 255) * 6.2832,
        scale: k === 9 ? 0.4 + r * 0.16 : k === 6 ? 1 : 0.75 + r * 0.55,
      });
    }
    for (const s of [-1, 1]) {
      col.addBox(0, s * (m.size / 2 - 14), m.size, 4, 0, -50, 900).fence = true;
      col.addBox(s * (m.size / 2 - 14), 0, 4, m.size, 0, -50, 900).fence = true;
    } // the end of the map
    this.group.add(
      byCity({
        athens: raiseAthens,
        thessaloniki: raiseThessaloniki,
        serres: raiseSerres,
        xanthi: raiseXanthi,
        istanbul: raiseIstanbul,
        moscow: raiseMoscow,
        tbilisi: raiseTbilisi,
        dubai: raiseDubai,
        mumbai: raiseMumbai,
        shanghai: raiseShanghai,
        tokyo: raiseTokyo,
        sydney: raiseSydney,
        antarctica: raiseAntarctica,
        rio: raiseRio,
        sanfrancisco: raiseSanfrancisco,
        newyork: raiseNewyork,
        london: raiseLondon,
        paris: raiseParis,
        capetown: raiseCapetown,
        nairobi: raiseNairobi,
        cairo: raiseCairo,
        harbour: raiseHarbour,
        factory: raiseFactory,
        capital: raiseCapital,
      })(col, this.material, this.props),
    );
    this.reach = reach;
  }
  private reach: number;

  /** Builds the details of the blocks around the camera; `all` does it at once instead of a block per frame. */
  update(cam: THREE.Vector3, all = false) {
    for (const t of this.tiles)
      t.mesh.visible =
        Math.hypot(t.x - cam.x, t.z - cam.z) < this.reach + cam.y * 6;
    if (!this.range) return;
    const ci = Math.floor(cam.x / CELL),
      cj = Math.floor(cam.z / CELL),
      r = Math.ceil(this.range / CELL);
    let budget = all ? 99 : 1;
    for (let q = 0; q <= r && budget > 0; q++)
      for (let i = ci - q; i <= ci + q; i++)
        for (let j = cj - q; j <= cj + q; j++) {
          if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== q || budget <= 0)
            continue;
          const k = `${i},${j}`;
          if (this.near.has(k)) continue;
          const o = this.dress(this.cells.get(k) ?? []);
          this.near.set(k, o);
          if (o) {
            this.group.add(o);
            budget--;
          }
        }
    if (this.near.size > 90)
      for (const [k, o] of this.near) {
        const [i, j] = k.split(',').map(Number) as [number, number];
        if (
          Math.hypot((i + 0.5) * CELL - cam.x, (j + 0.5) * CELL - cam.z) > KEEP
        ) {
          o?.removeFromParent();
          o?.geometry.dispose();
          this.near.delete(k);
        }
      }
  }
  private dress(list: House[]): THREE.Mesh | null {
    const m = cityMap(),
      p: number[] = [],
      nor: number[] = [],
      c: number[] = [],
      f: number[] = [],
      idx: number[] = [];
    const quad = (
      a: number[],
      b: number[],
      d: number[],
      e: number[],
      n: number[],
      col: readonly number[],
      u: number,
      v: number,
      kind: number,
      seed: number,
      both = false,
    ) => {
      const k = p.length / 3;
      for (const [q, s, t] of [
        [a, 0, 0],
        [b, u, 0],
        [d, u, v],
        [e, 0, v],
      ] as const) {
        p.push(q[0]!, q[1]!, q[2]!);
        nor.push(n[0]! * 127, n[1]! * 127, n[2]! * 127, 0);
        c.push(col[0]!, col[1]!, col[2]!, 255);
        f.push(s * 10, t * 10, kind, seed);
      }
      idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
      if (both) idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    for (const h of list)
      for (let w = 0; w < h.n; w++) {
        const code = m.wall[h.corners + w]!;
        if (!(code & 1)) continue;
        const o = h.corners + w,
          q = h.corners + ((w + 1) % h.n),
          ax = m.corner[o * 2]! / 10,
          az = m.corner[o * 2 + 1]! / 10,
          dx = m.corner[q * 2]! / 10 - ax,
          dz = m.corner[q * 2 + 1]! / 10 - az,
          l = Math.hypot(dx, dz);
        if (l < 4.2) continue;
        const ex = dx / l,
          ez = dz / l,
          nx = ez,
          nz = -ex,
          s = h.seed,
          deep = 1.05 + (s % 4) * 0.12,
          wall = plaster(s),
          slab = [150, 142, 128],
          metal = s % 3,
          at = (u: number, y: number, d: number) => [
            ax + ex * u + nx * d,
            h.base + y,
            az + ez * u + nz * d,
          ],
          N = [nx, 0, nz],
          floors = Math.round((h.tall - GROUND_FLOOR) / FLOOR),
          long = s % 5 !== 0;
        for (let k = 0; k < floors; k++) {
          const y = GROUND_FLOOR + k * FLOOR,
            runs: [number, number][] = long ? [[0.5, l - 0.5]] : [];
          if (!long)
            for (let u = 0.8; u + 2.6 < l; u += 6.6) runs.push([u, u + 2.8]);
          for (const [u0, u1] of runs) {
            const W = u1 - u0;
            quad(
              at(u0, y - 0.17, deep),
              at(u1, y - 0.17, deep),
              at(u1, y, deep),
              at(u0, y, deep),
              N,
              slab,
              W,
              0.17,
              SKIN.plain,
              s,
            );
            quad(
              at(u0, y, deep),
              at(u1, y, deep),
              at(u1, y, 0),
              at(u0, y, 0),
              [0, 1, 0],
              slab,
              W,
              deep,
              SKIN.plain,
              s,
            );
            quad(
              at(u0, y - 0.17, 0),
              at(u1, y - 0.17, 0),
              at(u1, y - 0.17, deep),
              at(u0, y - 0.17, deep),
              [0, -1, 0],
              slab,
              W,
              deep,
              SKIN.plain,
              s,
            );
            for (const [u, g] of [
              [u0, -1],
              [u1, 1],
            ] as const)
              quad(
                at(u, y - 0.17, g > 0 ? deep : 0),
                at(u, y - 0.17, g > 0 ? 0 : deep),
                at(u, y, g > 0 ? 0 : deep),
                at(u, y, g > 0 ? deep : 0),
                [ex * g, 0, ez * g],
                slab,
                deep,
                0.17,
                SKIN.plain,
                s,
              );
            const skin = metal ? SKIN.railing : SKIN.plain,
              tint =
                metal === 1
                  ? [18, 20, 22]
                  : metal === 2
                    ? [120, 122, 124]
                    : wall,
              H = 0.95;
            quad(
              at(u0, y, deep - 0.04),
              at(u1, y, deep - 0.04),
              at(u1, y + H, deep - 0.04),
              at(u0, y + H, deep - 0.04),
              N,
              tint,
              W,
              H,
              skin,
              s,
              true,
            );
            quad(
              at(u0, y, 0),
              at(u0, y, deep),
              at(u0, y + H, deep),
              at(u0, y + H, 0),
              [-ex, 0, -ez],
              tint,
              deep,
              H,
              skin,
              s,
              true,
            );
            quad(
              at(u1, y, deep),
              at(u1, y, 0),
              at(u1, y + H, 0),
              at(u1, y + H, deep),
              [ex, 0, ez],
              tint,
              deep,
              H,
              skin,
              s,
              true,
            );
            if ((s * 7 + k * 13 + w * 5) % 10 < 4) {
              const cl = [
                  [150, 128, 84],
                  [40, 78, 48],
                  [150, 66, 28],
                  [160, 150, 128],
                  [60, 74, 96],
                ][s % 5]!,
                drop = 0.35 + ((s + k * 3) % 5) * 0.22,
                a = u0 + 0.2 + ((s + k) % 3) * W * 0.12,
                b = Math.min(u1 - 0.2, a + Math.max(2.4, W * 0.55));
              if (b - a > 1.2)
                quad(
                  at(a, y + 2.72 - drop, deep + 0.25),
                  at(b, y + 2.72 - drop, deep + 0.25),
                  at(b, y + 2.78, 0.02),
                  at(a, y + 2.78, 0.02),
                  [nx * 0.6, 0.8, nz * 0.6],
                  cl,
                  b - a,
                  1.4,
                  SKIN.cloth,
                  s,
                  true,
                );
            }
          }
        }
        if (w === 0 || l > 9) {
          const y = h.tall,
            u = l * (0.25 + (s % 40) / 90),
            d = -2.4 - (s % 3);
          for (const [r, hh, col, z] of [
            [0.95, 1.5, [30, 40, 62], 0],
            [0.34, 1.75, [176, 178, 180], -0.55],
          ] as const) {
            const A = at(u - r, y, d + z + 0.7),
              B = at(u + r, y, d + z + 0.7),
              C = at(u + r, y + hh, d + z),
              D = at(u - r, y + hh, d + z),
              E = at(u - r, y, d + z - 0.5),
              G = at(u + r, y, d + z - 0.5);
            quad(
              A,
              B,
              C,
              D,
              [nx * 0.8, 0.6, nz * 0.8],
              col,
              0,
              0,
              SKIN.plain,
              s,
            );
            quad(G, E, D, C, [-nx, 0, -nz], col, 0, 0, SKIN.plain, s);
            quad(E, A, D, D, [-ex, 0, -ez], col, 0, 0, SKIN.plain, s);
            quad(B, G, C, C, [ex, 0, ez], col, 0, 0, SKIN.plain, s);
          }
        } // a solar water heater
      }
    if (!idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Int8BufferAttribute(nor, 4, true));
    g.setAttribute('color', new THREE.Uint8BufferAttribute(c, 4, true));
    g.setAttribute('facade', new THREE.Int16BufferAttribute(f, 4));
    g.setIndex(idx);
    g.computeBoundingSphere();
    const o = new THREE.Mesh(g, this.material);
    o.castShadow = o.receiveShadow = true;
    o.matrixAutoUpdate = false;
    return o;
  }

  private skin(): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
    });
    m.defines = {...m.defines, REAL_CITY: ''};
    m.onBeforeCompile = s => {
      s.uniforms.uNight = this.night;
      s.uniforms.uPower = this.power;
      s.uniforms.uSnow = frost;
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute vec4 facade; varying vec4 vF; varying vec3 vWp; varying float vSky;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvF = vec4(facade.xy * .1, facade.zw); vWp = position; vSky = normal.y;',
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + facadePars)
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' + facadeReal,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor = gR;',
        )
        .replace(
          '#include <metalnessmap_fragment>',
          'float metalnessFactor = gM;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance += gE;',
        );
    };
    return m;
  }
}
