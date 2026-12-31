import {AlienKind, ShotKind, Source, WeaponId} from '../core/enums.ts';
import * as THREE from 'three';
import type {Game} from '../game.ts';
import type {Shooter} from '../entities/foe.ts';
import type {Hero} from '../entities/hero.ts';
import {WEAPONS, type WeaponSpec} from './weapons.ts';

interface Shot {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  kind: ShotKind;
  dmg: number;
  blast: number;
  mesh: THREE.Object3D;
  byPlayer: boolean;
}
const plasmaGeo = new THREE.SphereGeometry(1, 8, 6),
  plasmaMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xc060ff).multiplyScalar(5),
  }),
  shellMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xff9040).multiplyScalar(3),
  });

/** Resolves every bullet, bolt, grenade and blast. */
export class Combat {
  private shots: Shot[] = [];
  private game: Game;
  constructor(game: Game) {
    this.game = game;
  }

  shoot(
    who: Shooter,
    w: WeaponSpec,
    from: THREE.Vector3,
    dir: THREE.Vector3,
    dmgScale = 1,
  ) {
    const g = this.game,
      mine = who === g.player,
      by: Source = mine
        ? Source.Player
        : who === g.partner
          ? Source.Partner
          : Source.Ally,
      muzzle = who.rig.muzzle(new THREE.Vector3());
    who.rig.recoil(w.pellets > 1 || w.id === WeaponId.Launcher ? 1.3 : 0.55);
    g.audio.play(w.sound, {
      at: mine ? undefined : from,
      vol: mine ? 0.75 : 0.5,
      gap: 0.04,
    });
    g.fx.muzzle(muzzle, dir, w.color);
    if (by !== 'ally')
      g.events.emit('shotFired', {
        pos: from,
        loud: w.id === WeaponId.Launcher ? 4 : w.id === 'shotgun' ? 2 : 1,
        by,
      });
    if (w.id === WeaponId.Launcher) {
      this.launch(
        ShotKind.Shell,
        muzzle,
        dir
          .clone()
          .multiplyScalar(46)
          .add(new THREE.Vector3(0, 2.5, 0)),
        w.damage,
        7,
        mine,
      );
      return;
    }
    const spread = w.spread * (who.aiming ? 0.55 : 1.4);
    let hitAny = false,
      killed = false;
    for (let i = 0; i < w.pellets; i++) {
      const d = dir.clone();
      if (i || w.pellets === 1) {
        d.x += (Math.random() - 0.5) * spread * 2;
        d.y += (Math.random() - 0.5) * spread * 2;
        d.z += (Math.random() - 0.5) * spread * 2;
        d.normalize();
      }
      const wall = g.world.collision.raycast(
        from.x,
        from.y,
        from.z,
        d.x,
        d.y,
        d.z,
        w.range,
      );
      let t = wall?.t ?? w.range,
        act: (() => void) | null = null;
      for (const a of g.aliens.list) {
        if (!a.alive) continue;
        const h = a.hitTest(from, d, t);
        if (h) {
          t = h.t;
          act = () => {
            const before = a.alive;
            g.aliens.damage(a, w.damage * dmgScale * (h.weak ? 1.8 : 1), by);
            g.fx.gore(
              from.clone().addScaledVector(d, h.t),
              a.kind === AlienKind.Grunt ||
                a.kind === AlienKind.Brute ||
                a.kind === AlienKind.Stalker
                ? 0x7dff5a
                : 0x60e8ff,
            );
            hitAny = true;
            killed ||= before && !a.alive;
          };
        }
      }
      for (const s of g.aliens.structures) {
        const h = cylinder(from, d, s.pos, s.radius, s.height, t);
        if (h !== null) {
          t = h;
          act = () => {
            g.aliens.damageStructure(s, w.damage * dmgScale);
            g.fx.gore(from.clone().addScaledVector(d, h), 0xb04dff);
            hitAny = true;
          };
        }
      }
      for (const v of g.vehicles.list) {
        if (v === who.vehicle) continue;
        const h = cylinder(
          from,
          d,
          v.root.position,
          v.spec.width * 0.62,
          v.spec.height,
          t,
        );
        if (h !== null) {
          t = h;
          act = () => {
            g.vehicles.damage(v, w.damage * 0.35 * dmgScale);
            g.fx.impact(from.clone().addScaledVector(d, h), true);
          };
        }
      }
      const end = from.clone().addScaledVector(d, t);
      if (act) act();
      else if (wall) g.fx.impact(end, wall.kind === 'solid');
      if (i < 4)
        g.fx.tracer(
          muzzle,
          end,
          w.color,
          w.id === WeaponId.Arc ? 0.06 : 0.02,
          w.id === WeaponId.Arc ? 0.12 : 0.05,
        );
      if (w.id === WeaponId.Arc && hitAny) this.chain(end, by);
    }
    if (mine && hitAny) {
      g.hud.hitmarker(killed);
      g.audio.play('hit', {vol: 0.5, rate: killed ? 0.7 : 1.2});
    }
  }
  /** Arc Caster: lightning jumps to one more target. */
  private chain(p: THREE.Vector3, by: Source) {
    const g = this.game,
      q = new THREE.Vector3();
    for (const a of g.aliens.list)
      if (a.alive && a.aimPoint(q).distanceTo(p) > 1.5 && q.distanceTo(p) < 9) {
        g.fx.tracer(p, q, 0x3df5e6, 0.05, 0.12);
        g.aliens.damage(a, 16, by);
        return;
      }
  }

