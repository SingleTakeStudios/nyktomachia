import {MIST} from './mist.ts';
import * as THREE from 'three';
import {CITY} from '../config.ts';
import {plasmaFrag, plasmaVert} from '../shaders/index.ts';
import {EDGE, HERE, RING, WALL_END, WALL_TOP} from './links.ts';

const RIPPLES = 6;
export interface WallSource {
  x: number;
  y: number;
  z: number;
}
/** The wall itself and the rays that feed it, in one mesh. Rays come in the order of `sources` and can be put out one by one. */
export class PlasmaWall {
  readonly mesh: THREE.Mesh;
  private u = {
    uMist: {value: MIST},
    time: {value: 0},
    gates: {value: HERE.map(g => new THREE.Vector4(g.x, g.z, g.half, 0))},
    hits: {
      value: Array.from(
        {length: RIPPLES},
        () => new THREE.Vector4(0, 0, 0, 99),
      ),
    },
  };
  private next = 0;
  private first = 0;
  private geo = new THREE.BufferGeometry();
  private readonly sources: WallSource[];
  constructor(scene: THREE.Scene, sources: WallSource[]) {
    this.sources = sources;
    const p: number[] = [],
      along: number[] = [],
      fan: number[] = [],
      side: number[] = [],
      idx: number[] = [],
      ring: [number, number][] = [],
      n = CITY ? 32 : 192;
    for (let i = 0; i <= n; i++) {
      if (!CITY) {
        const a = (i / n) * Math.PI * 2;
        ring.push([Math.sin(a) * RING, Math.cos(a) * RING]);
        continue;
      }
      const q = (i / n) * 4,
        f = (q % 1) * 2 - 1,
        k = Math.floor(q) % 4;
      ring.push(
        k === 0
          ? [f * EDGE, -EDGE]
          : k === 1
            ? [EDGE, f * EDGE]
            : k === 2
              ? [-f * EDGE, EDGE]
              : [-EDGE, -f * EDGE],
      );
    }
    let s = 0;
    ring.forEach(([x, z], i) => {
      if (i) s += Math.hypot(x - ring[i - 1]![0], z - ring[i - 1]![1]);
      for (const y of [-60, WALL_END]) {
        p.push(x, y, z);
        along.push(s);
        fan.push(-1);
        side.push(0);
      }
      if (i) {
        const a = i * 2;
        idx.push(a - 2, a - 1, a, a, a - 1, a + 1);
      }
    });
    this.first = idx.length;
    for (const o of sources) {
      // a triangle from the ship to a stretch of the wall
      const d = Math.hypot(o.x, o.z),
        nx = CITY
          ? Math.abs(o.x) > Math.abs(o.z)
            ? Math.sign(o.x)
            : 0
          : o.x / d,
        nz = CITY ? (nx ? 0 : Math.sign(o.z)) : o.z / d,
        fx = CITY ? (nx ? nx * EDGE : o.x) : nx * RING,
        fz = CITY ? (nz ? nz * EDGE : o.z) : nz * RING,
        w = CITY ? 620 : 2300,
        at = p.length / 3;
      p.push(
        o.x,
        o.y,
        o.z,
        fx + nz * w,
        0,
        fz - nx * w,
        fx,
        0,
        fz,
        fx - nz * w,
        0,
        fz + nx * w,
      );
      along.push(0, 0, 0, 0);
      fan.push(1, 0, 0, 0);
      side.push(0, -1, 0, 1);
      idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    for (const [k, v] of [
      ['along', along],
      ['fan', fan],
      ['side', side],
    ] as const)
      this.geo.setAttribute(k, new THREE.Float32BufferAttribute(v, 1));
    this.geo.setIndex(idx);
    this.mesh = new THREE.Mesh(
      this.geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        defines: {RIPPLES, GATES: HERE.length, TOP: WALL_TOP.toFixed(1)},
        uniforms: this.u,
        vertexShader: plasmaVert,
        fragmentShader: plasmaFrag,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5.8;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }
  /** Shows the rays of the sources that are still there. */
  feed(on: (i: number) => boolean) {
    const index = this.geo.index!,
      a = index.array as Uint16Array | Uint32Array;
    this.sources.forEach((_, i) => {
      const at = this.first + i * 6,
        v = ((at - this.first) / 6) * 4 + (this.first / 6 + 1) * 2;
      const full = [v, v + 1, v + 2, v, v + 2, v + 3];
      for (let k = 0; k < 6; k++) a[at + k] = on(i) ? full[k]! : v;
    });
    index.needsUpdate = true;
  }
  open(i: number) {
    return this.u.gates.value[i]!.w;
  }
  setOpen(i: number, k: number) {
    this.u.gates.value[i]!.w = k;
  }
  strike(p: {x: number; y: number; z: number}) {
    this.u.hits.value[this.next]!.set(p.x, p.y, p.z, 0);
    this.next = (this.next + 1) % RIPPLES;
  }
  update(dt: number) {
    this.u.time.value += dt;
    for (const h of this.u.hits.value) h.w += dt;
  }
}
