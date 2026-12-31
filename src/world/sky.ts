import * as THREE from 'three';
import {CAPITAL, FACTORY, THEIRS} from '../config.ts';
import {MIST} from './mist.ts';
import {clamp, damp, lerp, smoothstep} from '../core/math.ts';
import {skyVert, skyFrag} from '../shaders/index.ts';

const C = (h: number) => new THREE.Color(h);
interface Key {
  t: number;
  top: THREE.Color;
  hor: THREE.Color;
  sun: THREE.Color;
  sunI: number;
  amb: number;
}
const KEYS: Key[] = [
  {
    t: 0,
    top: C(0x0a1230),
    hor: C(0x1b2a50),
    sun: C(0x86a4e8),
    sunI: 0.75,
    amb: 0.75,
  },
  {
    t: 5,
    top: C(0x182450),
    hor: C(0x6a5470),
    sun: C(0x9aa8e0),
    sunI: 0.6,
    amb: 0.75,
  },
  {
    t: 6.6,
    top: C(0x3d6bb0),
    hor: C(0xffb27a),
    sun: C(0xffb070),
    sunI: 2.3,
    amb: 0.8,
  },
  {
    t: 9,
    top: C(0x2b78cf),
    hor: C(0xbfe0f2),
    sun: C(0xfff0d6),
    sunI: 3.05,
    amb: 1.1,
  },
  {
    t: 15.5,
    top: C(0x2a74cc),
    hor: C(0xc8e4f0),
    sun: C(0xfff0d0),
    sunI: 3.05,
    amb: 1.1,
  },
  {
    t: 18.2,
    top: C(0x46488f),
    hor: C(0xff9a6b),
    sun: C(0xff9550),
    sunI: 2.7,
    amb: 0.85,
  },
  {
    t: 19.6,
    top: C(0x1d2154),
    hor: C(0xc0558a),
    sun: C(0xd07a90),
    sunI: 0.9,
    amb: 0.6,
  },
  {
    t: 21,
    top: C(0x0c1434),
    hor: C(0x243160),
    sun: C(0x86a4e8),
    sunI: 0.75,
    amb: 0.75,
  },
  {
    t: 24,
    top: C(0x0a1230),
    hor: C(0x1b2a50),
    sun: C(0x86a4e8),
    sunI: 0.75,
    amb: 0.75,
  },
];

/** The sky of their world: over the harbour, the factory and the capital. */
const ALIEN = {
  top: C(FACTORY ? 0x5a2f3c : CAPITAL ? 0x3d3f92 : 0x0a5f78),
  hor: C(FACTORY ? 0xe08a4a : CAPITAL ? 0xf0c2d8 : 0xf0a58c),
  sun: C(FACTORY ? 0xffa060 : CAPITAL ? 0xffe2ea : 0xffd9a0),
};
/** Sky dome, sun/moon, fog and ambient light, driven by one clock. `invasion` (0-1) tints everything toward the alien palette. */
export class Sky {
  readonly dome: THREE.Mesh;
  readonly sun = new THREE.DirectionalLight(0xffffff, 3);
  readonly hemi = new THREE.HemisphereLight(0xffffff, 0x6b6248, 1);
  readonly fog = new THREE.FogExp2(0xbfe0f2, 0.00016);
  readonly sunDir = new THREE.Vector3();
  hour = 9;
  invasion = 0;
  invasionTarget = 0;
  night = 0;
  /** How much of the shell round the sun is built, 0 to 1, and how much of it is in the sky now. */ cage = 0;
  cageTarget = 0;
  caged = 0;
  /** Shade of the mothership overhead, set by the game. */ shade = 0;
  /** Inside the mothership: its own light, whatever the hour. */ indoors = false;
  /** How much of that light is on, from 0 to 1. */ lamp = 1;
  /** Extra soft light on faces during cutscenes. */ fill = 0;
  running = true;
  private u = {
    top: {value: C(0)},
    hor: {value: C(0)},
    sunCol: {value: C(0)},
    sunDir: {value: this.sunDir},
    time: {value: 0},
    night: {value: 0},
    inv: {value: 0},
    cage: {value: 0},
    /** How many of the stars are left: 1 is all of them. */ stars: {value: 1},
    /** 1 in space, where there is no air. */ space: {value: 0},
    /** 1 where a second sun follows the first. */ twin: {
      value: THEIRS ? 1 : 0,
    },
    uMist: {value: MIST},
    high: {value: 0},
  };
  /** What the clouds seen from above share with the dome. */
  get shared() {
    const {top, hor, sunCol, sunDir, time, night, inv} = this.u;
    return {top, hor, sunCol, sunDir, time, night, inv};
  }
  /** Height of the camera, in metres: up there the sky turns black and the stars come out. */
  altitude = 0;

