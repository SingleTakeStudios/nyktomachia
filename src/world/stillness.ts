import * as THREE from 'three';
import {
  stillFrag,
  stillVert,
  snowStillVert,
  snowFrag,
} from '../shaders/index.ts';

/** What is left of a second inside a still zone. */
export const STILL = 0.015;
const DOME = new THREE.SphereGeometry(1, 64, 32),
  EDGE = 2.5,
  FLAKES = 1400;
interface Zone {
  id: string;
  at: THREE.Vector3;
  r: number;
  /** 1 while time stands, then quickly 0. */ k: number;
  open: boolean;
  group: THREE.Group;
  u: {
    t: {value: number};
    k: {value: number};
    r: {value: number};
    light: {value: THREE.Color};
    h: {value: number};
  };
}

/** Bubbles in which time has been taken away. Everything in them but the couple and those who follow them hangs still, until the spindle of the bubble breaks. */
export class StillZones {
  readonly list: Zone[] = [];
  private scene: THREE.Scene;
  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }
  add(id: string, x: number, y: number, z: number, r: number) {
    if (this.list.some(q => q.id === id)) return;
    const u = {
        t: {value: 0},
        k: {value: 1},
        r: {value: r},
        light: {value: new THREE.Color(1, 1, 1)},
        h: {value: 900},
      },
      group = new THREE.Group();
    group.position.set(x, y, z);
    const dome = new THREE.Mesh(
      DOME,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader: stillVert,
        fragmentShader: stillFrag,
      }),
    );
    dome.scale.setScalar(r);
    dome.renderOrder = 6;
    const p = new Float32Array(FLAKES * 3);
    for (let i = 0; i < FLAKES; i++) {
      const a = Math.random() * 6.2832,
        d = Math.sqrt(Math.random()) * r * 0.97;
      p.set(
        [
          Math.sin(a) * d,
          Math.random() * Math.sqrt(r * r - d * d),
          Math.cos(a) * d,
        ],
        i * 3,
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const snow = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: u,
        vertexShader: snowStillVert,
        fragmentShader: snowFrag,
      }),
    );
    snow.renderOrder = 5;
    snow.frustumCulled = false;
    group.add(dome, snow);
    this.scene.add(group);
    this.list.push({id, at: group.position, r, k: 1, open: false, group, u});
  }
  /** Lets time back in. */
  release(id: string) {
    const q = this.list.find(v => v.id === id && !v.open);
    if (q) q.open = true;
    return !!q;
  }
  has(id: string) {
    return this.list.some(q => q.id === id);
  }
  remove(id: string) {
    const i = this.list.findIndex(q => q.id === id);
    if (i >= 0) {
      this.drop(this.list[i]!);
      this.list.splice(i, 1);
    }
  }
  clear() {
    for (const q of this.list) this.drop(q);
    this.list.length = 0;
  }
  private drop(q: Zone) {
    q.group.removeFromParent();
    for (const c of q.group.children as THREE.Mesh[]) {
      if (c.geometry !== DOME) c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }
  }
  /** How fast time passes at a point: 1 as always, almost 0 in a still zone. */
  rate(x: number, y: number, z: number): number {
    let v = 1;
    for (const q of this.list) {
      const d = Math.hypot(x - q.at.x, y - q.at.y, z - q.at.z);
      if (d < q.r)
        v = Math.min(v, 1 - (1 - STILL) * q.k * Math.min(1, (q.r - d) / EDGE));
    }
    return v;
  }
  /** The zone round a point, if any. */
  around(p: {x: number; y: number; z: number}) {
    return (
      this.list.find(
        q =>
          !q.open && Math.hypot(p.x - q.at.x, p.y - q.at.y, p.z - q.at.z) < q.r,
      ) ?? null
    );
  }
  update(dt: number, light: THREE.Color, viewH: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const q = this.list[i]!;
      q.u.t.value += dt;
      if (q.open) q.k = Math.max(0, q.k - dt * 2.2);
      q.u.k.value = q.k;
      q.u.light.value.copy(light);
      q.u.h.value = viewH;
      if (q.open)
        (q.group.children[0] as THREE.Mesh).scale.setScalar(
          q.r * (1 + (1 - q.k) * 0.6),
        );
      if (q.k <= 0) {
        this.drop(q);
        this.list.splice(i, 1);
      }
    }
  }
}
