import * as THREE from 'three';
import {WEAPONS} from '../combat/weapons.ts';
import type {Game} from '../game.ts';
import {wrapAngle} from '../core/math.ts';
import {AutoDriver} from './autoDriver.ts';
import {idleIntent} from './hero.ts';
import type {Alien} from './aliens.ts';

/** Companion brain: follow, fight, ride shotgun, and drag you back from the edge. */
export class PartnerBrain {
  orders: 'follow' | 'hold' = 'follow';
  reviving = 0;
  private game: Game;
  private target: Alien | null = null;
  private think = 0;
  private burst = 0;
  private cool = 0;
  private stuck = 0;
  private side = 1;
  private strafe = 1;
  private rounds = WEAPONS.rifle.mag;
  private loading = 0;
  private driver: AutoDriver;
  constructor(game: Game) {
    this.game = game;
    this.driver = new AutoDriver(game);
  }

  update(dt: number) {
    const g = this.game,
      me = g.partner,
      you = g.player,
      it = idleIntent(),
      to = wrapAngle(
        Math.atan2(you.pos.x - me.pos.x, you.pos.z - me.pos.z) - me.yaw,
      );
    me.rig.reload = -1;
    me.rig.gaze =
      !g.cinematic &&
      Math.abs(to) < 1.7 &&
      me.pos.distanceTo(you.pos) < 6 &&
      Math.sin(g.time * 0.35) > -0.2
        ? to
        : 0; // glances over now and then
    if (g.cinematic) {
      me.equip(g.scenes.drill ? WEAPONS.rifle : null);
      g.scenes.direct(me, it);
      me.step(dt, it);
      return;
    }
    if (me.down) {
      if (me.downTime > 45) me.revive(40);
      me.step(dt, it);
      return;
    }
    if (this.loading > 0 && !g.arsenal.unarmed && !me.driving) {
      this.loading -= dt;
      me.rig.reload = 1 - Math.max(0, this.loading) / WEAPONS.rifle.reload;
      if (this.loading <= 0) {
        this.rounds = WEAPONS.rifle.mag;
        me.rig.reload = -1;
      }
    } else if (
      this.rounds <= 0 ||
      (this.rounds < WEAPONS.rifle.mag * 0.5 && !this.target && !me.vehicle)
    ) {
      this.loading = WEAPONS.rifle.reload;
      if (this.rounds <= 0) g.voice.bark('b_reload', 60);
    }
    if ((this.think -= dt) <= 0) {
      this.think = 0.25;
      this.target =
        g.arsenal.unarmed || me.driving || me.vehicle?.spec.air
          ? null
          : g.aliens.nearestVisible(me.eye(), me.vehicle ? 70 : 48);
      if (Math.random() < 0.15) this.strafe *= -1;
    }
    if (me.vehicle && me.seat === 'driver') {
      this.driver.drive(me.vehicle, dt);
      if (!you.vehicle) {
        me.vehicle.input = {throttle: 0, steer: 0, handbrake: true};
        if (Math.abs(me.vehicle.speed) < 5) me.leaveSeat();
      }
    }
    // Seats: mirror what the player does.
    if (you.vehicle?.spec.air && !me.vehicle && !me.down)
      me.enter(you.vehicle, 'passenger');
    if (
      you.vehicle &&
      !me.vehicle &&
      !you.vehicle.passenger &&
      you.vehicle.driver === you
    ) {
      if (
        me.pos.distanceTo(you.pos) < 5 ||
        (Math.abs(you.vehicle.speed) < 3 && me.pos.distanceTo(you.pos) < 9)
      )
        me.enter(you.vehicle, 'passenger');
    }
    if (!you.vehicle && me.vehicle && Math.abs(me.vehicle.speed) < 4)
      me.leaveSeat();

    if (you.down && !me.vehicle) {
      const d = this.walkTo(it, you.pos.x, you.pos.z, 1.1, true, dt);
      if (d < 1.7) {
        this.reviving += dt;
        it.mx = it.mz = 0;
        me.rig.play('Kneel', 0.25);
        if (this.reviving > 2.2) {
          this.reviving = 0;
          you.revive(55);
          g.events.emit('playerRevived', null);
        }
      }
    } else if (this.target && this.target.alive && !me.driving) {
      const e = me.eye(),
        t = this.target.aimPoint(new THREE.Vector3()),
        dx = t.x - e.x,
        dz = t.z - e.z,
        d = Math.hypot(dx, dz);
      it.aim = true;
      it.aimYaw = Math.atan2(dx, dz);
      it.aimPitch = Math.atan2(t.y - e.y, d);
      this.cool -= dt;
      if (this.cool <= 0 && this.loading <= 0 && this.rounds > 0) {
        this.rounds--;
        if (this.burst <= 0) this.burst = 4 + Math.floor(Math.random() * 4);
        this.shoot(t);
        this.burst--;
        this.cool = this.burst > 0 ? 0.13 : 0.8 + Math.random() * 0.8;
      }
      if (!me.vehicle && this.orders === 'follow') {
        const home = me.pos.distanceTo(you.pos);
        if (home > 14) this.walkTo(it, you.pos.x, you.pos.z, 6, true, dt);
        else if (d < 9) {
          it.mx = -dx / d;
          it.mz = -dz / d;
        } else {
          it.mx = (dz / d) * this.strafe * 0.7;
          it.mz = (-dx / d) * this.strafe * 0.7;
        }
      }
    } else if (!me.vehicle && this.orders === 'follow') this.follow(it, dt);
    this.up(dt);
    me.equip(g.arsenal.unarmed ? null : WEAPONS.rifle);
    me.step(dt, it);
  }

