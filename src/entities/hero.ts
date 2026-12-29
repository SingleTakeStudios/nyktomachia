import * as THREE from 'three';
import { CITY, HEROES, type HeroId } from '../config.ts';
import { clamp, damp, dampAngle, wrapAngle } from '../core/math.ts';
import type { Game } from '../game.ts';
import { t } from '../i18n/i18n.ts';
import type { WeaponSpec } from '../combat/weapons.ts';
import type { Foe, Shooter } from './foe.ts';
import { Human, gunVisual } from './human.ts';
import type { Vehicle } from './vehicles.ts';

/** What a brain (human or AI) wants a hero to do this frame. */
export interface Intent { mx: number; mz: number; run: boolean; jump: boolean; roll: boolean; aim: boolean; aimYaw: number; aimPitch: number }
export const idleIntent = (): Intent => ({ mx: 0, mz: 0, run: false, jump: false, roll: false, aim: false, aimYaw: 0, aimPitch: 0 });

/** One half of the couple. Both heroes run the same body; only the brain feeding `step` differs. */
export class Hero implements Foe, Shooter {
  readonly pos = new THREE.Vector3(); readonly vel = new THREE.Vector3(); readonly id: HeroId; rig: Human;
  yaw = 0; health = 100; maxHealth = 100; armor = 0; grounded = true; aiming = false; vehicle: Vehicle | null = null; seat: 'driver' | 'passenger' = 'driver';
  down = false; downTime = 0; rolling = 0; sinceHurt = 99; private seenIdle = 0; private gunId = ''; private game: Game; private army = false;

  constructor(game: Game, id: HeroId) {
    this.game = game; this.id = id;
    this.rig = this.body();
  }
  /** Bailed out: falls free, then under a parachute for the last stretch. */
  canopy = false; private chute: THREE.Object3D | null = null;
  private descend(dt: number, ground: number) {
    if (!this.canopy) return; const up = this.pos.y - ground, open = up < 130; this.vel.y = open ? damp(this.vel.y, -7, 2.4, dt) : Math.max(this.vel.y, -62 - Math.max(0, up - 500) * 0.08); // a long way down goes faster
    if (open && !this.chute) { this.chute = new THREE.Mesh(CHUTE, CHUTE_SKIN); this.rig.root.add(this.chute); this.game.audio.play('throw', { rate: 0.5 }); }
    if (this.grounded || this.down) { this.canopy = false; this.chute?.removeFromParent(); this.chute = null; }
  }
  private body() { const h = HEROES[this.id], r = new Human(this.game.assets, this.army ? h.army : h.model, h.sex); r.cue = n => this.game.audio.play(n, { at: this.pos, vol: 0.8, range: 30 }); r.footfall = force => { if (this.grounded && !this.vehicle && !this.down && Math.hypot(this.vel.x, this.vel.z) > 0.4) this.game.steps.fall(this.pos, { force, near: true, gear: this.army }); }; this.game.scene.add(r.root); return r; }
  /** Changes between the courier outfit and the army uniform. */
  dress(army: boolean) { if (army === this.army) return; this.army = army; this.rig.dispose(); this.rig = this.body(); this.gunId = ''; this.sync(); }
  get uniformed() { return this.army; }
  get name() { return t(HEROES[this.id].name); }
  /** Drivers keep both hands on the wheel; only the passenger shoots. */
  get driving() { return this.vehicle !== null && this.seat === 'driver'; }
  get inVehicle() { return this.vehicle !== null; }
  eye(out = new THREE.Vector3()) { return out.copy(this.rig.root.position).setY(this.rig.root.position.y + (this.vehicle ? 1.1 : 1.45)); }
  teleport(x: number, z: number, yaw = this.yaw) { this.leaveSeat(); this.canopy = false; this.chute?.removeFromParent(); this.chute = null; this.pos.set(x, this.game.world.height(x, z), z); this.vel.set(0, 0, 0); this.yaw = yaw; this.sync(); }

  equip(spec: WeaponSpec | null) {
    const id = spec?.id ?? '';
    if (id === this.gunId) return;
    this.gunId = id;
    if (!spec) { this.rig.setGun(null); return; }
    this.rig.setGun(gunVisual(this.game.assets, spec));
  }

