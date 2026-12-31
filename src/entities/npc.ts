import * as THREE from 'three';
import type {WeaponSpec} from '../combat/weapons.ts';
import {damp, dampAngle, wrapAngle} from '../core/math.ts';
import type {Game} from '../game.ts';
import type {Alien, Structure} from './aliens.ts';
import type {Foe, Shooter} from './foe.ts';
import {Human, gunVisual} from './human.ts';

/** A person who is not one of the couple. Can carry a gun, pick targets, be knocked out and get up again. Nobody on the island dies. */
export class Npc implements Foe, Shooter {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  readonly rig: Human;
  readonly model: string;
  readonly vehicle = null;
  yaw = 0;
  health = 100;
  down = false;
  aiming = false;
  /** Does not step aside when someone walks into them. */ firm = false;
  gun: WeaponSpec | null = null;
  target: Alien | null = null;
  protected readonly game: Game;
  private wake = 0;
  private think = Math.random() * 0.4;
  private burst = 0;
  private rounds = 0;
  private loading = 0;
  private cool = Math.random();
  private lag = 0;
  private frame = Math.floor(Math.random() * 6);

  constructor(
    game: Game,
    model: string,
    x: number,
    z: number,
    yaw = 0,
    y?: number,
  ) {
    this.game = game;
    this.model = model;
    this.yaw = yaw;
    this.pos.set(x, y ?? game.world.height(x, z), z);
    this.rig = new Human(
      game.assets,
      model,
      this.female ? 'f' : 'm',
      0.97 + Math.random() * 0.06,
    );
    this.rig.cue = n => game.audio.play(n, {at: this.pos, vol: 0.5, range: 22});
    this.rig.footfall = force => {
      if (!this.down)
        game.steps.fall(this.pos, {force, gear: this.gun !== null});
    };
    game.scene.add(this.rig.root);
    game.faces?.veil(this.rig, this.rig.root);
  }
  get female() {
    return this.model.endsWith('_f');
  }
  eye(out = new THREE.Vector3()) {
    return out.copy(this.pos).setY(this.pos.y + 1.45);
  }
  arm(gun: WeaponSpec | null) {
    if (gun === this.gun) return;
    this.gun = gun;
    this.rounds = gun ? Math.ceil(gun.mag * (0.3 + Math.random() * 0.7)) : 0;
    this.loading = 0;
    this.rig.setGun(gun && gunVisual(this.game.assets, gun));
  }
  hurt(amount: number) {
    if (this.down || this.game.cinematic) return;
    this.health -= (amount * 0.6) / this.game.difficulty.allies;
    if (this.health <= 0) this.knock(0, 0, 9 + Math.random() * 5);
  }
  /** Falls over, slides, and gets up after `time` seconds. */
  knock(vx: number, vz: number, time: number) {
    this.down = true;
    this.aiming = false;
    this.wake = time;
    this.vel.set(vx, 0, vz);
    this.rig.showGun(false);
    this.rig.release();
    this.rig.once('Death', 1.3, 1e9);
  }
  revive() {
    this.down = false;
    this.health = 70;
    this.vel.set(0, 0, 0);
    this.rig.release();
    this.rig.play('Idle', 0.5);
    this.rig.showGun(true);
  }
  dispose() {
    this.down = true;
    this.game.faces?.forget(this.rig);
    this.rig.dispose();
  }

