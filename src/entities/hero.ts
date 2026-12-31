import {HeroId} from '../core/enums.ts';
import * as THREE from 'three';
import {CITY, HEROES} from '../config.ts';
import {clamp, damp, dampAngle, smoothstep, wrapAngle} from '../core/math.ts';
import type {Game} from '../game.ts';
import {t} from '../i18n/i18n.ts';
import type {WeaponSpec} from '../combat/weapons.ts';
import type {Foe, Shooter} from './foe.ts';
import {Human, gunVisual} from './human.ts';
import {beret} from './beret.ts';
import type {Vehicle} from './vehicles.ts';
import {RECRUITED} from '../core/ranks.ts';

/** What a brain (human or AI) wants a hero to do this frame. */
export interface Intent {
  mx: number;
  mz: number;
  run: boolean;
  jump: boolean;
  roll: boolean;
  aim: boolean;
  aimYaw: number;
  aimPitch: number;
}
export const idleIntent = (): Intent => ({
  mx: 0,
  mz: 0,
  run: false,
  jump: false,
  roll: false,
  aim: false,
  aimYaw: 0,
  aimPitch: 0,
});

/** One half of the couple. Both heroes run the same body; only the brain feeding `step` differs. */
export class Hero implements Foe, Shooter {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  readonly id: HeroId;
  rig: Human;
  yaw = 0;
  health = 100;
  maxHealth = 100;
  armor = 0;
  grounded = true;
  aiming = false;
  vehicle: Vehicle | null = null;
  seat: 'driver' | 'passenger' = 'driver';
  down = false;
  downTime = 0;
  rolling = 0;
  sinceHurt = 99;
  private seenIdle = 0;
  private gunId = '';
  private game: Game;
  private army = false;
  private blue = false;

  constructor(game: Game, id: HeroId) {
    this.game = game;
    this.id = id;
    this.rig = this.body();
  }
  /** Bailed out: falls free, then under a parachute for the last stretch. */
  canopy = false;
  private chute: THREE.Object3D | null = null;
  private descend(dt: number, ground: number) {
    if (!this.canopy) return;
    const up = this.pos.y - ground,
      open = up < 130;
    this.vel.y = open
      ? damp(this.vel.y, -7, 2.4, dt)
      : Math.max(this.vel.y, -62 - Math.max(0, up - 500) * 0.12); // a long way down goes faster
    const k = this.rig.aloft,
      flat = !open && up < 260;
    k.dive = damp(k.dive, open || flat ? 0 : 1, 4, dt);
    k.spread = damp(k.spread, flat ? 1 : 0, 4, dt);
    k.hang = damp(k.hang, open ? 1 : 0, 5, dt); // dives head first, flattens out, and hangs in the harness
    if (!this.bag && this.falling > 0.35) {
      this.bag = new THREE.Mesh(BAG, BAG_SKIN);
      this.rig.strap(this.bag);
    } // once they have straightened up from the seat
    this.falling += dt;
    this.tilt = damp(
      this.tilt,
      open ? 0 : flat ? 1.5 : 2.5,
      open ? 3.2 : 2.4,
      dt,
    );
    this.sway = open
      ? Math.sin(this.falling * 1.5) * 0.09 * k.hang
      : Math.sin(this.falling * 2.1) * 0.12;
    if (this.chute)
      this.chute.scale.setScalar(damp(this.chute.scale.x, 1, 4, dt));
    if (open && !this.chute) {
      this.chute = this.game.assets.model('chute');
      this.chute.scale.setScalar(0.12);
      this.rig.root.add(this.chute);
      this.game.audio.play('throw', {rate: 0.5});
    }
    if (this.grounded || this.down) this.pack();
  }
  /** In the air without an aircraft, so many metres above the ground. */
  bail(up: number) {
    this.pack();
    this.pos.y += up;
    this.grounded = false;
    this.canopy = true;
    this.vel.set(0, -20, 0);
    this.sync();
  }
  /** Falling head first, before the parachute opens. */
  get diving() {
    return this.canopy && !this.chute;
  }
  private bag: THREE.Object3D | null = null;
  private falling = 0;
  private tilt = 0;
  private sway = 0;
  private pack() {
    this.canopy = false;
    this.chute?.removeFromParent();
    this.chute = null;
    this.bag?.removeFromParent();
    this.bag = null;
    this.falling = this.tilt = this.sway = 0;
    const k = this.rig.aloft;
    k.dive = k.spread = k.hang = 0;
  }
  private body() {
    const h = HEROES[this.id],
      r = new Human(this.game.assets, this.army ? h.army : h.model, h.sex);
    r.cue = n => this.game.audio.play(n, {at: this.pos, vol: 0.8, range: 30});
    r.footfall = force => {
      if (
        this.grounded &&
        !this.vehicle &&
        !this.down &&
        Math.hypot(this.vel.x, this.vel.z) > 0.4
      )
        this.game.steps.fall(this.pos, {force, near: true, gear: this.army});
    };
    this.game.scene.add(r.root);
    if (this.army && this.blue && r.head) beret(r.root, r.head);
    return r;
  }
  /** Changes between the courier outfit and the army uniform, with a blue beret once the whole world is their army. */
  dress(army: boolean, blue = this.game.story >= RECRUITED) {
    if (army === this.army && blue === this.blue) return;
    this.army = army;
    this.blue = blue;
    this.rig.dispose();
    this.rig = this.body();
    this.gunId = '';
    this.sync();
  }
  get uniformed() {
    return this.army;
  }
  get name() {
    return t(HEROES[this.id].name);
  }
  /** Drivers keep both hands on the wheel; only the passenger shoots. */
  get driving() {
    return this.vehicle !== null && this.seat === 'driver';
  }
  get inVehicle() {
    return this.vehicle !== null;
  }
  eye(out = new THREE.Vector3()) {
    return out
      .copy(this.rig.root.position)
      .setY(this.rig.root.position.y + (this.vehicle ? 1.1 : 1.45));
  }
  teleport(x: number, z: number, yaw = this.yaw) {
    this.arc = null;
    this.leaveSeat();
    this.pack();
    this.pos.set(x, this.game.world.collision.perch(x, z), z);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.sync();
  }