  hurt(amount: number) {
    if (this.vehicle && (this.vehicle.spec.air || this.vehicle.guard > 0)) return; // the jet takes the hits; nitro lets none through
    if (this.down || this.game.cinematic || this.rolling > 0.25) return;
    const g = this.game, isPlayer = this === g.player;
    amount *= g.difficulty.damageTaken * (isPlayer ? 1 : 0.45);
    const soak = Math.min(this.armor, amount * 0.65); this.armor -= soak; this.health -= amount - soak; this.sinceHurt = 0;
    if (isPlayer) { g.events.emit('playerHurt', { amount }); g.audio.play('hurt', { vol: 0.8, gap: 0.2 }); }
    if (this.health <= 0) this.fall();
  }
  private fall() {
    this.health = 0; this.down = true; this.downTime = 0; this.leaveSeat(); this.rig.release(); this.rig.once('Death', 1, 1e9); this.rig.showGun(false);
    if (this === this.game.player) this.game.events.emit('playerDowned', { byAlien: true }); else this.game.events.emit('partnerDowned', null);
  }
  revive(health: number) { this.down = false; this.health = Math.min(this.maxHealth, health); this.rig.release(); this.rig.play('Idle', 0.4); this.rig.showGun(true); this.sinceHurt = 0; }

  enter(v: Vehicle, seat: 'driver' | 'passenger') { this.vehicle = v; this.seat = seat; v[seat] = this; this.rig.seated = v.spec.bike ? 'bike' : 'car'; this.rig.release(); this.rig.legYaw = 0; this.rolling = 0; }
  leaveSeat() {
    const v = this.vehicle;
    if (!v) return;
    v[this.seat] = null; this.vehicle = null; this.rig.seated = null; this.rig.hideLegs(false); this.rig.root.visible = true; this.rig.root.rotation.set(0, 0, 0);
    const side = this.seat === 'driver' ? 1 : -1, off = v.spec.width / 2 + 0.7;
    this.pos.set(v.s.x + Math.cos(v.s.yaw) * off * side, 0, v.s.z - Math.sin(v.s.yaw) * off * side); this.pos.y = this.game.world.height(this.pos.x, this.pos.z); const high = v.spec.air && v.s.y > this.pos.y + 6; if (high) { this.pos.y = v.s.y + 2; this.grounded = false; this.canopy = true; }
    if (!high) this.game.world.collision.resolve(this.pos, 0.4, 1.7); this.yaw = v.s.yaw; this.vel.set(v.s.vx * 0.3, 0, v.s.vz * 0.3);
  }

  step(dt: number, it: Intent) {
    this.sinceHurt += dt;
    if (!this.down && this.sinceHurt > 7 && this.health < this.maxHealth * 0.4) this.health = Math.min(this.maxHealth * 0.4, this.health + 6 * dt); // slow regen to a floor
    if (this.down) { this.downTime += dt; this.sync(); this.rig.update(dt); return; }
    this.aiming = it.aim; this.rig.aimPitch = it.aimPitch; this.rig.aiming = damp(this.rig.aiming, it.aim ? 1 : 0, 14, dt);
    if (this.vehicle) { this.ride(dt, it); return; }

    const w = this.game.world, ground = w.height(this.pos.x, this.pos.z), wading = clamp(-ground, 0, 1.3), mag = Math.min(1, Math.hypot(it.mx, it.mz));
    if (this.rolling > 0) this.rolling -= dt;
    else {
      const top = (it.aim ? 2.6 : it.run ? 7.4 : 3.9) * (1 - wading * 0.5), acc = this.grounded ? 11 : 2.5;
      this.vel.x = damp(this.vel.x, it.mx * top, acc, dt); this.vel.z = damp(this.vel.z, it.mz * top, acc, dt);
      if (it.roll && this.grounded && mag > 0.2) { this.rolling = 0.62; const s = 8.4 / mag; this.vel.x = it.mx * s; this.vel.z = it.mz * s; this.yaw = Math.atan2(it.mx, it.mz); this.rig.release(); this.rig.once('Roll', 2.3, 0.6); this.game.audio.play('roll', { at: this.pos, vol: 0.6, range: 30 }); }
      else if (it.jump && this.grounded && wading < 0.6) { this.vel.y = 5.6; this.grounded = false; }
      if (it.aim) this.yaw = dampAngle(this.yaw, it.aimYaw, 20, dt); else if (mag > 0.1) this.yaw = dampAngle(this.yaw, Math.atan2(it.mx, it.mz), 11, dt);
    }
    // Refuse to walk up cliffs.
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt, rise = w.height(nx, nz) - ground, run = Math.hypot(this.vel.x, this.vel.z) * dt;
    const wet = CITY && ground + rise < 1.2 && rise < 0; // the quay has no steps: nobody could climb out again
    if (wet) { if (w.height(nx, this.pos.z) >= 1.2) this.pos.x = nx; else if (w.height(this.pos.x, nz) >= 1.2) this.pos.z = nz; }
    else if (!(rise > run * 1.5 && run > 1e-4 && this.grounded)) { this.pos.x = nx; this.pos.z = nz; } else { this.vel.x *= 0.2; this.vel.z *= 0.2; }
    w.collision.resolve(this.pos, 0.36, 1.75);
    const g2 = Math.max(w.height(this.pos.x, this.pos.z), -1.25);
    this.vel.y -= 15 * dt; this.descend(dt, g2); this.pos.y += this.vel.y * dt;
    if (this.pos.y <= g2 + (this.grounded ? 0.35 : 0)) { if (!this.grounded && this.vel.y < -1.5) this.game.steps.land(this.pos, -this.vel.y); if (!this.grounded && this.vel.y < -13) this.hurt((-this.vel.y - 13) * 7); this.pos.y = g2; this.vel.y = 0; this.grounded = true; } else this.grounded = false;
    this.animate(dt, it); this.sync(); this.rig.update(dt);
  }