  throwGrenade(who: Hero, dir: THREE.Vector3) {
    const from = who.eye().addScaledVector(dir, 0.6);
    this.launch(
      ShotKind.Grenade,
      from,
      dir
        .clone()
        .multiplyScalar(17)
        .add(new THREE.Vector3(0, 5, 0)),
      160,
      8,
      who === this.game.player,
    );
    this.game.audio.play('throw');
  }
  plasma(
    from: THREE.Vector3,
    vel: THREE.Vector3,
    dmg: number,
    size: number,
    blast: number,
  ) {
    const m = new THREE.Mesh(plasmaGeo, plasmaMat);
    m.scale.set(size, size, size * 3);
    m.position.copy(from);
    m.lookAt(from.clone().add(vel));
    this.game.scene.add(m);
    this.shots.push({
      pos: from,
      vel,
      life: 3.5,
      kind: ShotKind.Plasma,
      dmg,
      blast,
      mesh: m,
      byPlayer: false,
    });
    this.game.audio.play('plasma', {
      at: from,
      vol: 0.6,
      rate: size > 0.3 ? 0.6 : 1,
      gap: 0.06,
    });
  }
  private launch(
    kind: ShotKind.Grenade | ShotKind.Shell,
    from: THREE.Vector3,
    vel: THREE.Vector3,
    dmg: number,
    blast: number,
    byPlayer: boolean,
  ) {
    const m =
      kind === ShotKind.Grenade
        ? this.game.assets.model('grenade')
        : new THREE.Mesh(plasmaGeo, shellMat);
    if (kind === ShotKind.Shell) m.scale.setScalar(0.12);
    m.position.copy(from);
    this.game.scene.add(m);
    this.shots.push({
      pos: from.clone(),
      vel,
      life: kind === ShotKind.Grenade ? 2.1 : 5,
      kind,
      dmg,
      blast,
      mesh: m,
      byPlayer,
    });
  }

  explode(
    p: THREE.Vector3,
    r: number,
    dmg: number,
    byPlayer: boolean,
    alien = false,
  ) {
    const g = this.game;
    g.fx.explosion(p, r, alien);
    g.audio.play('explosion', {at: p, range: 420, vol: 1.1, gap: 0.05});
    g.events.emit('explosion', {pos: p, radius: r});
    if (!dmg) return;
    const fall = (q: THREE.Vector3, extra = 0) => {
        const d = Math.max(0, q.distanceTo(p) - extra);
        return d < r ? 1 - (d / r) ** 1.5 : 0;
      },
      q = new THREE.Vector3();
    let hit = false;
    for (const a of [...g.aliens.list])
      if (a.alive) {
        const f = fall(a.aimPoint(q), a.spec.radius);
        if (f) {
          g.aliens.damage(a, dmg * f, byPlayer ? Source.Player : Source.None);
          hit = true;
        }
      }
    for (const s of [...g.aliens.structures]) {
      const f = fall(q.copy(s.pos).setY(p.y), s.radius);
      if (f) {
        g.aliens.damageStructure(s, dmg * f * 1.6);
        hit = true;
      }
    }
    for (const v of g.vehicles.list) {
      const f = fall(v.root.position, 1);
      if (f) {
        g.vehicles.damage(v, dmg * f * 0.9);
        v.lane = null;
        v.settle = 0;
        const d = q.copy(v.root.position).sub(p).setY(0).normalize();
        v.s.vx += (d.x * f * 9) / v.spec.mass;
        v.s.vz += (d.z * f * 9) / v.spec.mass;
        v.s.vy += (f * 6) / v.spec.mass;
        v.s.grounded = false;
      }
    }
    for (const h of [g.player, g.partner]) {
      const f = fall(h.eye(q));
      if (f && !h.vehicle) h.hurt(dmg * f * (byPlayer ? 0.35 : 0.5));
    }
    for (const d of g.npcs()) {
      const f = fall(d.pos);
      if (f && !d.down) {
        const k = q.copy(d.pos).sub(p).setY(0).normalize();
        d.knock(k.x * 8, k.z * 8, 4);
      }
    }
    if (hit && byPlayer) g.hud.hitmarker(false);
  }