  /** Handles lying on the ground. Returns true while out of action. */
  protected lying(dt: number): boolean {
    if (!this.down) return false;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.vel.multiplyScalar(Math.exp(-3 * dt));
    this.pos.y = this.game.world.collision.floor(
      this.pos.x,
      this.pos.z,
      this.pos.y,
    );
    this.rig.aiming = 0;
    if ((this.wake -= dt) <= 0) this.revive();
    return true;
  }
  /** Aims and fires at the nearest visible alien, or at `building` when no alien is near. Returns true while engaged. */
  protected fight(
    dt: number,
    range: number,
    building: Structure | null = null,
  ): boolean {
    const g = this.game,
      gun = this.gun;
    if (!gun) {
      this.aiming = false;
      return false;
    }
    if ((this.think -= dt) <= 0) {
      this.think = 0.4 + Math.random() * 0.3;
      this.target = g.aliens.nearestVisible(this.eye(), range);
    }
    if (this.target && !this.target.alive) this.target = null;
    const at = this.target
      ? this.target.aimPoint(new THREE.Vector3())
      : building
        ? building.pos.clone().setY(building.pos.y + 5)
        : null;
    this.aiming = at !== null;
    if (!at) return false;
    const e = this.eye(),
      dx = at.x - e.x,
      dz = at.z - e.z,
      face = Math.atan2(dx, dz);
    this.yaw = dampAngle(this.yaw, face, 9, dt);
    this.rig.aimPitch = Math.atan2(at.y - e.y, Math.hypot(dx, dz));
    if (
      (this.cool -= dt) > 0 ||
      Math.abs(wrapAngle(this.yaw - face)) > 0.25 ||
      this.rig.aiming < 0.8 ||
      this.loading > 0
    )
      return true;
    if (this.rounds <= 0) {
      this.loading = gun.reload * 1.15;
      return true;
    }
    if (this.burst <= 0)
      this.burst = gun.auto
        ? 3 + Math.floor(Math.random() * 4)
        : gun.pellets > 1
          ? 1
          : 2;
    const from = this.rig.muzzle(new THREE.Vector3()),
      dir = at.sub(from).normalize(),
      wild = 0.055;
    dir.x += (Math.random() - 0.5) * wild;
    dir.y += (Math.random() - 0.5) * wild;
    dir.z += (Math.random() - 0.5) * wild;
    g.combat.shoot(this, gun, from, dir.normalize(), 0.2 * g.difficulty.allies);
    this.burst--;
    this.rounds--;
    this.cool =
      this.burst > 0 ? Math.max(0.13, 1 / gun.rate) : 1 + Math.random() * 1.4;
    return true;
  }
  /** Walks freely with collision, facing the way it goes unless aiming. */
  protected walk(dt: number, mx: number, mz: number, speed: number) {
    const w = this.game.world;
    this.vel.x = damp(this.vel.x, mx * speed, 7, dt);
    this.vel.z = damp(this.vel.z, mz * speed, 7, dt);
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    w.collision.resolve(this.pos, 0.36, 1.75);
    this.pos.y = w.collision.floor(this.pos.x, this.pos.z, this.pos.y);
    const sp = Math.hypot(this.vel.x, this.vel.z),
      r = this.rig;
    if (!this.aiming && sp > 0.3)
      this.yaw = dampAngle(this.yaw, Math.atan2(this.vel.x, this.vel.z), 8, dt);
    const rel =
        this.aiming && sp > 0.4
          ? wrapAngle(Math.atan2(this.vel.x, this.vel.z) - this.yaw)
          : 0,
      back = Math.abs(rel) > 1.75;
    r.legYaw = Math.max(
      -1.1,
      Math.min(1.1, back ? wrapAngle(rel + Math.PI) : rel),
    );
    this.gait(sp, back ? -1 : 1);
  }
  protected gait(sp: number, sign = 1) {
    const r = this.rig;
    if (sp < 0.4) r.play('Idle', 0.3);
    else if (sp < 2) r.play('Walk', 0.25, (sign * sp) / 1.4);
    else if (sp < 4.4) r.play('Jog', 0.25, (sign * sp) / 3.1);
    else r.play('Run', 0.25, sp / 5.8);
  }

  /** Moves the body to where the logic is. Distant people animate less often, which nobody can see. */
  protected pose(dt: number) {
    if (this.gun && this.loading > 0) {
      this.loading -= dt;
      this.rig.reload =
        this.loading > 0 ? 1 - this.loading / (this.gun.reload * 1.15) : -1;
      if (this.loading <= 0) this.rounds = this.gun.mag;
    } else this.rig.reload = -1;
    const r = this.rig,
      d = this.pos.distanceTo(this.game.camera.position),
      every = this.game.cinematic || d < 26 ? 1 : d < 60 ? 2 : 4;
    r.aiming = damp(r.aiming, this.aiming ? 1 : 0, 12, dt);
    r.root.position.copy(this.pos);
    r.root.rotation.y = this.yaw;
    this.lag += dt;
    if (++this.frame % every === 0) {
      r.update(this.lag);
      this.lag = 0;
    }
  }
  /** For cutscenes: hold a clip, optionally aiming. */
  act(dt: number, clip: string, aim = false) {
    this.aiming = aim;
    if (clip) this.rig.play(clip, 0.3);
    this.pose(dt);
  }
}
