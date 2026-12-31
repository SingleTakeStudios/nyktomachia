import * as THREE from 'three';
import type {Assets} from '../core/assets.ts';
import {Rng} from '../core/math.ts';
import {HALF_WORLD} from '../config.ts';
import type {CollisionWorld} from './collision.ts';
import {PIER} from './ferry.ts';

const MANY = 26,
  SEE = 700,
  m4 = new THREE.Matrix4(),
  q = new THREE.Quaternion(),
  e = new THREE.Euler(),
  p = new THREE.Vector3(),
  one = new THREE.Vector3(1, 1, 1);
/** Small fishing boats that lie at anchor close to the shore, always in the same places. */
export class Boats {
  readonly group = new THREE.Group();
  readonly spots: {x: number; z: number; yaw: number}[] = [];
  private meshes: THREE.InstancedMesh[];
  private t = 0;
  constructor(assets: Assets, col: CollisionWorld) {
    const rng = new Rng(77),
      H = HALF_WORLD * 0.85;
    for (let tries = 0; tries < 9000 && this.spots.length < MANY; tries++) {
      const x = rng.range(-H, H),
        z = rng.range(-H, H),
        h = col.height(x, z);
      if (
        h > -1.6 ||
        h < -14 ||
        Math.hypot(x - PIER.x, z - PIER.to) < 70 ||
        this.spots.some(s => Math.hypot(s.x - x, s.z - z) < 13)
      )
        continue;
      const around = Array.from({length: 8}, (_, i) => i * 0.785);
      if (
        !around.some(
          a => col.height(x + Math.sin(a) * 34, z + Math.cos(a) * 34) > 0.6,
        ) ||
        around.some(
          a => col.height(x + Math.sin(a) * 6, z + Math.cos(a) * 6) > -1.1,
        )
      )
        continue;
      this.spots.push({x, z, yaw: rng.range(0, 6.28)});
      for (let k = 0; k < 2 && this.spots.length < MANY; k++) {
        const a = rng.range(0, 6.28),
          bx = x + Math.sin(a) * 15,
          bz = z + Math.cos(a) * 15;
        if (
          col.height(bx, bz) < -1.6 &&
          this.spots.every(s => Math.hypot(s.x - bx, s.z - bz) > 12)
        )
          this.spots.push({x: bx, z: bz, yaw: rng.range(0, 6.28)});
      } // they like company
    }
    this.meshes = assets.parts('boat').map(o => {
      const m = new THREE.InstancedMesh(o.geometry, o.material, MANY);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      this.group.add(m);
      return m;
    });
  }
  update(dt: number, cam: THREE.Vector3) {
    this.t += dt;
    let n = 0;
    for (const [i, s] of this.spots.entries()) {
      if (Math.hypot(s.x - cam.x, s.z - cam.z) > SEE) continue;
      const w = this.t * 0.9 + i * 1.7;
      m4.compose(
        p.set(s.x, 1.75 + Math.sin(w) * 0.1, s.z),
        q.setFromEuler(
          e.set(
            Math.sin(w * 0.8) * 0.035,
            s.yaw + Math.sin(w * 0.13) * 0.2,
            Math.cos(w * 1.1) * 0.05,
            'YXZ',
          ),
        ),
        one,
      );
      for (const m of this.meshes) m.setMatrixAt(n, m4);
      n++;
    }
    for (const m of this.meshes) {
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = true;
    }
  }
}