  equip(spec: WeaponSpec | null) {
    const id = spec?.id ?? '';
    if (id === this.gunId) return;
    this.gunId = id;
    if (!spec) {
      this.rig.setGun(null);
      return;
    }
    this.rig.setGun(gunVisual(this.game.assets, spec));
  }

  hurt(amount: number) {
    if (this.charmed) return;
    if (this.vehicle && (this.vehicle.spec.air || this.vehicle.guard > 0))
      return; // the jet takes the hits; with the cheat, nitro lets none through
    if (this.down || this.game.cinematic || this.rolling > 0.25) return;
    const g = this.game,
      isPlayer = this === g.player;
    amount *= g.difficulty.damageTaken * (isPlayer ? 1 : 0.45);
    const soak = Math.min(this.armor, amount * 0.65);
    this.armor -= soak;
    this.health -= amount - soak;
    this.sinceHurt = 0;
    if (isPlayer) {
      g.events.emit('playerHurt', {amount});
      g.audio.play('hurt', {vol: 0.8, gap: 0.2});
    }
    if (this.health <= 0) this.fall();
  }
  /** The player has chosen that nothing hurts the couple. */
  get charmed() {
    return this.game.settings.cheatHealth;
  }
  private fall() {
    this.health = 0;
    this.down = true;
    this.downTime = 0;
    this.leaveSeat();
    this.rig.release();
    this.rig.once('Death', 1, 1e9);
    this.rig.showGun(false);
    if (this === this.game.player)
      this.game.events.emit('playerDowned', {byAlien: true});
    else this.game.events.emit('partnerDowned', null);
  }
  /** Dead at once, whatever they wear. */
  perish() {
    if (this.charmed || this.down || this.game.cinematic) return;
    this.pack();
    this.fall();
  }
  revive(health: number) {
    this.down = false;
    this.health = Math.min(this.maxHealth, health);
    this.rig.release();
    this.rig.play('Idle', 0.4);
    this.rig.showGun(true);
    this.sinceHurt = 0;
  }