  /** Out in space: black, with stars all round. */
  space = false;
  get stars() {
    return this.u.stars.value;
  }
  set stars(v: number) {
    this.u.stars.value = v;
  }
  constructor(scene: THREE.Scene, shadowSize: number) {
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 24),
      new THREE.ShaderMaterial({
        uniforms: this.u,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
        vertexShader: skyVert,
        fragmentShader: skyFrag,
      }),
    );
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    const cam = this.sun.shadow.camera;
    cam.near = 1;
    cam.far = 700;
    cam.left = cam.bottom = -95;
    cam.right = cam.top = 95;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.06;
    this.sun.castShadow = true;
    scene.add(this.dome, this.sun, this.sun.target, this.hemi);
    scene.fog = this.fog;
  }

  /** 1 game hour = 60 s. */
  update(dt: number, focus: THREE.Vector3) {
    if (this.running) this.hour = (this.hour + dt / 60) % 24;
    this.u.time.value += dt;
    this.invasion = damp(this.invasion, this.invasionTarget, 0.35, dt);
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1]!.t <= this.hour) i++;
    const a = KEYS[i]!,
      b = KEYS[i + 1]!,
      t = clamp((this.hour - a.t) / (b.t - a.t), 0, 1),
      inv = this.invasion;
    this.cage = damp(this.cage, this.cageTarget, 0.5, dt);
    const dark = Math.max(
        smoothstep(19, 20.6, this.hour),
        1 - smoothstep(5.2, 6.8, this.hour),
      ),
      g = smoothstep(0.1, 1, this.cage) * (1 - dark);
    this.u.top.value
      .lerpColors(a.top, b.top, t)
      .lerp(C(0x2a1550), inv * 0.5)
      .lerp(C(0x05070f), g * 0.94);
    this.u.hor.value
      .lerpColors(a.hor, b.hor, t)
      .lerp(C(0xa8487f), inv * 0.38)
      .lerp(C(0x33161c), g * 0.92)
      .lerp(C(0x2b2350), inv * dark * 0.6);
    this.sun.color
      .lerpColors(a.sun, b.sun, t)
      .lerp(C(0xffa890), inv * 0.22)
      .lerp(C(0xff6a38), g * 0.88);
    this.u.sunCol.value.copy(this.sun.color);
    this.night = Math.max(dark, g * 0.9); // a caged sun leaves the days like the last of dusk
    this.u.night.value = this.night;
    this.u.inv.value = inv;
    const isDay = this.hour > 5.8 && this.hour < 19.8;
    this.caged = isDay ? this.cage : 0;
    this.u.cage.value = this.caged;
    const arc = isDay
      ? ((this.hour - 5.8) / 14) * Math.PI
      : (((this.hour + 24 - 19.8) % 24) / 10) * Math.PI;
    this.sunDir
      .set(Math.cos(arc), Math.max(Math.sin(arc) * 0.95, 0.09), 0.5)
      .normalize();
    this.sun.intensity =
      lerp(a.sunI, b.sunI, t) *
      (1 - inv * 0.2) *
      (1 - g * 0.84) *
      (1 - this.shade * 0.4);
    this.hemi.intensity =
      lerp(a.amb, b.amb, t) *
      1.15 *
      (1 + this.fill) *
      (1 + 0.28 * Math.max(g, inv * dark)) *
      (1 - this.shade * 0.1);
    this.hemi.color
      .copy(this.u.top.value)
      .lerp(this.u.hor.value, 0.55)
      .lerp(C(0xffffff), 0.35);
    this.fog.color.copy(this.u.hor.value).lerp(this.u.top.value, 0.18);
    const high = (this.u.high.value = smoothstep(4000, 19000, this.altitude));
    if (THEIRS) {
      const day = 1 - this.night;
      this.u.top.value.lerp(ALIEN.top, 0.5 + day * 0.35);
      this.u.hor.value.lerp(ALIEN.hor, 0.3 + day * 0.5);
      this.sun.color.lerp(ALIEN.sun, 0.6);
      this.hemi.color
        .copy(this.u.top.value)
        .lerp(this.u.hor.value, 0.6)
        .lerp(C(0xffffff), 0.3);
      this.fog.color.copy(this.u.hor.value).lerp(this.u.top.value, 0.25);
    }
    this.u.top.value.lerp(C(0x02030c), high * 0.94);
    this.u.hor.value.lerp(C(0x1c3a6e), high * 0.3);
    this.u.space.value = this.space ? 1 : 0;
    if (this.space) {
      this.u.top.value.setHex(0x010108);
      this.u.hor.value.setHex(0x020210);
      this.u.night.value = this.night = 1;
      this.sunDir.set(0.75, 0.42, 0.5).normalize();
      this.sun.color.setHex(0xffe6cc);
      this.u.sunCol.value.copy(this.sun.color);
      this.sun.intensity = 3.2;
      this.hemi.color.setHex(0x8f86d8);
      this.hemi.intensity = 0.9 * (1 + this.fill);
      this.fog.color.setHex(0x05040f);
    }
    if (this.indoors) {
      this.sunDir.set(0.25, 1, 0.35).normalize();
      this.sun.color.setHex(0xb9c4ff);
      this.sun.intensity = 1.5 * this.lamp;
      this.hemi.color.setHex(0xa88cf0);
      this.hemi.intensity = 1.5 * (1 + this.fill);
      this.fog.color.setHex(0x0a0614);
    }
    // Snap the shadow frustum to texels so shadows do not shimmer while moving.
    const texel = (190 / this.sun.shadow.mapSize.x) * 4;
    this.sun.target.position.set(
      Math.round(focus.x / texel) * texel,
      Math.round(focus.y / texel) * texel,
      Math.round(focus.z / texel) * texel,
    );
    this.sun.position
      .copy(this.sun.target.position)
      .addScaledVector(this.sunDir, 320);
  }
}
