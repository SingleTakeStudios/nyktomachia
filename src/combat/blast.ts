import * as THREE from 'three';
import {blastFrag, blastVert} from '../shaders/index.ts';

const BALL = new THREE.SphereGeometry(1, 48, 32);
/** The ball of light a mothership leaves when it blows up. `k` runs from 0 to 1. */
export class Blast {
  readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  constructor(color: THREE.Color) {
    this.mesh = new THREE.Mesh(
      BALL,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {fade: {value: 1}, time: {value: 0}, color: {value: color}},
        vertexShader: blastVert,
        fragmentShader: blastFrag,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6.4;
    this.mesh.visible = false;
  }
  at(k: number, from: number, to: number): void {
    this.mesh.visible = k > 0 && k < 1;
    this.mesh.scale.setScalar(from + (to - from) * (1 - (1 - k) ** 3));
    const u = this.mesh.material.uniforms;
    u.fade!.value = (1 - k) ** 1.4;
    u.time!.value = k;
  }
}
