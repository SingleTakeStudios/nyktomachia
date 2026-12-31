import {Action} from '../../core/enums.ts';
import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import {damp} from '../../core/math.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';
import {KITES} from './layout.ts';

const LIFT = 38,
  SOAR = 3,
  GLIDE = 19,
  SINK = -4.4,
  REACH = 2.6;
/** The ship over Cape Town takes the wind. No jet starts, no gull flies, smoke stands still. Thandi has tied down what was left of it with her kites: whoever takes hold of one goes up, and glides. */
export class Calm implements CityEffect {
  private game: Game;
  private up = 0;
  private ride = false;
  private told = false;
  private time = 0;
  private kites: THREE.Group[] = [];
  private gusts: THREE.Mesh[] = [];
  constructor(game: Game) {
    this.game = game;
    const w = game.world;
    KITES.forEach(([x, z], i) => {
      const k = kite(i),
        y = w.height(x, z);
      k.position.set(x, y, z);
      game.scene.add(k);
      this.kites.push(k);
      const g = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 1.1, 36, 20, 1, true).translate(
          0,
          18,
          0,
        ),
        new THREE.MeshBasicMaterial({
          color: 0xbfe8ff,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      g.position.set(x, y, z);
      game.scene.add(g);
      this.gusts.push(g);
    });
  }
  /** Not a breath of air: it comes back with the second mission. */
  get on() {
    const g = this.game;
    return !!g.scenes?.ship.visible && (g.missions?.index ?? 0) < WAR.beam;
  }
  /** Riding a gust, or gliding down from it. */
  get aloft() {
    return this.ride;
  }
  settle() {
    this.ride = false;
    this.up = 0;
  }
  private at(): readonly [number, number] | undefined {
    const p = this.game.player.pos;
    return KITES.find(k => Math.hypot(k[0] - p.x, k[1] - p.z) < REACH);
  }
  /** Takes hold of the line. */
  launch() {
    const g = this.game,
      p = g.player;
    if (this.ride || p.vehicle || p.down || !p.grounded) return false;
    this.ride = true;
    this.up = SOAR;
    g.audio.play('throw', {rate: 0.45, vol: 1});
    g.audio.play('launcher', {rate: 0.4, vol: 0.4});
    g.fx.shake = 0.4;
    if (!g.partner.down && !g.partner.vehicle)
      g.partner.teleport(p.pos.x + 1.6, p.pos.z + 0.6, p.yaw);
    return true;
  }
  update(dt: number) {
    this.time += dt;
    const g = this.game,
      both = [g.player, g.partner],
      still = this.on;
    this.kites.forEach((k, i) => {
      const s = k.children[0]!,
        a = still ? 0.25 : 1;
      s.position.set(
        Math.sin(this.time * 0.9 + i) * 2.2 * a,
        34 + Math.sin(this.time * 1.7 + i * 2) * 1.2 * a,
        Math.cos(this.time * 0.6 + i) * 2 * a,
      );
      s.rotation.z = Math.sin(this.time * 1.3 + i) * 0.3 * a;
      const o = this.gusts[i]!;
      o.rotation.y = this.time * 2.4;
      o.scale.x = o.scale.z = 1 + Math.sin(this.time * 3 + i) * 0.12;
    });
    if (g.cinematic || g.air.flying || g.world.deck) {
      if (this.ride) this.settle();
      return;
    }
    if (!this.ride) {
      if (g.player.vehicle || g.player.down || !this.at()) return;
      g.prompt = t('[E] Take hold of the kite');
      if (!this.told) {
        this.told = true;
        g.hud.hint(
          t(
            'The last wind of the city is tied to these kites. It throws you up, and you glide where you look.',
          ),
        );
      }
      if (g.input.pressed(Action.Use)) this.launch();
      return;
    }
    const s = Math.sin(g.cam.yaw),
      c = Math.cos(g.cam.yaw);
    if (this.up > 0) {
      this.up -= dt;
      for (const h of both)
        if (!h.down && !h.vehicle) {
          h.vel.y = LIFT * Math.min(1, 0.35 + this.up / SOAR);
          h.grounded = false;
          h.pos.x += s * 5 * dt;
          h.pos.z += c * 5 * dt;
          if (this.up <= 0) h.canopy = true;
        }
      return;
    }
    both.forEach((h, i) => {
      if (!h.canopy) return;
      h.vel.y = damp(h.vel.y, SINK, 3, dt);
      const k = i ? Math.min(1, 1.4 * dt) : 0;
      h.pos.x += s * GLIDE * dt;
      h.pos.z += c * GLIDE * dt;
      if (i) {
        h.pos.x += (g.player.pos.x + 4 - h.pos.x) * k;
        h.pos.z += (g.player.pos.z + 2 - h.pos.z) * k;
      }
      h.yaw = g.cam.yaw;
    });
    if (!both.some(h => h.canopy)) {
      this.ride = false;
      const p = g.player.pos;
      if (
        g.world.height(p.x, p.z) < 1.2 ||
        g.world.collision.indoors(p.x, p.z)
      ) {
        const r = g.world.roads.nearestPoint(p.x, p.z);
        g.placeCouple(r.x, r.z, r.yaw);
      } else if (g.partner.pos.distanceTo(g.player.pos) > 12)
        g.partner.teleport(p.x + 1.6, p.z + 0.8, g.player.yaw);
      const v = g.vehicles.byTag('van');
      if (!v || Math.hypot(v.s.x - p.x, v.s.z - p.z) > 90) g.callVehicle('van');
    }
  }
}
const SILK = [0xf2546a, 0xffb52e, 0x3fc1c9, 0x9fd14a, 0xf59a3c, 0x9a7bd0];
/** A diamond of silk, a tail with bows, and a line to a sandbag. */
export function kite(i: number, line = true): THREE.Group {
  const g = new THREE.Group(),
    s = new THREE.Group(),
    g1 = new THREE.BufferGeometry();
  g1.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0, 2.2, 0, -1.6, 0.5, 0, 0, 0.5, 0.3, 0, 2.2, 0, 0, 0.5, 0.3, 1.6, 0.5,
        0, -1.6, 0.5, 0, 0, -2.4, 0, 0, 0.5, 0.3, 1.6, 0.5, 0, 0, 0.5, 0.3, 0,
        -2.4, 0,
      ],
      3,
    ),
  );
  g1.computeVertexNormals();
  s.add(
    new THREE.Mesh(
      g1,
      new THREE.MeshStandardMaterial({
        color: SILK[i % 6]!,
        side: THREE.DoubleSide,
        roughness: 0.6,
        emissive: SILK[i % 6]!,
        emissiveIntensity: 0.25,
      }),
    ),
  );
  for (let k = 0; k < 6; k++) {
    const b = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.5, 4),
      new THREE.MeshStandardMaterial({
        color: SILK[(i + k + 1) % 6]!,
        roughness: 0.7,
      }),
    );
    b.position.set(Math.sin(k * 0.9) * 0.4, -3.1 - k * 0.8, 0);
    b.rotation.z = k % 2 ? 1.6 : -1.6;
    s.add(b);
  }
  s.position.y = 34;
  g.add(s);
  if (line) {
    const l = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 32, 4).translate(0, 16, 0),
        new THREE.MeshBasicMaterial({color: 0xf4efe0}),
      ),
      b = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 8)
          .scale(1, 0.7, 1)
          .translate(0, 0.25, 0),
        new THREE.MeshStandardMaterial({color: 0xb99a66, roughness: 0.9}),
      );
    g.add(l, b);
  }
  return g;
}
