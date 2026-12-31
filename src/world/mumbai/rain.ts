import * as THREE from 'three';
import {damp} from '../../core/math.ts';
import {rainFrag, rainVert} from '../../shaders/index.ts';

const DROPS = 5200,
  BOX = 46;
/** The monsoon: one cloud of streaks that wraps around the camera. */
export class Rainfall {
  readonly lines: THREE.LineSegments;
  /** How much there should be, from 0 to 1. */ want = 1;
  private u = {
    time: {value: 0},
    eye: {value: new THREE.Vector3()},
    amount: {value: 1},
    light: {value: new THREE.Color()},
  };
  constructor(density: number) {
    const n = Math.round(DROPS * Math.min(1, density)),
      p = new Float32Array(n * 6),
      tail = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++)
        p[i * 6 + k] = p[i * 6 + 3 + k] = Math.random() * BOX;
      tail[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('tail', new THREE.BufferAttribute(tail, 1));
    this.lines = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        defines: {BOX: BOX.toFixed(1)},
        uniforms: this.u,
        vertexShader: rainVert,
        fragmentShader: rainFrag,
      }),
    );
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 5;
  }
  update(dt: number, cam: THREE.Vector3, light: THREE.Color, indoors: boolean) {
    this.u.time.value = (this.u.time.value + dt) % 4000;
    this.u.eye.value.copy(cam);
    this.u.amount.value = indoors
      ? 0
      : damp(
          this.u.amount.value,
          this.want * THREE.MathUtils.smoothstep(1500 - cam.y, 0, 700),
          0.6,
          dt,
        );
    this.u.light.value.copy(light);
    this.lines.visible = this.u.amount.value > 0.01;
  }
}
