import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import {clamp, damp} from '../../core/math.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';
import {BEARINGS} from './layout.ts';

/** Seconds a bearing holds, and how long one has to look for it. */
const HOLD = 38,
  LOOK = 0.9,
  F = new THREE.Vector3();
/** The ship over Sydney takes direction. The map and the arrow turn away from the truth, and further with every minute. Only things that never move can be trusted: whoever looks straight at the bridge or the sails knows for a while where north is. */
export class Compass implements CityEffect {
  /** How far the map and the arrow lie, in radians. */
  off = 0;
  /** Seconds the last bearing still holds. */ sure = 0;
  /** 0 to 1 while somebody looks at a landmark. */ aim = 0;
  private game: Game;
  private t = Math.random() * 90;
  private told = false;
  private at = '';
  readonly group = new THREE.Group();
  constructor(game: Game) {
    this.game = game;
    const ray = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(1.6, 1.6, 260, 14, 1, true).translate(
          0,
          130,
          0,
        ),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(1.8, 1.25, 0.5),
          transparent: true,
          opacity: 0.13,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          fog: false,
        }),
        BEARINGS.length,
      ),
      m = new THREE.Matrix4();
    BEARINGS.forEach((b, i) =>
      ray.setMatrixAt(i, m.setPosition(b.x, b.y, b.z)),
    );
    ray.frustumCulled = false;
    this.group.add(ray);
    game.scene.add(this.group);
  }
  get on() {
    const g = this.game;
    return (
      !!g.scenes?.ship.visible &&
      !g.world.deck &&
      (g.missions?.index ?? 0) < WAR.over
    );
  }
  settle() {
    this.off = 0;
    this.sure = 12;
    this.aim = 0;
  }
  /** The landmark in the middle of the picture, if nothing hides it. */
  sight(): string | null {
    const g = this.game,
      e = g.camera.position;
    g.camera.getWorldDirection(F);
    let best: string | null = null,
      close = 0.9945;
    for (const b of BEARINGS) {
      const dx = b.x - e.x,
        dy = b.y - e.y,
        dz = b.z - e.z,
        d = Math.hypot(dx, dy, dz),
        flat = Math.hypot(dx, dz),
        c =
          d < 260
            ? (dx * F.x + dz * F.z) / (flat * Math.hypot(F.x, F.z) || 1)
            : (dx * F.x + dy * F.y + dz * F.z) / d;
      if (c < close) continue;
      const k = Math.max(0.02, 1 - b.r / d);
      if (
        g.world.collision.clear(
          e.x,
          e.y,
          e.z,
          e.x + dx * k,
          e.y + dy * k,
          e.z + dz * k,
        )
      ) {
        close = c;
        best = b.name;
      }
    }
    return best;
  }
  update(dt: number) {
    const g = this.game,
      on = this.on;
    this.group.visible = on;
    if (g.cinematic) return;
    this.t += dt;
    if (!on) {
      this.off = damp(this.off, 0, 2, dt);
      return;
    }
    this.sure = Math.max(0, this.sure - dt);
    const seen = this.sight();
    if (seen && seen === this.at) this.aim = Math.min(1, this.aim + dt / LOOK);
    else this.aim = 0;
    this.at = seen ?? '';
    if (this.aim >= 1 && this.sure < HOLD - 6) {
      this.sure = HOLD;
      this.aim = 0;
      g.audio.play('ui_ok');
      g.hud.toast(t('Bearing on {place}', {place: t(seen!)}), 'good');
    }
    const lie =
        (Math.sin(this.t * 0.043) + Math.sin(this.t * 0.019 + 2) * 0.8) * 2.1,
      want =
        this.sure > 0
          ? 0
          : Math.abs(lie) < 0.7
            ? Math.sign(lie || 1) * 0.7
            : lie;
    this.off = damp(this.off, want, this.sure > 0 ? 3.5 : 0.35, dt);
    if (this.sure > 0) this.told = false;
    else if (!this.told && Math.abs(this.off) > 0.6) {
      this.told = true;
      g.hud.hint(
        t(
          'The map lies. Look straight at the bridge, the Opera House or a tower until you have a bearing.',
        ),
      );
    }
  }
  /** Where the arrow says a place is. */
  lie(p: {x: number; z: number}): {x: number; z: number} {
    const o = this.game.player.pos,
      dx = p.x - o.x,
      dz = p.z - o.z,
      k = clamp(this.off, -Math.PI, Math.PI),
      c = Math.cos(k),
      s = Math.sin(k);
    return {x: o.x + dx * c - dz * s, z: o.z + dx * s + dz * c};
  }
}
