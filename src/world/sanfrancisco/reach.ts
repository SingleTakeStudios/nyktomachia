import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import {clamp, damp, smoothstep} from '../../core/math.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';
import {SPAN} from '../../story/missions.sanfrancisco.ts';
import {LONG, RINGS} from './layout.ts';

/** How much of every metre a long street keeps for itself, and how much the bridge does. */
const KEEPS = 0.58,
  BRIDGE = 0.96,
  WIDE = 4.6,
  SKIN = `varying vec2 q; uniform float t; void main() { float r = length(q), a = atan(q.y, q.x); float w = sin(a * 5. + r * 14. - t * 4.) * .5 + .5; vec3 c = mix(vec3(1., .42, .14), vec3(.35, .9, 1.), w); gl_FragColor = vec4(c * (.35 + r * r * 1.2), (.25 + .55 * r * r) * smoothstep(1., .96, r)); }`;
interface Ring {
  x: number;
  z: number;
  y: number;
  yaw: number;
  twin: number;
  name: string;
}
/** The ship over San Francisco takes distance. Some streets have become longer than they look, and others touch that lie miles apart: a ring stands where they do. */
export class Reach implements CityEffect {
  /** 1 the street is as long as it can get. */
  long = 0;
  private game: Game;
  private lx = 0;
  private lz = 0;
  private rings: Ring[] = [];
  private group = new THREE.Group();
  private time = {value: 0};
  private rest = 0;
  private told = false;
  private said = 0;
  private side: number[] = [];
  constructor(game: Game) {
    this.game = game;
    const skin = new THREE.ShaderMaterial({
        uniforms: {t: this.time},
        vertexShader:
          'varying vec2 q; void main() { q = position.xy / 4.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: SKIN,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
      rim = new THREE.MeshStandardMaterial({
        color: 0x2a2f38,
        metalness: 0.7,
        roughness: 0.3,
        emissive: 0xff7a30,
        emissiveIntensity: 0.9,
      }),
      disc = new THREE.CircleGeometry(WIDE, 48),
      hoop = new THREE.TorusGeometry(WIDE, 0.16, 10, 64);
    for (const [name, ...ends] of RINGS)
      for (const [x, z] of ends) {
        const r = game.world.roads.nearestPoint(x, z),
          y = game.world.collision.ground(r.x, r.z),
          g = new THREE.Group(),
          i = this.rings.length;
        this.rings.push({x: r.x, z: r.z, y, yaw: r.yaw, twin: i ^ 1, name});
        g.add(new THREE.Mesh(disc, skin), new THREE.Mesh(hoop, rim));
        g.position.set(r.x, y + WIDE * 0.72, r.z);
        g.rotation.y = r.yaw;
        this.group.add(g);
        this.side.push(0);
      }
    game.scene.add(this.group);
  }
  get on() {
    const g = this.game;
    return !!g.scenes?.ship.visible && (g.missions?.index ?? 0) < WAR.over;
  }
  /** The bridge has no end until the spires are down. */
  private get endless() {
    const m = this.game.missions,
      k = m.index;
    return (
      k < 1 ||
      (k === 1 &&
        m.step <
          m.mission!.steps.findIndex(s => s.do === 'goto' && s.at === SPAN))
    );
  }
  /** What a hundred metres ahead look like from here. */
  get far() {
    return 1 + this.long * 6;
  }
  settle() {
    this.long = 0;
    this.rest = 1;
    this.lx = this.game.player.pos.x;
    this.lz = this.game.player.pos.z;
    this.side.fill(0);
  }
  private want(x: number, z: number, y: number) {
    if (!this.on) return 0;
    let k = 0;
    for (const [a, b, r] of LONG)
      k = Math.max(k, 1 - smoothstep(0.6, 1, Math.hypot(x - a, z - b) / r));
    if (z < -760 && y > 40 && Math.abs(x + 2320) < 160 && this.endless)
      k = Math.max(k, smoothstep(-760, -1000, z) * (BRIDGE / KEEPS));
    return k;
  }
  /** Takes back a part of every step, before the camera sees it. */
  pull() {
    const g = this.game,
      p = g.player,
      v = p.vehicle,
      x = v ? v.s.x : p.pos.x,
      z = v ? v.s.z : p.pos.z,
      dx = x - this.lx,
      dz = z - this.lz;
    this.lx = x;
    this.lz = z;
    if (
      !this.on ||
      g.cinematic ||
      g.air.flying ||
      g.world.deck ||
      p.canopy ||
      p.down ||
      !this.long ||
      Math.hypot(dx, dz) > 4 ||
      v?.spec.air
    )
      return;
    const k = Math.min(BRIDGE, this.long * KEEPS);
    if (v) {
      v.s.x -= dx * k;
      v.s.z -= dz * k;
      v.s.y = damp(
        v.s.y,
        g.world.height(v.s.x, v.s.z),
        v.s.grounded ? 20 : 0,
        1 / 60,
      );
      v.sync(0);
    } else {
      p.pos.x -= dx * k;
      p.pos.z -= dz * k;
      if (p.grounded) p.pos.y = g.world.collision.perch(p.pos.x, p.pos.z);
    }
    this.lx = v ? v.s.x : p.pos.x;
    this.lz = v ? v.s.z : p.pos.z;
  }
  update(dt: number) {
    const g = this.game,
      p = g.player.pos,
      on = this.on,
      fly = g.air.flying || !!g.world.deck;
    this.group.visible = on;
    this.time.value += dt;
    const want = fly || g.cinematic ? 0 : this.want(p.x, p.z, p.y);
    this.long = damp(this.long, want, 1.8, dt);
    if (this.long < 0.01 && !want) this.long = 0;
    g.cam.wide = clamp(this.long, 0, 1.25) * 30;
    if (!on || g.cinematic || fly) return;
    this.rest = Math.max(0, this.rest - dt);
    this.said = Math.max(0, this.said - dt);
    if (want > 0.5 && !this.said) {
      this.said = 40;
      g.audio.play('alien_call', {vol: 0.35, rate: 0.6});
      g.hud.toast(
        t(
          want > 1.2 ? 'The bridge has no end' : 'The street is getting longer',
        ),
        'bad',
      );
      if (!this.told) {
        this.told = true;
        g.hud.hint(
          t(
            'Some streets have grown longer than they look. A ring joins two streets that lie far apart: go through one.',
          ),
        );
      }
    }
    this.rings.forEach((r, i) => {
      const dx = p.x - r.x,
        dz = p.z - r.z,
        S = Math.sin(r.yaw),
        C = Math.cos(r.yaw),
        ahead = dx * S + dz * C,
        off = Math.abs(dx * C - dz * S),
        was = this.side[i]!,
        now = Math.hypot(dx, dz) < 14 && off < WIDE ? Math.sign(ahead) || 1 : 0;
      this.side[i] = now;
      if (was && now && was !== now && !this.rest && Math.abs(p.y - r.y) < 5)
        this.through(i, now);
    });
  }
  /** In at one ring and out at the other, as fast as before. */
  private through(i: number, way: number) {
    const g = this.game,
      a = this.rings[i]!,
      b = this.rings[a.twin]!,
      v = g.player.vehicle,
      turn = b.yaw - a.yaw,
      S = Math.sin(b.yaw) * way,
      C = Math.cos(b.yaw) * way,
      x = b.x + S * 5,
      z = b.z + C * 5,
      near = g.partner.pos.distanceTo(g.player.pos) < 60;
    this.rest = 1.2;
    if (v) {
      const s = v.s,
        c = Math.cos(turn),
        k = Math.sin(turn),
        vx = s.vx * c + s.vz * k,
        vz = s.vz * c - s.vx * k;
      Object.assign(s, {
        x,
        z,
        y: g.world.collision.ground(x, z) + 0.05,
        yaw: s.yaw + turn,
        vx,
        vz,
      });
      v.sync(0);
      if (g.partner.vehicle !== v && near)
        g.partner.teleport(x - S * 9, z - C * 9, b.yaw);
    } else {
      g.player.teleport(x, z, g.player.yaw + turn);
      if (near && !g.partner.vehicle)
        g.partner.teleport(x - C * 1.6, z + S * 1.6, g.player.yaw);
    }
    g.cam.yaw += turn;
    g.cam.snap();
    this.lx = x;
    this.lz = z;
    this.side.fill(0);
    this.long = 0;
    g.audio.play('ui_ok');
    g.fx.shake = Math.max(g.fx.shake, 0.5);
    g.hud.toast(t(b.name), 'good');
  }
}