  enter(v: Vehicle, seat: 'driver' | 'passenger') {
    this.vehicle = v;
    this.seat = seat;
    v[seat] = this;
    this.rig.seated = v.spec.bike ? 'bike' : 'car';
    this.rig.release();
    this.rig.legYaw = 0;
    this.rolling = 0;
    if (seat === 'driver' && this === this.game.player && !this.game.cinematic)
      v.ignite(rate => this.game.audio.play('ignition', {vol: 0.8, rate}));
  }
  leaveSeat() {
    const v = this.vehicle;
    if (!v) return;
    v[this.seat] = null;
    this.vehicle = null;
    this.rig.seated = null;
    this.rig.hideLegs(false);
    this.rig.root.visible = true;
    this.rig.root.rotation.set(0, 0, 0);
    const side = this.seat === 'driver' ? 1 : -1,
      off = v.spec.width / 2 + 0.7;
    this.pos.set(
      v.s.x + Math.cos(v.s.yaw) * off * side,
      0,
      v.s.z - Math.sin(v.s.yaw) * off * side,
    );
    this.pos.y = this.game.world.height(this.pos.x, this.pos.z);
    const high = v.spec.air && v.s.y > this.pos.y + 6;
    if (high) {
      this.pos.y = v.s.y + 2;
      this.grounded = false;
      this.pack();
      this.canopy = true;
    }
    if (!high) this.game.world.collision.resolve(this.pos, 0.4, 1.7);
    this.yaw = v.s.yaw;
    this.vel.set(v.s.vx * 0.3, 0, v.s.vz * 0.3);
  }

  step(dt: number, it: Intent) {
    this.sinceHurt += dt;
    if (this.canopy) it = {...it, aim: false, roll: false, jump: false}; // both hands are busy
    if (!this.down && this.sinceHurt > 7 && this.health < this.maxHealth * 0.4)
      this.health = Math.min(this.maxHealth * 0.4, this.health + 6 * dt); // slow regen to a floor
    if (this.down) {
      this.downTime += dt;
      if (!this.grounded) {
        const low = this.game.world.height(this.pos.x, this.pos.z);
        this.vel.y = Math.max(this.vel.y - 20 * dt, -60);
        this.pos.y = Math.max(low, this.pos.y + this.vel.y * dt);
        this.grounded = this.pos.y <= low;
      }
      this.sync();
      this.rig.update(dt);
      return;
    }
    this.aiming = it.aim;
    this.rig.aimPitch = it.aimPitch;
    this.rig.aiming = damp(this.rig.aiming, it.aim ? 1 : 0, 14, dt);
    if (this.vehicle) {
      this.ride(dt, it);
      return;
    }

    if (this.arc) {
      this.glide(dt);
      this.animate(dt, it);
      this.sync();
      this.rig.update(dt);
      return;
    }
    const w = this.game.world,
      C = w.collision,
      y0 = this.pos.y,
      ground = C.floor(this.pos.x, this.pos.z, y0),
      wading = clamp(
        w.deck ? 0 : w.collision.depth(this.pos.x, this.pos.z),
        0,
        1.3,
      ),
      mag = Math.min(1, Math.hypot(it.mx, it.mz));
    if (this.rolling > 0) this.rolling -= dt;
    else {
      const top =
          (it.aim
            ? 2.6
            : it.run
              ? 7.4 * (this.game.settings.cheatSpeed ? 2 : 1)
              : 3.9) *
          (1 - wading * 0.5) *
          (this.grounded ? 1 : 1 + C.light * 0.5),
        acc = this.grounded ? 11 : 2.5;
      this.vel.x = damp(this.vel.x, it.mx * top, acc, dt);
      this.vel.z = damp(this.vel.z, it.mz * top, acc, dt);
      if (it.roll && this.grounded && mag > 0.2) {
        this.rolling = 0.62;
        const s = 8.4 / mag;
        this.vel.x = it.mx * s;
        this.vel.z = it.mz * s;
        this.yaw = Math.atan2(it.mx, it.mz);
        this.rig.release();
        this.rig.once('Roll', 2.3, 0.6);
        this.game.audio.play('roll', {at: this.pos, vol: 0.6, range: 30});
      } else if (it.jump && this.grounded && wading < 0.6) {
        this.vel.y = 5.6 + C.light * 7;
        this.grounded = false;
        if (C.light > 0.3)
          this.game.audio.play('throw', {
            at: this.pos,
            vol: 0.25,
            rate: 0.6,
            range: 20,
          });
      }
      if (it.aim) this.yaw = dampAngle(this.yaw, it.aimYaw, 20, dt);
      else if (mag > 0.1)
        this.yaw = dampAngle(this.yaw, Math.atan2(it.mx, it.mz), 11, dt);
    }
    // Refuse to walk up cliffs.
    const nx = this.pos.x + this.vel.x * dt,
      nz = this.pos.z + this.vel.z * dt,
      rise = C.floor(nx, nz, y0) - ground,
      run = Math.hypot(this.vel.x, this.vel.z) * dt;
    const wet = CITY && ground + rise < 1.2 && rise < 0; // the quay has no steps: nobody could climb out again
    if (wet) {
      if (w.height(nx, this.pos.z) >= 1.2) this.pos.x = nx;
      else if (w.height(this.pos.x, nz) >= 1.2) this.pos.z = nz;
    } else if (!(rise > run * 1.5 && run > 1e-4 && this.grounded)) {
      this.pos.x = nx;
      this.pos.z = nz;
    } else {
      this.vel.x *= 0.2;
      this.vel.z *= 0.2;
    }
    const wall = w.collision.resolve(this.pos, 0.36, 1.75);
    if (wall && C.roofs && mag > 0.2) this.pullUp(it.mx / mag, it.mz / mag);
    const g2 = Math.max(
      C.floor(this.pos.x, this.pos.z, Math.max(y0, this.pos.y)),
      -1.25,
    );
    this.vel.y -= 15 * C.weight * dt;
    this.descend(dt, g2);
    this.pos.y += this.vel.y * dt;
    if (this.pos.y <= g2 + (this.grounded ? 0.35 : 0)) {
      if (!this.grounded && this.vel.y < -1.5)
        this.game.steps.land(this.pos, -this.vel.y);
      if (!this.grounded && this.vel.y < -13 - C.light * 25)
        this.hurt((-this.vel.y - 13) * 7);
      this.pos.y = g2;
      this.vel.y = 0;
      this.grounded = true;
    } else this.grounded = false;
    this.animate(dt, it);
    this.sync();
    this.rig.update(dt);
  }

