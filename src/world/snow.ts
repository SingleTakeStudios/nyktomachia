import * as THREE from 'three';
import {SNOWY} from '../config.ts';
import {damp} from '../core/math.ts';
import {snowFrag, snowVert} from '../shaders/index.ts';

/** How much snow lies on the ground, from 0 to 1. Every material that can turn white reads it. The ship over Serres steals the heat of the town. */
export const frost = {value: SNOWY ? 1 : 0};
const FLAKES = 9000,
  BOX = 58;

/** Covers whatever faces the sky, in materials that have no snow of their own. */
export function snowy<T extends THREE.Material>(m: T): T {
  if (!SNOWY) return m;
  m.onBeforeCompile = s => {
    s.uniforms.uSnow = frost;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vSky;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSky = normal.y;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vSky; uniform float uSnow;',
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70,.75,.82), uSnow * smoothstep(.45, .85, vSky) * .9);',
      );
  };
  return m;
}

/** Falling snow: one cloud of points that wraps around the camera. */
export class Snowfall {
  readonly points: THREE.Points;
  /** How much there should be. It falls and melts slowly. */ want =
    frost.value;
  private u = {
    time: {value: 0},
    eye: {value: new THREE.Vector3()},
    amount: {value: 0},
    light: {value: new THREE.Color()},
  };
  constructor(density: number) {
    const n = Math.round(FLAKES * Math.min(1, density)),
      p = new Float32Array(n * 3);
    for (let i = 0; i < p.length; i++) p[i] = Math.random() * BOX;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        defines: {BOX: BOX.toFixed(1)},
        uniforms: this.u,
        vertexShader: snowVert,
        fragmentShader: snowFrag,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }
  /** `indoors`: under the hull or inside the ship there is none. */
  update(dt: number, cam: THREE.Vector3, light: THREE.Color, indoors: boolean) {
    frost.value = damp(
      frost.value,
      this.want,
      this.want > frost.value ? 0.5 : 0.14,
      dt,
    );
    if (frost.value < 0.004) frost.value = 0;
    this.u.time.value += dt;
    this.u.eye.value.copy(cam);
    this.u.amount.value = indoors
      ? 0
      : this.want * THREE.MathUtils.smoothstep(1500 - cam.y, 0, 700);
    this.u.light.value.copy(light);
    this.points.visible = this.u.amount.value > 0.01;
  }
  /** Puts it where the story says it is, without waiting. */
  settle() {
    frost.value = this.want;
  }
}