  private animate(dt: number, it: Intent) {
    const sp = Math.hypot(this.vel.x, this.vel.z), r = this.rig; r.legYaw = 0;
    if (this.rolling <= 0) {
      if (!this.grounded && this.vel.y < 4 && this.pos.y - this.game.world.height(this.pos.x, this.pos.z) > 0.5) r.play('Fall', 0.25);
      else if (sp < 0.4) r.play(this.seenIdle > 9 && !it.aim ? 'Look' : 'Idle', 0.3);
      else {
        // Aiming: legs follow the direction of travel (backwards when retreating) while the chest stays on target.
        let back = 1; if (it.aim) { const rel = wrapAngle(Math.atan2(this.vel.x, this.vel.z) - this.yaw); back = Math.abs(rel) > 1.75 ? -1 : 1; r.legYaw = clamp(back < 0 ? wrapAngle(rel + Math.PI) : rel, -1.1, 1.1); }
        if (sp < 2) r.play('Walk', 0.25, (back * sp) / 1.4); else if (sp < 4.9) r.play('Jog', 0.22, (back * sp) / 3.1); else r.play('Run', 0.22, sp / 5.8);
      }
    }
    this.seenIdle = sp < 0.4 ? (this.seenIdle + dt) % 14 : 0;
  }
  private ride(dt: number, it: Intent) {
    const v = this.vehicle!, m = v.root;
    const side = this.seat === 'driver' ? 1 : -1, sp = v.spec;
    const out = sp.bike ? 0 : this.rig.aiming; // drive-by: sit up on the window sill to shoot
    this.rig.root.position.set((sp.seatX + (sp.width / 2 - 0.2 - sp.seatX) * out) * side, sp.seatY + (Math.max(sp.height * 0.6 - 0.46, sp.height - 0.92) - sp.seatY) * out, sp.seatZ - (this.seat === 'passenger' && sp.bike ? 0.48 : 0)).applyMatrix4(m.matrixWorld);
    this.rig.root.quaternion.copy(m.quaternion); if (it.aim) this.rig.root.rotateY(clamp(Math.atan2(Math.sin(it.aimYaw - v.s.yaw), Math.cos(it.aimYaw - v.s.yaw)), -2.4, 2.4));
    this.pos.copy(this.rig.root.position); this.yaw = v.s.yaw; this.rig.root.visible = sp.bike || it.aim; this.rig.hideLegs(!sp.bike); this.rig.showGun(it.aim); this.rig.handrest = this.seat === 'driver' ? 'bars' : 'waist'; this.rig.play(sp.bike ? 'Idle' : 'Sit', 0.1); this.rig.update(dt);
  }
  private sync() { this.rig.root.position.copy(this.pos); this.rig.root.rotation.set(0, this.yaw, 0); if (!this.vehicle) this.rig.showGun(!this.down && !this.rig.carrying); }
}
/** Eight gores of orange and white, 5 m above the shoulders, with its lines. */
const CHUTE = new THREE.SphereGeometry(3.6, 16, 6, 0, Math.PI * 2, 0, 1.25).translate(0, 4.2, 0), CHUTE_SKIN = new THREE.MeshStandardMaterial({ color: 0xff7a2f, side: THREE.DoubleSide, roughness: 0.9 });