  /** Over the edge of a roof that is within reach of the hands. */
  private pullUp(mx: number, mz: number) {
    const C = this.game.world.collision,
      x = this.pos.x + mx * 0.95,
      z = this.pos.z + mz * 0.95,
      top = C.floor(x, z, this.pos.y + 1.5);
    if (top <= this.pos.y + 0.1 || top > this.pos.y + 2.1) return;
    this.pos.set(x, top, z);
    this.vel.y = 0;
    this.grounded = true;
    this.rig.once('Roll', 2.6, 0.45);
  }
  /** A leap to a place that has already been chosen: how the partner follows over the roofs. */
  private arc: {
    from: THREE.Vector3;
    to: THREE.Vector3;
    t: number;
    time: number;
  } | null = null;
  get leaping() {
    return this.arc !== null;
  }
  leap(x: number, y: number, z: number) {
    const to = new THREE.Vector3(x, y, z),
      d = Math.hypot(x - this.pos.x, z - this.pos.z);
    this.arc = {
      from: this.pos.clone(),
      to,
      t: 0,
      time: Math.min(3.4, 1.1 + d / 16 + Math.abs(y - this.pos.y) / 22),
    };
    this.yaw = Math.atan2(x - this.pos.x, z - this.pos.z);
    this.grounded = false;
  }
  private glide(dt: number) {
    const a = this.arc!;
    a.t += dt;
    const k = Math.min(1, a.t / a.time),
      high = Math.max(3, a.time * 3.2 + Math.max(0, a.to.y - a.from.y) * 0.25);
    this.pos.lerpVectors(a.from, a.to, k);
    this.pos.y += Math.sin(k * Math.PI) * high;
    this.vel.set(0, 0, 0);
    if (k === 1) {
      this.arc = null;
      this.grounded = true;
      this.game.steps.land(this.pos, 3);
    }
  }