  update(dt: number) {
    const g = this.game,
      q = new THREE.Vector3();
    const real = dt;
    this.shots = this.shots.filter(s => {
      const dt = real * g.still.rate(s.pos.x, s.pos.y, s.pos.z);
      s.life -= dt;
      const step = s.vel.length() * dt,
        d = q.copy(s.vel).normalize().clone();
      let boom = s.life <= 0,
        gone = boom;
      if (s.kind !== 'plasma') s.vel.y -= 13 * dt;
      const wall = g.world.collision.raycast(
        s.pos.x,
        s.pos.y,
        s.pos.z,
        d.x,
        d.y,
        d.z,
        step + 0.05,
      );
      if (s.kind === 'plasma') {
        for (const h of g.foes()) {
          if (
            h.down ||
            Math.abs(h.pos.x - s.pos.x) > step + 6 ||
            Math.abs(h.pos.z - s.pos.z) > step + 6
          )
            continue;
          const v = h.vehicle,
            c = v
              ? q.copy(v.root.position).setY(v.s.y + 0.8)
              : h.eye(q).setY(q.y - 0.5),
            t = clampT(s.pos, d, c, step),
            near = s.pos.clone().addScaledVector(d, t).distanceTo(c);
          if (near < (v ? v.spec.width * 0.75 : 0.62)) {
            if (v) {
              g.vehicles.damage(v, s.dmg * 1.1);
              h.hurt(s.dmg * (v.spec.bike ? 0.7 : 0.3));
            } else h.hurt(s.dmg);
            g.fx.burst(s.pos, 8, 4, {
              life: 0.3,
              s0: 0.2,
              s1: 0.02,
              color: 0xc060ff,
              power: 4,
            });
            gone = true;
            boom = s.blast > 0;
            break;
          }
        }
        if (wall && !gone) {
          g.fx.burst(s.pos.clone().addScaledVector(d, wall.t), 6, 3, {
            life: 0.3,
            s0: 0.18,
            s1: 0.02,
            color: 0xc060ff,
            power: 4,
          });
          gone = true;
          boom = s.blast > 0;
        }
        if (boom && s.blast)
          this.explode(s.pos.clone(), s.blast, s.dmg, false, true);
      } else if (s.kind === ShotKind.Shell) {
        const direct =
          g.aliens.list.some(a => a.alive && a.hitTest(s.pos, d, step + 0.3)) ||
          g.aliens.structures.some(
            t =>
              cylinder(s.pos, d, t.pos, t.radius, t.height, step + 0.3) !==
              null,
          );
        if (wall || direct || boom) {
          this.explode(s.pos.clone(), s.blast, s.dmg, s.byPlayer);
          gone = true;
        } else
          g.fx.emit(s.pos, new THREE.Vector3(0, 0.4, 0), {
            life: 0.6,
            s0: 0.15,
            s1: 0.5,
            color: 0x888888,
            solid: 0.3,
            power: 0.4,
          });
      } else if (gone) this.explode(s.pos.clone(), s.blast, s.dmg, s.byPlayer);
      else if (wall) {
        if (wall.kind === 'ground') {
          s.vel.y = Math.abs(s.vel.y) * 0.35;
          s.vel.x *= 0.6;
          s.vel.z *= 0.6;
        } else {
          s.vel.x *= -0.4;
          s.vel.z *= -0.4;
        }
      }
      if (!gone) {
        s.pos.addScaledVector(s.vel, dt);
        if (s.kind === ShotKind.Grenade) {
          const y = g.world.height(s.pos.x, s.pos.z) + 0.08;
          if (s.pos.y < y) s.pos.y = y;
          s.mesh.rotation.x += dt * 9;
        }
        s.mesh.position.copy(s.pos);
        return true;
      }
      s.mesh.removeFromParent();
      return false;
    });
  }
  clear() {
    for (const s of this.shots) s.mesh.removeFromParent();
    this.shots = [];
  }
  readonly specs = WEAPONS;
}
const clampT = (
  o: THREE.Vector3,
  d: THREE.Vector3,
  c: THREE.Vector3,
  max: number,
) =>
  Math.min(
    Math.max((c.x - o.x) * d.x + (c.y - o.y) * d.y + (c.z - o.z) * d.z, 0),
    max,
  );
function cylinder(
  o: THREE.Vector3,
  d: THREE.Vector3,
  c: THREE.Vector3,
  r: number,
  h: number,
  max: number,
): number | null {
  const hl = d.x * d.x + d.z * d.z || 1e-6,
    t = ((c.x - o.x) * d.x + (c.z - o.z) * d.z) / hl,
    mx = o.x + d.x * t - c.x,
    mz = o.z + d.z * t - c.z,
    m2 = mx * mx + mz * mz;
  if (m2 > r * r) return null;
  const te = Math.max(0, t - Math.sqrt((r * r - m2) / hl)),
    y = o.y + d.y * te - c.y;
  return t > 0 && te < max && y > -0.3 && y < h ? te : null;
}
