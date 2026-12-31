import {Source} from '../../core/enums.ts';
import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import {damp, smoothstep} from '../../core/math.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';

/** The floor the sky has come down to when each mission begins, how high a floor is, and how wide a piece of sky is that sags into a street. */
const FLOORS = [61, 50, 38, 44, 24],
  STOREY = 3.7,
  HIGH = 1500,
  WIDE = 6.5,
  WARN = 3,
  EVERY = [13, 24] as const;
const NOISE =
  'float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }';
/** The ship over New York takes the sky. It comes down floor by floor like a lid, and where it is tired it sags to the pavement. */
export class Ceiling implements CityEffect {
  /** Where the sky is now, in metres. */
  y = HIGH;
  /** Set by a cutscene. */ force: number | null = null;
  private game: Game;
  private lid: THREE.Mesh;
  private drop: THREE.Mesh;
  private shade: THREE.Mesh;
  private time = {value: 0};
  private open = {value: 1};
  private next = 12;
  private sag = -1;
  private down = 0;
  private hit = false;
  private told = -1;
  private warned = false;
  constructor(game: Game) {
    this.game = game;
    const skin = (k: number) =>
      new THREE.ShaderMaterial({
        uniforms: {t: this.time, o: this.open, k: {value: k}},
        side: THREE.DoubleSide,
        transparent: true,
        vertexShader:
          'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
        fragmentShader: `varying vec3 w; uniform float t, o, k; ${NOISE} void main() { float far = distance(w, cameraPosition); vec2 p = w.xz * .016 + vec2(t * .012, t * .006) + w.y * k * .05; float a = n2(p) * .6 + n2(p * 2.7 + 3.) * .28 + n2(p * 7.1) * .12, crack = (1. - smoothstep(.0, .03, abs(a - .5))) * (.45 + .55 * sin(t * .7 + w.x * .01)); vec3 c = mix(vec3(.004, .003, .009), vec3(.075, .05, .115), smoothstep(.25, .75, a)) + vec3(.4, .12, .9) * crack * .6; c = mix(c, vec3(.05, .022, .085), smoothstep(700., 3000., far)); gl_FragColor = vec4(c, 1. - o); }`,
      });
    this.lid = new THREE.Mesh(
      new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2),
      skin(0),
    );
    const curve = Array.from({length: 22}, (_, i) => {
      const u = i / 21;
      return new THREE.Vector2(
        0.02 +
          WIDE *
            (0.86 * Math.sqrt(u < 0.06 ? u / 0.06 : 1) + 0.3 * u + 5 * u ** 9),
        u,
      );
    });
    this.drop = new THREE.Mesh(new THREE.LatheGeometry(curve, 36), skin(1));
    this.drop.frustumCulled = this.lid.frustumCulled = false;
    this.shade = new THREE.Mesh(
      new THREE.CircleGeometry(WIDE, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0x05030a,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    );
    this.drop.visible = this.shade.visible = false;
    game.scene.add(this.lid, this.drop, this.shade);
  }
  /** The sky is loose from the evening on which the whole city pushed. */
  get on() {
    const g = this.game,
      m = g.missions,
      k = m?.index ?? 0;
    return (
      !!g.scenes?.ship.visible &&
      k < WAR.over &&
      k < 5 &&
      !(
        k === 4 &&
        m.active &&
        m.step >
          (m.mission?.steps.findIndex(
            s => s.do === 'scene' && s.id === 'heave',
          ) ?? 99)
      )
    );
  }
  /** Every jack that stands is worth six floors. */
  private get want() {
    if (this.force !== null) return this.force;
    if (!this.on) return HIGH;
    const m = this.game.missions,
      k = m.index,
      held =
        k === 2 && m.active
          ? (m.mission?.steps.slice(0, m.step).filter(s => s.do === 'defend')
              .length ?? 0)
          : 0;
    return ((FLOORS[k] ?? 24) + held * 6) * STOREY + 20;
  }
  get floor() {
    return Math.round((this.y - 20) / STOREY);
  }
  settle() {
    this.y = this.want;
    this.sag = -1;
    this.next = 12;
    this.told = -1;
    this.show();
  }
  private show() {
    const w = this.game.world;
    this.open.value = smoothstep(380, 1300, this.y);
    for (const o of [this.lid, this.drop])
      (o.material as THREE.ShaderMaterial).transparent =
        this.open.value > 0.001;
    /* solid: the sun must not shine through it */ this.lid.visible =
      this.open.value < 0.99 && !w.deck;
    this.lid.position.set(0, this.y, 0);
    if (!this.lid.visible) this.drop.visible = this.shade.visible = false;
  }
  update(dt: number) {
    const g = this.game,
      p = g.player,
      want = this.want;
    this.time.value += dt;
    this.y =
      Math.abs(want - this.y) < 0.4
        ? want
        : damp(
            this.y,
            want,
            this.force !== null || want > 400 ? 0.9 : 0.35,
            dt,
          );
    this.show();
    if (!this.lid.visible || g.cinematic) {
      this.drop.visible = this.shade.visible = false;
      this.sag = -1;
      return;
    }
    const f = Math.round((want - 20) / STOREY);
    if (f !== this.told && f < 70) {
      this.told = f;
      g.hud.toast(`${t('The sky is at floor')} ${f}`, 'bad');
    }
    if (this.sag >= 0) {
      this.fall(dt);
      return;
    }
    if (
      g.air.flying ||
      p.down ||
      g.world.collision.indoors(p.pos.x, p.pos.z) ||
      g.world.deck ||
      (this.next -= dt) > 0
    )
      return;
    const v = p.vehicle,
      vx = v ? v.s.vx : p.vel.x,
      vz = v ? v.s.vz : p.vel.z,
      lead = WARN * (v ? 0.9 : 0.55),
      a = Math.random() * 6.28,
      r = Math.random() * 4,
      x = p.pos.x + vx * lead + Math.cos(a) * r,
      z = p.pos.z + vz * lead + Math.sin(a) * r;
    if (g.world.collision.indoors(x, z)) {
      this.next = 2;
      return;
    }
    this.sag = 0;
    this.hit = false;
    this.down = g.world.collision.ground(x, z);
    this.shade.position.set(x, this.down + 0.08, z);
    this.drop.position.set(x, this.y, z);
    this.shade.visible = true;
    g.audio.play('mothership', {
      at: this.shade.position,
      vol: 0.9,
      rate: 0.55,
      range: 90,
    });
    if (!this.warned) {
      this.warned = true;
      g.hud.hint(
        t(
          'The sky is tired and sags into the streets. Where a dark circle grows, it will come down: get out of it.',
        ),
      );
    }
  }
  /** A shadow, then the sky itself, then the shadow again. */
  private fall(dt: number) {
    const g = this.game,
      s = (this.sag += dt),
      gone = s > WARN + 3.2,
      k =
        s < WARN
          ? 0
          : s < WARN + 0.3
            ? ((s - WARN) / 0.3) ** 2
            : 1 - smoothstep(WARN + 1.3, WARN + 3.2, s),
      x = this.shade.position.x,
      z = this.shade.position.z;
    (this.shade.material as THREE.MeshBasicMaterial).opacity =
      0.72 * Math.min(1, s / WARN) * (s > WARN ? Math.max(k, 0.3) : 1);
    this.shade.scale.setScalar(0.35 + 0.65 * Math.min(1, s / WARN));
    this.drop.visible = k > 0.01;
    const low = this.y + (this.down - this.y) * k;
    this.drop.position.y = low;
    this.drop.scale.set(1, Math.max(0.1, this.y - low), 1);
    if (!this.hit && k >= 0.98) {
      this.hit = true;
      g.audio.play('explosion', {
        at: this.shade.position,
        vol: 0.8,
        rate: 0.5,
        range: 120,
      });
      const near = Math.hypot(g.player.pos.x - x, g.player.pos.z - z);
      g.fx.shake = Math.max(g.fx.shake, 1.6 * Math.max(0, 1 - near / 60));
      for (const h of [g.player, g.partner])
        if (
          !h.vehicle &&
          !h.down &&
          Math.hypot(h.pos.x - x, h.pos.z - z) < WIDE
        )
          h.hurt(Math.min(38, Math.max(0, h.health - 12)));
      for (const v of g.vehicles.list)
        if (!v.dead && !v.spec.air && Math.hypot(v.s.x - x, v.s.z - z) < WIDE) {
          g.vehicles.damage(v, Math.min(v.health * 0.3, 90));
          v.s.vx *= 0.2;
          v.s.vz *= 0.2;
        }
      for (const a of [...g.aliens.list])
        if (
          a.alive &&
          !a.spec.boss &&
          Math.hypot(a.pos.x - x, a.pos.z - z) < WIDE
        )
          g.aliens.damage(a, 160, Source.None);
    }
    if (gone) {
      this.sag = -1;
      this.drop.visible = this.shade.visible = false;
      this.next = EVERY[0] + Math.random() * (EVERY[1] - EVERY[0]);
    }
  }
  /** Calls the sky down on a place now. For tests. */
  call() {
    this.next = 0;
  }
}
