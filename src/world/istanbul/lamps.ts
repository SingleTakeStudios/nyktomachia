import * as THREE from 'three';
import {searchlightFrag, searchlightVert} from '../../shaders/index.ts';
import type {CollisionWorld} from '../collision.ts';
import {MIST} from '../mist.ts';
import {LAMPS} from './layout.ts';

/** The big lamps on the towers. Each one that is lit sweeps two beams through the fog. */
export class Lamps {
  readonly group = new THREE.Group();
  /** Counted like the missions of the region. */ mission = 0;
  private lamps: {at: THREE.Group; from: number}[] = [];
  private t = 0;
  constructor(col: CollisionWorld) {
    const cone = new THREE.CylinderGeometry(24, 0.7, 1, 24, 1, true).translate(
        0,
        0.5,
        0,
      ),
      light = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          c: {value: new THREE.Color(0.95, 0.74, 0.4)},
          uMist: {value: MIST},
        },
        vertexShader: searchlightVert,
        fragmentShader: searchlightFrag,
      }),
      glow = new THREE.MeshBasicMaterial({
        color: new THREE.Color(3, 2.3, 1.2),
        fog: false,
      });
    for (const [x, z, up, from] of LAMPS) {
      const at = new THREE.Group();
      at.position.set(x, Math.max(col.ground(x, z), 0) + up, z);
      at.add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), glow));
      for (const s of [-1, 1]) {
        const m = new THREE.Mesh(cone, light);
        m.scale.y = 520;
        m.rotation.z = s * (Math.PI / 2 + 0.03);
        m.renderOrder = 6;
        m.frustumCulled = false;
        at.add(m);
      }
      this.group.add(at);
      this.lamps.push({at, from});
    }
  }
  update(dt: number) {
    this.t += dt;
    this.lamps.forEach((l, i) => {
      l.at.visible = this.mission >= l.from;
      l.at.rotation.y = this.t * 0.5 + i * 2;
    });
  }
}