  /** Follows over the roofs: when the two stand on different levels for a moment, one leap. */
  private up(dt: number) {
    const g = this.game,
      me = g.partner,
      you = g.player,
      C = g.world.collision;
    if (
      !C.roofs ||
      C.light < 0.3 ||
      g.world.deck ||
      me.vehicle ||
      you.vehicle ||
      me.down ||
      me.leaping ||
      !you.grounded
    ) {
      if (!me.leaping) this.apart = 0;
      return;
    }
    const d = Math.hypot(you.pos.x - me.pos.x, you.pos.z - me.pos.z),
      off =
        Math.abs(you.pos.y - me.pos.y) > 2.2 ||
        (d > 18 && you.pos.y > g.world.height(you.pos.x, you.pos.z) + 3);
    this.apart = off ? this.apart + dt : 0;
    if (this.apart < 0.7 || d > 95) return;
    this.apart = 0;
    for (const [a, r] of [
      [2.4, 2],
      [-2.4, 2],
      [3.1, 1.6],
      [0.8, 1.4],
      [0, 0.3],
    ] as const) {
      const x = you.pos.x + Math.sin(you.yaw + a) * r,
        z = you.pos.z + Math.cos(you.yaw + a) * r;
      if (Math.abs(C.floor(x, z, you.pos.y) - you.pos.y) < 0.8) {
        me.leap(x, you.pos.y, z);
        return;
      }
    }
  }
  private apart = 0;
  private follow(it: ReturnType<typeof idleIntent>, dt: number) {
    const g = this.game,
      me = g.partner,
      you = g.player,
      far = me.pos.distanceTo(you.pos),
      moving = Math.hypot(you.vel.x, you.vel.z);
    if (you.vehicle) {
      this.walkTo(it, you.vehicle.s.x, you.vehicle.s.z, 1.5, true, dt);
      if (far > 60 || (far > 14 && !g.cameraSees(me.pos))) {
        me.enter(you.vehicle, 'passenger');
        return;
      }
    } else {
      const tx =
          you.pos.x +
          Math.cos(you.yaw) * 1.5 * this.side -
          Math.sin(you.yaw) * 0.9,
        tz =
          you.pos.z -
          Math.sin(you.yaw) * 1.5 * this.side -
          Math.cos(you.yaw) * 0.9;
      this.walkTo(
        it,
        tx,
        tz,
        moving > 1 ? 0.5 : 1.8,
        moving > 5 || far > 6,
        dt,
      );
    }
    if (far > 90 || (far > 30 && !g.cameraSees(me.pos))) {
      const a = g.cam.yaw;
      me.teleport(you.pos.x - Math.sin(a) * 5, you.pos.z - Math.cos(a) * 5, a);
    }
  }
  /** Steers toward a point, sidestepping when blocked. Returns the remaining distance. */
  private walkTo(
    it: ReturnType<typeof idleIntent>,
    x: number,
    z: number,
    stop: number,
    run: boolean,
    dt: number,
  ): number {
    const me = this.game.partner,
      dx = x - me.pos.x,
      dz = z - me.pos.z,
      d = Math.hypot(dx, dz);
    if (d < stop) {
      this.stuck = 0;
      return d;
    }
    it.mx = dx / d;
    it.mz = dz / d;
    it.run = run;
    if (Math.hypot(me.vel.x, me.vel.z) < 0.9) this.stuck += dt;
    else this.stuck = Math.max(0, this.stuck - dt * 0.6);
    if (this.stuck > 0.35) {
      const a = (this.stuck % 3 < 1.5 ? 1 : -1) * 1.35,
        c = Math.cos(a),
        s = Math.sin(a),
        mx = it.mx;
      it.mx = mx * c - it.mz * s;
      it.mz = mx * s + it.mz * c;
    }
    return d;
  }
  private shoot(t: THREE.Vector3) {
    const g = this.game,
      me = g.partner,
      from = me.rig.muzzle(new THREE.Vector3()),
      dir = t.sub(from).normalize();
    dir.x += (Math.random() - 0.5) * 0.05;
    dir.y += (Math.random() - 0.5) * 0.035;
    dir.z += (Math.random() - 0.5) * 0.05;
    g.combat.shoot(
      me,
      WEAPONS.rifle,
      from,
      dir.normalize(),
      0.5 * g.difficulty.allies * g.career.power,
    );
  }
}
