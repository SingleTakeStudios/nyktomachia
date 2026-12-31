import * as THREE from 'three';
import {FLIGHT} from '../entities/flight.ts';
import type {Game} from '../game.ts';
import {clamp, damp, dampAngle} from './math.ts';

/** Third-person camera: orbit on foot, over-the-shoulder when aiming, chase in vehicles, free for cutscenes. */
export class CameraRig {
  /** How far up they can look. With a mirror in hand, almost straight up: the ship hangs ten kilometres overhead. */
  private roof = 1.1;
  yaw = 0;
  pitch = -0.12;
  private dist = 4.6;
  private fov = 62;
  private look = new THREE.Vector3();
  private idle = 9;
  private kick = 0;
  private game: Game;
  /** Degrees the lens is opened further while a street stretches. */ wide = 0;
  constructor(game: Game) {
    this.game = game;
  }
  private carYaw = 0;
  private inside = false;
  /** Holding right mouse in a vehicle: the driver looks along the bonnet, the armed passenger leans out over the roof line. Never from inside the bodywork. */
  get firstPerson() {
    const g = this.game,
      i = g.input;
    return (
      g.player.vehicle !== null &&
      i.aim &&
      !i.usingPad &&
      !g.cinematic &&
      !g.player.down
    );
  }
  /** First-person view: turns with the vehicle, free to look around, straight ahead again when the mouse rests. */
  private ride(dt: number) {
    const g = this.game,
      p = g.player,
      v = p.vehicle!,
      i = g.input,
      cam = g.camera,
      sp = v.spec,
      armed = !g.arsenal.unarmed && !p.driving,
      rest = sp.bike ? -0.42 : -0.07;
    if (!this.inside) {
      this.inside = true;
      this.carYaw = v.s.yaw;
      if (!armed) {
        this.yaw = v.s.yaw;
        this.pitch = rest;
      }
    }
    this.yaw += wrapNear(this.carYaw, v.s.yaw);
    this.carYaw = v.s.yaw;
    const s = armed ? 0.6 : 1;
    this.yaw -= i.lookX * s;
    this.pitch = clamp(this.pitch - i.lookY * s + this.kick, -1.1, 0.9);
    this.kick = 0;
    this.idle = i.lookX || i.lookY ? 0 : this.idle + dt;
    if (!armed) {
      this.yaw = v.s.yaw + clamp(wrapNear(v.s.yaw, this.yaw), -1.5, 1.5);
      if (this.idle > 1.4) {
        this.yaw = dampAngle(
          this.yaw,
          v.s.yaw + v.s.steer * (v.spec.bike ? 0.15 : 0.35),
          4,
          dt,
        );
        this.pitch = damp(this.pitch, rest - v.s.pitch, 3, dt);
      }
    }
    this.fov = damp(
      this.fov,
      armed
        ? 58
        : 72 +
            clamp(Math.abs(v.speed) * 0.2, 0, 8) +
            (v.nitro.on ? 12 : 0) +
            this.wide,
      14,
      dt,
    );
    cam.fov = this.fov;
    cam.updateProjectionMatrix();
    if (sp.bike) p.rig.eyes(cam.position);
    else
      v.root.localToWorld(
        armed
          ? cam.position.set(-(sp.width / 2 + 0.15), sp.height + 0.25, sp.seatZ)
          : cam.position.copy(v.bonnet),
      );
    if (armed) {
      p.rig.sightline(cam.position, this.yaw, this.pitch);
      if (!sp.bike) {
        const l = v.root.worldToLocal(cam.position);
        if (Math.abs(l.x) < sp.width / 2 + 0.12)
          l.y = Math.max(l.y, sp.height + 0.12);
        v.root.localToWorld(l);
      }
    }
    const f = this.forward(new THREE.Vector3()),
      k = g.fx.shake * 0.03;
    cam.position.y += (Math.random() - 0.5) * k;
    cam.lookAt(f.add(cam.position));
    cam.rotateZ(
      v.s.roll *
        (v.spec.bike ? (armed ? 0.6 : 0.3) : 1) *
        -Math.cos(this.yaw - v.s.yaw),
    );
    this.look.set(v.s.x, v.s.y + v.spec.height * 0.72 + 0.35, v.s.z);
  }
  /** Flying: the view leads and the jet follows. It hangs below the crosshair, so what you look at is where you go. */
  private fly(dt: number) {
    const g = this.game,
      v = g.player.vehicle!,
      i = g.input,
      cam = g.camera,
      s = v.s,
      close = this.firstPerson,
      k = g.fx.shake * (close ? 0.05 : 0.2);
    this.yaw -= i.lookX * 0.8;
    this.pitch = clamp(this.pitch - i.lookY * 0.8, -1.25, 1.2);
    if (s.grounded) {
      this.yaw = dampAngle(this.yaw, s.yaw, i.lookX ? 0 : 1.5, dt);
    }
    if (Math.hypot(s.x, s.z) > FLIGHT.edge)
      this.yaw = dampAngle(this.yaw, Math.atan2(-s.x, -s.z), 2.5, dt);
    this.fov = damp(
      this.fov,
      (close ? 70 : 60) +
        clamp(v.speed / 30, 0, 9) +
        (v.input.hyper && v.nitro.on
          ? 14 + clamp((v.speed - 340) / 45, 0, 16)
          : v.nitro.on
            ? 14
            : 0),
      4,
      dt,
    );
    cam.fov = this.fov;
    cam.updateProjectionMatrix();
    const f = this.forward(new THREE.Vector3());
    if (close) v.root.localToWorld(cam.position.set(0, 2.05, 5));
    else {
      this.dist = damp(this.dist, 21 + clamp(v.speed / 45, 0, 7), 3, dt);
      cam.position.set(s.x, s.y + 1.2, s.z).addScaledVector(f, -this.dist);
      cam.position.y += 5.2 * Math.max(0.35, Math.cos(this.pitch));
      cam.position.y = Math.max(
        cam.position.y,
        g.world.height(cam.position.x, cam.position.z) + 1.5,
        1.5,
      );
    }
    cam.position.x += (Math.random() - 0.5) * k;
    cam.position.y += (Math.random() - 0.5) * k;
    cam.lookAt(f.add(cam.position));
    cam.rotateZ(s.roll * (close ? 0.85 : 0.22) * -1);
    this.look.set(s.x, s.y + 2, s.z);
    this.inside = false;
  }
  recoil(v: number) {
    this.kick += v;
  }
  snap() {
    this.look.copy(this.game.player.eye());
  }
  forward(out: THREE.Vector3) {
    const c = Math.cos(this.pitch);
    return out.set(
      Math.sin(this.yaw) * c,
      Math.sin(this.pitch),
      Math.cos(this.yaw) * c,
    );
  }
  update(dt: number) {
    if (this.game.air.jet) {
      this.fly(dt);
      return;
    }
    if (this.firstPerson) {
      this.ride(dt);
      return;
    }
    this.inside = false;
    const g = this.game,
      p = g.player,
      v = p.vehicle,
      i = g.input,
      aim = p.aiming,
      cam = g.camera,
      s = aim ? 0.55 : 1;
    this.yaw -= i.lookX * s;
    this.roof =
      (g.stars?.held ?? -1) >= 0 ? 1.5 : Math.max(1.1, this.roof - dt);
    this.pitch = clamp(this.pitch - i.lookY * s + this.kick, -1.25, this.roof);
    this.kick = 0;
    this.idle = i.lookX || i.lookY || aim ? 0 : this.idle + dt;
    if (v && !aim && this.idle > 1.1 && Math.abs(v.speed) > 3) {
      this.yaw = dampAngle(
        this.yaw,
        v.speed < -3
          ? v.s.yaw + Math.PI
          : v.s.yaw + wrapNear(v.s.yaw, Math.atan2(v.s.vx, v.s.vz)) * 0.6,
        3.2,
        dt,
      );
      this.pitch = damp(this.pitch, -0.16 - v.s.pitch * 0.5, 2, dt);
    }
    const dive = p.diving && !v;
    if (dive && this.idle > 0.4) this.pitch = damp(this.pitch, -0.8, 1.8, dt);
    else if (p.canopy && !v && this.idle > 0.8)
      this.pitch = damp(this.pitch, -0.25, 1.2, dt);
    const sp = v ? Math.abs(v.speed) : Math.hypot(p.vel.x, p.vel.z),
      big = v
        ? v.spec.length * 1.15 + v.spec.height * 0.75 + (v.spec.bike ? 1.6 : 0)
        : 0,
      want = aim
        ? v
          ? big * 0.8
          : 2
        : v
          ? big + Math.min(sp, 60) * 0.03
          : dive
            ? 3.5
            : p.canopy
              ? 9.5
              : 4.4 - this.wide * 0.05;
    this.fov = damp(
      this.fov,
      aim
        ? v
          ? 56
          : 47
        : 62 +
            (v
              ? clamp(sp * 0.42, 0, 20) + (v.nitro.on ? 13 : 0)
              : dive
                ? clamp(-p.vel.y * 0.16, 0, 14)
                : p.vel.length() > 6
                  ? 4
                  : 0) +
            (g.overdrive > 0 ? 7 : 0) +
            this.wide,
      9,
      dt,
    );
    if (Math.abs(cam.fov - this.fov) > 0.05) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
    const t = v
      ? new THREE.Vector3(v.s.x, v.s.y + v.spec.height * 0.72 + 0.35, v.s.z)
      : new THREE.Vector3(
          p.pos.x,
          p.pos.y +
            (p.down
              ? 0.6
              : dive
                ? 0.95
                : p.canopy
                  ? 2.4
                  : p.rolling > 0
                    ? 1
                    : 1.52),
          p.pos.z,
        );
    this.look.x = damp(this.look.x, t.x, v ? 34 : 26, dt);
    this.look.z = damp(this.look.z, t.z, v ? 34 : 26, dt);
    this.look.y = damp(this.look.y, t.y, v ? 14 : 13, dt);
    if (dive || p.canopy || this.look.distanceTo(t) > 12) this.look.copy(t);
    const f = this.forward(new THREE.Vector3()),
      side = aim && !v ? 0.62 : v ? 0 : 0.28,
      o = this.look
        .clone()
        .add(
          new THREE.Vector3(
            -Math.cos(this.yaw) * side,
            aim ? 0.08 : 0.12,
            Math.sin(this.yaw) * side,
          ),
        ),
      hit = g.world.collision.raycast(
        o.x,
        o.y,
        o.z,
        -f.x,
        -f.y,
        -f.z,
        want + 0.4,
      );
    const d = Math.max(0.5, Math.min(want, (hit?.t ?? 99) - 0.35));
    this.dist =
      d < this.dist ? damp(this.dist, d, 30, dt) : damp(this.dist, d, 6, dt);
    cam.position.copy(o).addScaledVector(f, -this.dist);
    const gy = g.world.height(cam.position.x, cam.position.z) + 0.3;
    if (cam.position.y < gy) cam.position.y = gy;
    if (cam.position.y < 0.35) cam.position.y = 0.35;
    const k = g.fx.shake * 0.09;
    cam.position.x += (Math.random() - 0.5) * k;
    cam.position.y += (Math.random() - 0.5) * k;
    cam.lookAt(o.addScaledVector(f, 30));
    if (k > 0.002) cam.rotateZ((Math.random() - 0.5) * k * 0.3);
  }
}
const wrapNear = (a: number, b: number) =>
  Math.atan2(Math.sin(b - a), Math.cos(b - a));