  private animate(dt: number, it: Intent) {
    const sp = Math.hypot(this.vel.x, this.vel.z),
      r = this.rig;
    r.legYaw = 0;
    if (this.rolling <= 0) {
      if (this.canopy) r.play('Idle', 0.3);
      else if (
        !this.grounded &&
        (this.arc || this.vel.y < 4 + this.game.world.collision.light * 20) &&
        this.pos.y -
          this.game.world.collision.floor(this.pos.x, this.pos.z, this.pos.y) >
          0.5
      )
        r.play('Fall', 0.25);
      else if (sp < 0.4)
        r.play(this.seenIdle > 9 && !it.aim ? 'Look' : 'Idle', 0.3);
      else {
        // Aiming: legs follow the direction of travel (backwards when retreating) while the chest stays on target.
        let back = 1;
        if (it.aim) {
          const rel = wrapAngle(Math.atan2(this.vel.x, this.vel.z) - this.yaw);
          back = Math.abs(rel) > 1.75 ? -1 : 1;
          r.legYaw = clamp(
            back < 0 ? wrapAngle(rel + Math.PI) : rel,
            -1.1,
            1.1,
          );
        }
        if (sp < 2) r.play('Walk', 0.25, (back * sp) / 1.4);
        else if (sp < 4.9) r.play('Jog', 0.22, (back * sp) / 3.1);
        else r.play('Run', 0.22, sp / 5.8);
      }
    }
    this.seenIdle = sp < 0.4 ? (this.seenIdle + dt) % 14 : 0;
  }
  private ride(dt: number, it: Intent) {
    const v = this.vehicle!,
      m = v.root;
    const side = this.seat === 'driver' ? 1 : -1,
      sp = v.spec;
    const out = sp.bike ? 0 : this.rig.aiming; // drive-by: sit up on the window sill to shoot
    this.rig.root.position
      .set(
        (sp.seatX + (sp.width / 2 - 0.2 - sp.seatX) * out) * side,
        sp.seatY +
          (Math.max(sp.height * 0.6 - 0.46, sp.height - 0.92) - sp.seatY) * out,
        sp.seatZ - (this.seat === 'passenger' && sp.bike ? 0.48 : 0),
      )
      .applyMatrix4(m.matrixWorld);
    this.rig.root.quaternion.copy(m.quaternion);
    if (it.aim)
      this.rig.root.rotateY(
        clamp(
          Math.atan2(
            Math.sin(it.aimYaw - v.s.yaw),
            Math.cos(it.aimYaw - v.s.yaw),
          ),
          -2.4,
          2.4,
        ),
      );
    this.pos.copy(this.rig.root.position);
    this.yaw = v.s.yaw;
    this.rig.root.visible = sp.bike || it.aim;
    this.rig.hideLegs(!sp.bike);
    this.rig.showGun(it.aim);
    this.rig.handrest = this.seat === 'driver' ? 'bars' : 'waist';
    this.rig.play(sp.bike ? 'Idle' : 'Sit', 0.1);
    this.rig.update(dt);
  }
  private sync() {
    const o = this.rig.root;
    o.position.copy(this.pos);
    if (this.canopy) {
      // turns about the waist, not the feet
      const roll =
        this === this.game.partner
          ? (1 - smoothstep(0, 1.5, this.falling)) * -Math.PI * 2
          : 0;
      o.rotation.set(this.tilt + roll, this.yaw, this.sway, 'YXZ');
      o.position.y += 0.95;
      o.position.sub(WAIST.set(0, 0.95, 0).applyEuler(o.rotation));
    } else o.rotation.set(0, this.yaw, 0);
    if (!this.vehicle)
      this.rig.showGun(!this.down && !this.rig.carrying && !this.canopy);
  }
}
const WAIST = new THREE.Vector3();
/** The parachute before it opens, on the back. */
const BAG = new THREE.CapsuleGeometry(0.15, 0.2, 4, 12)
  .scale(1, 1, 0.62)
  .translate(0, 1.27, -0.2);
const BAG_SKIN = new THREE.MeshStandardMaterial({
  color: 0xff7a2f,
  side: THREE.DoubleSide,
  roughness: 0.9,
});
