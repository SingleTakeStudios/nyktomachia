import {Action, Source} from '../../core/enums.ts';
import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';
import {SHIP} from '../mothership.ts';
import {MIRRORS} from './layout.ts';

const TOP = 2.7,
  REACH = 2.6,
  HOLD = 0.7,
  NARROW = 0.03,
  BURN = 150,
  FAR = 900,
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  D = new THREE.Vector3(),
  E = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);
/** How much of the sky is left before each mission; and after the last one, all of it, and more than anybody in the city has seen in a hundred years. */
const LEFT = [0.012, 0.03, 0.03, 0.12, 0.12, 0.45],
  ALL = 2.4;
/** The ship over Giza took the stars. What is left of their light still falls into the shaft of the Great Pyramid, and Layla leads it across the plateau with her mirrors. Whoever holds one holds a beam of starlight: it lights the next mirror, and the aliens cannot bear it. */
export class Stars implements CityEffect {
  /** The mirror the player holds, or -1. */
  held = -1;
  private lit = 0;
  private to = 0;
  private game: Game;
  private time = 0;
  private near_ = 0;
  private told = false;
  private stands: THREE.Group[] = [];
  private rays: THREE.Mesh[] = [];
  private hand: THREE.Mesh;
  constructor(game: Game) {
    this.game = game;
    const w = game.world,
      wood = new THREE.MeshStandardMaterial({color: 0x5b4028, roughness: 0.8}),
      gold = new THREE.MeshStandardMaterial({
        color: 0xffdf9a,
        metalness: 0.95,
        roughness: 0.16,
        emissive: 0xffcf70,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
      }),
      rim = new THREE.MeshStandardMaterial({
        color: 0x9a6b2c,
        metalness: 0.8,
        roughness: 0.4,
      });
    for (const [x, z] of MIRRORS) {
      const g = new THREE.Group(),
        head = new THREE.Group(),
        y = w.height(x, z);
      for (const a of [0, 2.09, 4.19]) {
        const l = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.06, 2.4, 6).translate(0, 1.15, 0),
          wood,
        );
        l.rotation.set(0.34, 0, 0);
        const p = new THREE.Group();
        p.rotation.y = a;
        l.position.set(0, 0, -0.75);
        p.add(l);
        g.add(p);
      }
      head.add(
        new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), gold),
        new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.06, 8, 40), rim),
      );
      head.position.y = TOP;
      g.add(head);
      g.position.set(x, y, z);
      g.traverse(o => {
        o.castShadow = true;
      });
      game.scene.add(g);
      this.stands.push(g);
    }
    const ray = () => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).translate(0, 0.5, 0),
        new THREE.MeshBasicMaterial({
          color: 0xcfe2ff,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
        }),
      );
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 7;
      game.scene.add(m);
      return m;
    };
    for (let i = 0; i <= MIRRORS.length; i++) this.rays.push(ray());
    this.hand = ray();
    this.settle();
  }
  /** There is starlight to lead about, until it has cut the beam. */
  get on() {
    const g = this.game;
    return !!g.scenes?.ship.visible && (g.missions?.index ?? 0) < WAR.beam;
  }
  get done() {
    return this.lit >= this.to;
  }
  /** Where to stand, and what to aim at: the next mirror, or the ship itself. */
  get near() {
    return this.top(Math.min(this.lit, MIRRORS.length - 1), A).clone();
  }
  get target() {
    return this.top(this.lit + 1, B).clone();
  }
  private top(i: number, out: THREE.Vector3) {
    if (i >= MIRRORS.length) return out.set(SHIP.x, SHIP.y - 60, SHIP.z);
    const p = this.stands[i]!.position;
    return out.set(p.x, p.y + TOP, p.z);
  }
  begin(from: number, to: number) {
    this.release();
    this.lit = from;
    this.to = to;
    this.near_ = 0;
  }
  settle() {
    this.release();
    this.lit = this.game.missions?.index ? 1 : 0;
    this.to = 0;
    this.near_ = 0;
    this.draw();
  }
  release() {
    this.held = -1;
    this.hand.visible = false;
  }
  take() {
    const g = this.game,
      p = g.player,
      i = this.lit;
    if (this.held >= 0 || p.vehicle || p.down || i >= MIRRORS.length)
      return false;
    const [x, z] = MIRRORS[i]!;
    if (Math.hypot(p.pos.x - x, p.pos.z - z) > REACH) return false;
    this.held = i;
    this.near_ = 0;
    g.audio.play('lock', {rate: 0.8, vol: 0.6});
    if (!this.told) {
      this.told = true;
      g.hud.hint(
        t(
          'You are holding starlight. Lead it to the next mirror. Aliens cannot bear it.',
        ),
      );
    }
    return true;
  }
  /** What the crosshair points at. */
  private aim(out: THREE.Vector3) {
    const g = this.game,
      e = g.camera.position;
    g.camera.getWorldDirection(D);
    for (let s = 6; s < FAR; s += s < 80 ? 1.5 : 7) {
      out.copy(e).addScaledVector(D, s);
      if (out.y < g.world.height(out.x, out.z)) return out;
    }
    return out;
  }
  update(dt: number) {
    this.time += dt;
    const g = this.game,
      sky = g.world.sky,
      i = g.missions.index,
      want = this.on
        ? LEFT[Math.min(5, i)]!
        : g.scenes.ship.visible && !g.flags.has('shipdown')
          ? 0.8
          : ALL;
    sky.stars += (want - sky.stars) * Math.min(1, dt * 0.5);
    if (!this.on || g.cinematic || g.air.flying || g.world.deck) {
      this.release();
      this.draw();
      return;
    }
    if (this.held < 0) {
      const m = MIRRORS[this.lit];
      if (
        m &&
        !g.player.vehicle &&
        !g.player.down &&
        Math.hypot(g.player.pos.x - m[0], g.player.pos.z - m[1]) < REACH
      ) {
        g.prompt = t('[E] Turn the mirror');
        if (g.input.pressed(Action.Use)) this.take();
      }
      this.draw();
      return;
    }
    const p = g.player,
      [x, z] = MIRRORS[this.held]!,
      from = this.top(this.held, A),
      to = this.aim(E);
    if (
      p.down ||
      p.vehicle ||
      Math.hypot(p.pos.x - x, p.pos.z - z) > REACH + 0.8
    ) {
      this.release();
      this.draw();
      return;
    }
    g.prompt = t('[E] Let go of the mirror');
    if (this.near_ === 0 && g.input.pressed(Action.Use)) {
      this.release();
      this.draw();
      return;
    }
    const goal = this.top(this.held + 1, B),
      eye = g.camera.position,
      hit =
        this.held < this.to &&
        (to.clone().sub(from).angleTo(goal.clone().sub(from)) < NARROW ||
          g.camera.getWorldDirection(D).angleTo(goal.clone().sub(eye)) <
            NARROW) &&
        (this.held + 1 >= MIRRORS.length ||
          g.world.collision.clear(
            from.x,
            from.y,
            from.z,
            goal.x,
            goal.y,
            goal.z,
          ));
    if (hit) to.copy(goal);
    this.stands[this.held]!.children[3]!.lookAt(to);
    this.span(
      this.hand,
      from,
      to,
      0.16 + Math.sin(this.time * 17) * 0.02,
      0.85,
    );
    const len = from.distanceTo(to),
      dir = to.clone().sub(from).normalize();
    for (const a of g.aliens.list) {
      if (!a.alive) continue;
      const q = a.aimPoint(D).sub(from),
        s = q.dot(dir);
      if (s < 0 || s > Math.min(len + 2, 160)) continue;
      if (q.addScaledVector(dir, -s).length() < a.spec.radius + 0.9) {
        g.aliens.damage(a, BURN * dt, Source.Player);
        g.audio.play('arc', {at: a.pos, vol: 0.4, gap: 0.16});
      }
    }
    this.near_ = hit ? this.near_ + dt : Math.max(0, this.near_ - dt * 2);
    if (this.near_ > HOLD) {
      this.lit++;
      this.release();
      g.audio.play('overdrive', {rate: 1.3, vol: 0.8});
      g.audio.play('mission', {vol: 0.5, rate: 1.4});
      g.hud.toast(
        t(
          this.lit >= MIRRORS.length
            ? 'The starlight has reached the ship'
            : 'The next mirror has the light',
        ),
        'good',
      );
    }
    this.draw();
  }
  private span(
    m: THREE.Mesh,
    a: THREE.Vector3,
    b: THREE.Vector3,
    r: number,
    o: number,
  ) {
    const d = b.clone().sub(a),
      l = d.length();
    m.visible = true;
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    m.scale.set(r, l, r);
    (m.material as THREE.MeshBasicMaterial).opacity = o;
  }
  private draw() {
    this.rays.forEach((m, i) => {
      m.visible = false;
      if (!this.on) return;
      if (i === 0) {
        this.span(
          m,
          A.set(-1262, this.game.world.height(-1190, 420) + 80, 392),
          this.top(0, B),
          0.12,
          0.45,
        );
        return;
      }
      if (i <= this.lit)
        this.span(m, this.top(i - 1, A), this.top(i, B), 0.12, 0.5);
    });
    this.stands.forEach((s, i) => {
      if (i === this.held) return;
      const next = this.top(Math.min(i + 1, MIRRORS.length), B);
      if (i < this.lit) s.children[3]!.lookAt(next);
      else s.children[3]!.rotation.set(-0.5, this.time * 0.2 + i, 0);
    });
  }
}
