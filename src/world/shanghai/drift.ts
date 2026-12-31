import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import {damp} from '../../core/math.ts';
import type {Game} from '../../game.ts';
import {LANDFALL, RAMP, ROOFS, along} from './layout.ts';

/** How many things float round the player, and how far away the furthest is. */
const COUNT = 26,
  REACH = 85;
/** The gravity that the ship has taken from Shanghai: how light everybody is, and what hangs in the air because of it. */
export class Drift implements CityEffect {
  /** 1 while the ship has all the gravity, 0 once it is back. */
  light = 1;
  private game: Game;
  private t = 0;
  private group = new THREE.Group();
  private kinds: THREE.InstancedMesh[] = [];
  private spots: {
    x: number;
    z: number;
    y: number;
    up: number;
    a: number;
    w: number;
    s: number;
  }[][] = [];
  private ropes: THREE.Object3D[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  constructor(game: Game) {
    this.game = game;
    for (const g of things()) {
      const k = new THREE.InstancedMesh(
        g,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.75,
          side: THREE.DoubleSide,
        }),
        COUNT,
      );
      k.castShadow = true;
      k.frustumCulled = false;
      this.kinds.push(k);
      this.group.add(k);
      this.spots.push(
        Array.from({length: COUNT}, () => ({
          x: 1e6,
          z: 1e6,
          y: 0,
          up: 0,
          a: 0,
          w: 0,
          s: 1,
        })),
      );
    }
    game.scene.add(this.group);
    this.settle();
  }
  private get want() {
    const g = this.game;
    return !g.scenes?.ship.visible
      ? 0
      : g.missions && g.missions.index >= WAR.beam
        ? 0.85
        : 1;
  }
  private set() {
    const C = this.game.world.collision,
      on = !!this.game.world.deck;
    C.light = on ? 0 : this.light;
    C.roofs = !on;
  }
  /** Puts everything where the story says it is, without waiting. */
  settle() {
    this.light = this.want;
    this.flight = null;
    this.set();
    this.rope((this.game.missions?.index ?? 0) >= 3 ? ROOFS.length : 0);
  }
  update(dt: number) {
    this.t += dt;
    this.light = damp(this.light, this.want, 0.9, dt);
    if (this.light < 0.01) this.light = 0;
    this.set();
    this.fly();
    const eye = this.game.camera.position,
      w = this.game.world;
    this.group.visible = !w.deck;
    if (w.deck) return;
    this.kinds.forEach((k, n) => {
      this.spots[n]!.forEach((p, i) => {
        if (Math.hypot(p.x - eye.x, p.z - eye.z) > REACH) {
          const a = Math.random() * 6.283,
            r =
              p.x > 9e5
                ? Math.sqrt(Math.random()) * REACH
                : REACH * (0.8 + Math.random() * 0.18),
            x = eye.x + Math.cos(a) * r,
            z = eye.z + Math.sin(a) * r;
          if (w.collision.indoors(x, z)) {
            p.x = p.z = 1e6;
            k.setMatrixAt(i, this.m.makeScale(0, 0, 0));
            return;
          }
          p.x = x;
          p.z = z;
          p.y = w.collision.ground(x, z);
          p.up = 2.6 + Math.random() ** 2 * 26;
          p.a = Math.random() * 6.28;
          p.w = (Math.random() - 0.5) * 0.7;
          p.s = 0.85 + Math.random() * 0.4;
        }
        const h =
            p.y +
            0.35 +
            (p.up + Math.sin(this.t * 0.5 + p.a) * 0.6) * this.light ** 0.5,
          turn = p.w * this.t * (this.light > 0.4 ? 1 : 0);
        this.e.set(
          this.light * Math.sin(p.a + turn) * 0.9,
          p.a + turn,
          this.light * Math.cos(p.a * 2 + turn) * 0.7,
        );
        k.setMatrixAt(
          i,
          this.m.compose(
            this.v.set(p.x, h, p.z),
            this.q.setFromEuler(this.e),
            this.s.setScalar(p.s),
          ),
        );
      });
      k.instanceMatrix.needsUpdate = true;
    });
  }
  /** How many roofs the washing line joins so far. */
  tied = 0;
  rope(n: number) {
    this.tied = n;
    for (const r of this.ropes) r.removeFromParent();
    this.ropes = [];
    const C = this.game.world.collision,
      was = C.roofs;
    C.roofs = true;
    const p = ROOFS.map(
      ([x, z]) => new THREE.Vector3(x, C.perch(x, z) + 2.2, z),
    );
    C.roofs = was;
    for (let i = 1; i < n && i < p.length; i++)
      this.ropes.push(line(p[i - 1]!, p[i]!, i));
    for (const r of this.ropes) this.game.scene.add(r);
  }
  /** The van between the footbridge and the other side. */
  flight: {t: number; time: number; down: boolean} | null = null;
  private fly() {
    const v = this.game.vehicles?.byTag('van');
    if (!v) return;
    const s = v.s,
      f = this.flight;
    if (f) {
      f.t += 1 / 60;
      if (s.grounded && f.t > 1) f.down = true;
      if (f.down && Math.hypot(s.vx, s.vz) < 3) this.flight = null;
      return;
    }
    const [a, b] = along(s.x, s.z);
    if (
      s.grounded ||
      a < RAMP.l - 3 ||
      a > RAMP.l + 12 ||
      Math.abs(b) > RAMP.hw + 1 ||
      s.vx * RAMP.dx + s.vz * RAMP.dz < 24 ||
      this.light < 0.5
    )
      return;
    /* from here on it is a stone that somebody has thrown, and it was thrown well */
    const time = 11.5,
      dx = LANDFALL[0] - s.x,
      dz = LANDFALL[1] - s.z,
      g = 15 * this.game.world.collision.weight;
    s.vx = dx / time;
    s.vz = dz / time;
    s.vy = (this.game.world.height(...LANDFALL) - s.y) / time + (g * time) / 2;
    s.yaw = Math.atan2(dx, dz);
    this.flight = {t: 0, time, down: false};
    this.game.audio.play('explosion', {vol: 0.5, rate: 1.4});
    this.game.fx.explosion(new THREE.Vector3(s.x, s.y, s.z), 3);
  }
  /** Landed on the other side of the river. */
  get across() {
    const v = this.game.vehicles.byTag('van');
    return (
      !!v &&
      v.s.grounded &&
      Math.hypot(v.s.x - LANDFALL[0], v.s.z - LANDFALL[1]) < 170
    );
  }
}
/** A line from roof to roof, with red lanterns on it. */
function line(a: THREE.Vector3, b: THREE.Vector3, seed: number): THREE.Group {
  const g = new THREE.Group(),
    sag = (k: number) =>
      new THREE.Vector3()
        .lerpVectors(a, b, k)
        .add(new THREE.Vector3(0, -Math.sin(k * Math.PI) * 0.9, 0)),
    curve = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(sag));
  g.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(curve, 20, 0.05, 5),
      new THREE.MeshStandardMaterial({color: 0xe8dcc0}),
    ),
  );
  const red = new THREE.MeshStandardMaterial({
      color: 0xd02a20,
      emissive: 0xff3a18,
      emissiveIntensity: 0.9,
    }),
    ball = new THREE.SphereGeometry(0.34, 12, 9),
    n = Math.max(2, Math.round(a.distanceTo(b) / 9));
  for (let i = 1; i < n; i++) {
    const o = new THREE.Mesh(ball, red);
    o.position.copy(sag((i + (seed % 2) * 0.2) / n));
    o.position.y += 0.4;
    o.scale.y = 0.85;
    g.add(o);
  }
  for (const p of [a, b]) {
    const o = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8),
      new THREE.MeshStandardMaterial({color: 0x8a6a44}),
    );
    o.position.copy(p).y -= 1.1;
    g.add(o);
  }
  return g;
}
/** What was not tied down: crates, umbrellas, bicycles, stools and lanterns. */
function things(): THREE.BufferGeometry[] {
  const part = (g: THREE.BufferGeometry, c: number, x = 0, y = 0, z = 0) => {
    const o = g.index ? g.toNonIndexed() : g;
    o.translate(x, y, z);
    const n = o.getAttribute('position').count,
      k = new THREE.Color(c),
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
    o.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return o;
  };
  const join = (l: THREE.BufferGeometry[]) => {
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) {
      const n = l.reduce((a, b) => a + b.getAttribute(k).array.length, 0),
        out = new Float32Array(n);
      let i = 0;
      for (const p of l) {
        out.set(p.getAttribute(k).array as Float32Array, i);
        i += p.getAttribute(k).array.length;
      }
      g.setAttribute(k, new THREE.BufferAttribute(out, 3));
    }
    return g;
  };
  const box = (w: number, h: number, d: number) =>
      new THREE.BoxGeometry(w, h, d),
    rod = (r: number, l: number) => new THREE.CylinderGeometry(r, r, l, 7),
    wheel = () => new THREE.TorusGeometry(0.33, 0.03, 6, 18);
  return [
    join([
      part(box(0.62, 0.5, 0.5), 0xb08850),
      part(box(0.66, 0.07, 0.54), 0x8a6638, 0, 0.18),
      part(box(0.66, 0.07, 0.54), 0x8a6638, 0, -0.18),
    ]),
    join([
      part(new THREE.ConeGeometry(0.72, 0.34, 9, 1, true), 0xd23a34, 0, 0.5),
      part(rod(0.018, 1), 0x3a3a3a),
    ]),
    join([
      part(wheel(), 0x24262a, -0.52, 0),
      part(wheel(), 0x24262a, 0.52, 0),
      part(rod(0.025, 0.7).rotateZ(1.57), 0x2f7fb0, 0, 0.32),
      part(rod(0.025, 0.62).rotateZ(0.8), 0x2f7fb0, -0.05, 0.1),
      part(rod(0.025, 0.66).rotateZ(-0.35), 0x2f7fb0, 0.42, 0.28),
      part(rod(0.02, 0.5).rotateX(1.57), 0x3a3a3a, 0.32, 0.62),
      part(box(0.26, 0.07, 0.15), 0x3a2a20, -0.3, 0.52),
    ]),
    join([
      part(box(0.36, 0.05, 0.36), 0x2f9a68, 0, 0.24),
      ...[-1, 1].flatMap(a =>
        [-1, 1].map(b =>
          part(box(0.04, 0.46, 0.04), 0x2f9a68, a * 0.14, 0, b * 0.14),
        ),
      ),
    ]),
    join([
      part(new THREE.SphereGeometry(0.3, 10, 8), 0xe0402c),
      part(rod(0.12, 0.1), 0xe8b84a, 0, 0.3),
      part(rod(0.12, 0.1), 0xe8b84a, 0, -0.3),
      part(rod(0.03, 0.36), 0xe8b84a, 0, -0.5),
    ]),
  ];
}
