import * as THREE from 'three';
import type {StillZones} from '../world/stillness.ts';
import {particlesVert, particlesFrag} from '../shaders/index.ts';

const MAX = 3000;
interface P {
  life: number;
  max: number;
  vx: number;
  vy: number;
  vz: number;
  g: number;
  drag: number;
  s0: number;
  s1: number;
  r: number;
  gr: number;
  b: number;
  a: number;
  /** Goes on where time stands still: the couple's own muzzle smoke. */ free: boolean;
}
interface Beam {
  mesh: THREE.Mesh;
  life: number;
  max: number;
}

/** Pooled particles, tracers, shock rings and flash lights. One draw call for all particles. */
export class Fx {
  private pos = new Float32Array(MAX * 3);
  private col = new Float32Array(MAX * 4);
  private size = new Float32Array(MAX);
  private parts: (P | null)[] = new Array<P | null>(MAX).fill(null);
  private head = 0;
  private points: THREE.Points;
  private geo = new THREE.BufferGeometry();
  private beams: Beam[] = [];
  private rings: {mesh: THREE.Mesh; t: number; r: number}[] = [];
  private light = new THREE.PointLight(0xffaa66, 0, 40, 1.6);
  private scene: THREE.Scene;
  private beamGeo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true)
    .translate(0, 0.5, 0)
    .rotateX(Math.PI / 2);
  private ringGeo = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
  shake = 0;
  /** Where time stands still, sparks and smoke hang in the air. */ still: StillZones | null =
    null;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.points = new THREE.Points(
      this.geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: {h: {value: 700}},
        vertexShader: particlesVert,
        fragmentShader: particlesFrag, // premultiplied: alpha 0 = additive
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points, this.light);
  }
  /** `solid` 0 = additive glow, 1 = opaque smoke. */
  emit(
    p: THREE.Vector3,
    v: THREE.Vector3,
    o: {
      life: number;
      s0: number;
      s1: number;
      color: THREE.Color | number;
      solid?: number;
      g?: number;
      drag?: number;
      power?: number;
      free?: boolean;
    },
  ) {
    const i = this.head;
    this.head = (this.head + 1) % MAX;
    const c = _c.set(o.color),
      k = o.power ?? 1;
    this.parts[i] = {
      life: o.life,
      max: o.life,
      vx: v.x,
      vy: v.y,
      vz: v.z,
      g: o.g ?? 0,
      drag: o.drag ?? 1,
      s0: o.s0,
      s1: o.s1,
      r: c.r * k,
      gr: c.g * k,
      b: c.b * k,
      a: o.solid ?? 0,
      free: o.free === true,
    };
    this.pos.set([p.x, p.y, p.z], i * 3);
  }
  burst(
    p: THREE.Vector3,
    n: number,
    speed: number,
    o: Parameters<Fx['emit']>[2],
  ) {
    for (let i = 0; i < n; i++) {
      _v.set(Math.random() - 0.5, Math.random() - 0.35, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(speed * (0.3 + Math.random() * 0.9));
      this.emit(p, _v, {...o, life: o.life * (0.6 + Math.random() * 0.7)});
    }
  }
  tracer(
    a: THREE.Vector3,
    b: THREE.Vector3,
    color: number,
    width = 0.025,
    life = 0.07,
  ) {
    const m = new THREE.Mesh(
      this.beamGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(4),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    m.position.copy(a);
    m.lookAt(b);
    m.scale.set(width, width, a.distanceTo(b));
    this.scene.add(m);
    this.beams.push({mesh: m, life, max: life});
  }
  flash(p: THREE.Vector3, color: number, power: number) {
    this.light.position.copy(p);
    this.light.color.set(color);
    this.light.intensity = Math.max(this.light.intensity, power);
  }
  muzzle(p: THREE.Vector3, dir: THREE.Vector3, color: number) {
    this.flash(p, color, 26);
    this.emit(p, _v.copy(dir).multiplyScalar(2), {
      life: 0.06,
      s0: 0.5,
      s1: 0.15,
      color,
      power: 5,
      free: true,
    });
    this.emit(p, _v.copy(dir).multiplyScalar(1.5).setY(0.6), {
      life: 0.5,
      s0: 0.12,
      s1: 0.5,
      color: 0x777777,
      solid: 0.25,
      power: 0.25,
      free: true,
    });
  }
  impact(p: THREE.Vector3, solid: boolean) {
    this.burst(p, 5, 4, {
      life: 0.35,
      s0: 0.07,
      s1: 0.02,
      color: 0xffc880,
      power: 3,
      g: 9,
    });
    this.burst(p, solid ? 3 : 5, 1.4, {
      life: 0.7,
      s0: 0.15,
      s1: 0.7,
      color: solid ? 0x9a9690 : 0x8a7350,
      solid: 0.5,
      power: 0.5,
      drag: 3,
    });
  }
  gore(p: THREE.Vector3, color: number) {
    this.burst(p, 9, 4.5, {
      life: 0.5,
      s0: 0.16,
      s1: 0.04,
      color,
      power: 1.6,
      solid: 0.4,
      g: 11,
    });
  }
  explosion(p: THREE.Vector3, r: number, alien = false) {
    const hot = alien ? 0xa050ff : 0xffa040,
      warm = alien ? 0x40e0ff : 0xff5a18;
    this.burst(p, 26, r * 2.4, {
      life: 0.5,
      s0: r * 0.45,
      s1: r * 0.12,
      color: hot,
      power: 2.2,
      drag: 5,
    });
    this.burst(p, 20, r * 1.5, {
      life: 0.9,
      s0: r * 0.35,
      s1: r * 0.75,
      color: warm,
      power: 1.4,
      drag: 4,
      solid: 0.35,
    });
    this.burst(p, 18, r * 1.1, {
      life: 2.4,
      s0: r * 0.4,
      s1: r * 1.2,
      color: 0x26221f,
      solid: 0.7,
      power: 0.8,
      drag: 2.4,
      g: -1.4,
    });
    this.burst(p, 30, r * 4, {
      life: 1.1,
      s0: 0.14,
      s1: 0.03,
      color: 0xffd080,
      power: 5,
      g: 14,
      drag: 0.6,
    });
    this.flash(p, hot, 110);
    this.shake = Math.min(1.6, this.shake + r * 0.12);
    const m = new THREE.Mesh(
      this.ringGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(hot).multiplyScalar(2),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.position.copy(p).y += 0.3;
    this.scene.add(m);
    this.rings.push({mesh: m, t: 0, r: r * 1.8});
  }
  smokeTrail(p: THREE.Vector3, dark: boolean) {
    this.emit(
      p,
      _v.set((Math.random() - 0.5) * 0.6, 1.6, (Math.random() - 0.5) * 0.6),
      {
        life: 1.6,
        s0: 0.4,
        s1: 1.8,
        color: dark ? 0x1c1a18 : 0xb0aca6,
        solid: 0.45,
        power: 0.7,
      },
    );
  }
  dust(p: THREE.Vector3) {
    this.emit(
      p,
      _v.set((Math.random() - 0.5) * 1.6, 0.7, (Math.random() - 0.5) * 1.6),
      {life: 0.9, s0: 0.35, s1: 1.7, color: 0xb09a78, solid: 0.22, power: 0.3},
    );
  }

  update(dt: number, viewH: number) {
    (this.points.material as THREE.ShaderMaterial).uniforms.h!.value =
      viewH * 0.85;
    const real = dt;
    for (let i = 0; i < MAX; i++) {
      const p = this.parts[i];
      if (!p) continue;
      const dt =
        this.still?.list.length && !p.free
          ? real *
            this.still.rate(
              this.pos[i * 3]!,
              this.pos[i * 3 + 1]!,
              this.pos[i * 3 + 2]!,
            )
          : real;
      p.life -= dt;
      if (p.life <= 0) {
        this.parts[i] = null;
        this.size[i] = 0;
        this.col[i * 4 + 3] = 0;
        this.col[i * 4] = this.col[i * 4 + 1] = this.col[i * 4 + 2] = 0;
        continue;
      }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k;
      p.vy = p.vy * k - p.g * dt;
      p.vz *= k;
      this.pos[i * 3]! += p.vx * dt;
      this.pos[i * 3 + 1]! += p.vy * dt;
      this.pos[i * 3 + 2]! += p.vz * dt;
      const t = 1 - p.life / p.max,
        f = (1 - t) * Math.min(1, t * 12);
      this.size[i] = p.s0 + (p.s1 - p.s0) * t;
      this.col[i * 4] = p.r * f;
      this.col[i * 4 + 1] = p.gr * f;
      this.col[i * 4 + 2] = p.b * f;
      this.col[i * 4 + 3] = p.a * f;
    }
    for (const n of ['position', 'color', 'size'] as const)
      this.geo.attributes[n]!.needsUpdate = true;
    this.beams = this.beams.filter(b => {
      b.life -= dt;
      (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0,
        b.life / b.max,
      );
      if (b.life > 0) return true;
      this.scene.remove(b.mesh);
      (b.mesh.material as THREE.Material).dispose();
      return false;
    });
    this.rings = this.rings.filter(r => {
      r.t += dt * 2.6;
      r.mesh.scale.setScalar(0.1 + r.r * (1 - (1 - r.t) ** 3));
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - r.t;
      if (r.t < 1) return true;
      this.scene.remove(r.mesh);
      (r.mesh.material as THREE.Material).dispose();
      return false;
    });
    this.light.intensity *= Math.exp(-13 * dt);
    this.shake *= Math.exp(-5 * dt);
  }
}
const _v = new THREE.Vector3(),
  _c = new THREE.Color();
