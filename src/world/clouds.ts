import * as THREE from 'three';
import {HALF_WORLD} from '../config.ts';
import {smoothstep} from '../core/math.ts';
import {cloudsFrag, cloudsVert} from '../shaders/index.ts';
import type {Sky} from './sky.ts';

/** Height of the layer, in metres. */
const LEVEL = 2600;
/** The clouds seen from above, once the jet has climbed through them. They close towards the horizon, because the country round the map ends somewhere. From below, the sky draws its own. */
export class CloudLayer {
  readonly mesh: THREE.Mesh;
  private readonly u;
  constructor(sky: Sky) {
    this.u = {
      ...sky.shared,
      up: {value: 0},
      gap: {value: new THREE.Vector4(0, 0, HALF_WORLD * 0.9, HALF_WORLD * 2.6)},
    };
    this.mesh = new THREE.Mesh(
      new THREE.CircleGeometry(85000, 96).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        uniforms: this.u,
        vertexShader: cloudsVert,
        fragmentShader: cloudsFrag,
      }),
    );
    this.mesh.renderOrder = 3.5;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  update(cam: THREE.Vector3, on: boolean) {
    const up = (this.u.up.value = on
      ? smoothstep(LEVEL + 100, LEVEL + 1500, cam.y)
      : 0);
    this.mesh.visible = up > 0;
    this.mesh.position.set(cam.x, LEVEL, cam.z);
  }
}
