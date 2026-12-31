import {Action} from '../core/enums.ts';
import * as THREE from 'three';
import {WEAPONS, WEAPON_ORDER} from '../combat/weapons.ts';
import {wrapAngle} from '../core/math.ts';
import type {Game} from '../game.ts';
import {t} from '../i18n/i18n.ts';
import {idleIntent, type Intent} from './hero.ts';

/** Turns input into intent for whichever hero the player currently controls. */
export class PlayerBrain {
  intent: Intent = idleIntent();
  private wasFiring = false;
  private game: Game;
  constructor(game: Game) {
    this.game = game;
  }

  update(dt: number) {
    const g = this.game,
      me = g.player,
      i = g.input,
      a = g.arsenal,
      it = (this.intent = idleIntent());
    g.prompt = '';
    if (me.down || g.cinematic) {
      me.rig.gaze = 0;
      me.rig.reload = -1;
      if (me.vehicle && me.seat === 'driver')
        me.vehicle.input = {throttle: 0, steer: 0, handbrake: true};
      const drill = g.scenes.drill;
      me.equip(
        drill ? WEAPONS.rifle : a.unarmed || g.cinematic ? null : a.spec,
      );
      if (g.cinematic) g.scenes.direct(me, it);
      return;
    }
    const s = Math.sin(g.cam.yaw),
      c = Math.cos(g.cam.yaw),
      m = Math.max(1, Math.hypot(i.moveX, i.moveY)),
      x = i.moveX / m,
      y = i.moveY / m;
    it.mx = s * y - c * x;
    it.mz = c * y + s * x;
    it.run =
      i.down(Action.Run) || (i.usingPad && Math.hypot(i.moveX, i.moveY) > 0.93);
    it.jump = i.pressed(Action.Jump);
    it.roll = i.pressed(Action.Roll);
    it.aim = !a.unarmed && !me.driving && (i.aim || i.fire) && !me.rig.carrying;
    it.aimYaw = g.cam.yaw;
    it.aimPitch = g.cam.pitch;
    const look = wrapAngle(g.cam.yaw - me.yaw);
    me.rig.gaze = g.cinematic || Math.abs(look) > 2 ? 0 : look * 0.7;
    me.rig.reload = a.reloading > 0 ? 1 - a.reloading / a.spec.reload : -1;

    if (g.air.jet) {
      me.equip(null);
      g.air.pilot(dt);
      return;
    }
    if (me.vehicle && me.seat === 'driver') {
      const v = me.vehicle,
        nitro = i.down(Action.Nitro) && i.throttle >= 0;
      v.input = {
        throttle: nitro ? 1 : i.throttle,
        steer: i.steer,
        handbrake: i.down(Action.Handbrake),
        nitro,
      };
      if (v.nitro.on) g.tips.add('nitro');
      else if (v.speed > 12 && !g.tips.has('nitro')) {
        g.tips.add('nitro');
        g.hud.hint(t('[Shift] nitro: hold it for super speed.'));
      }
    }
    if (!me.canopy) {
      this.interact();
      this.weapons(it, dt);
    }
    if (i.pressed(Action.Swap)) g.swapHero();
    if (i.pressed(Action.Overdrive)) g.startOverdrive();
    if (i.pressed(Action.Orders)) {
      g.brain.orders = g.brain.orders === 'follow' ? 'hold' : 'follow';
      g.hud.toast(
        t(
          g.brain.orders === 'follow'
            ? 'Partner: follow me'
            : 'Partner: hold here',
        ),
      );
    }
    if (me.vehicle && i.pressed(Action.Horn)) {
      g.audio.play('horn', {gap: 0.4});
      for (const p of g.pedestrians.list)
        if (p.pos.distanceTo(me.pos) < 18 && !p.gun) p.panic = 2;
    }
    if (me.vehicle && i.pressed(Action.Radio)) g.cycleRadio();
  }

  private interact() {
    const g = this.game,
      me = g.player,
      use = g.input.pressed(Action.Use);
    if (me.vehicle) {
      if (use && Math.abs(me.vehicle.speed) < 14) {
        g.audio.play('door');
        me.leaveSeat();
      }
      return;
    }
    if (g.partner.down && me.pos.distanceTo(g.partner.pos) < 2.2) {
      g.prompt = t('[E] Revive {name}', {name: g.partner.name});
      if (use) {
        me.rig.once('Kneel', 1.5, 0.9);
        g.partner.revive(60);
        g.events.emit('partnerRevived', null);
      }
      return;
    }
    if (g.missions.offers) return; // the key takes what the mission asks for, not the van parked beside it
    const box = g.nearMailbox(2.6);
    if (box) {
      g.prompt = t('[E] Open the drop box');
      if (use) g.useMailbox(box);
      return;
    }
    const v = g.vehicles.nearest(
      me.pos,
      3.2,
      c => c.burn <= 0 && (g.canBorrow || !c.owned),
    );
    if (!v) {
      if (g.vehicles.nearest(me.pos, 3.2, c => c.owned))
        g.prompt = t('This car has an owner. We have a van.');
      return;
    }
    g.prompt = t(v.owned ? '[E] Borrow the {car}' : '[E] Drive the {car}', {
      car: t(v.spec.name),
    });
    if (use && v.spec.air && g.calm?.on) {
      g.hud.toast(
        t('No air under the wings. Nothing flies here until the wind is back.'),
        'bad',
      );
      return;
    }
    if (use) {
      if (v.lane) v.warm = 1;
      /* taken with its engine running */ if (v.owned) {
        v.owned = false;
        g.pedestrians.handOver(v);
      }
      v.lane = null;
      v.settle = 0;
      g.audio.play('door');
      me.enter(v, 'driver');
      if (v.spec.air) {
        g.cam.yaw = v.s.yaw;
        g.cam.pitch = 0.02;
        g.hud.hint(
          t(
            g.air.fitted
              ? '[W] faster   [S] slower   [Mouse] steer   [Shift] afterburner   [Left mouse] fire   [1] cannon   [2] rockets   [3] laser   [Right mouse] cockpit'
              : '[W] faster   [S] slower   [Mouse] steer   [Shift] afterburner   [Left mouse] fire   [1] cannon   [2] rockets   [Right mouse] cockpit',
          ),
        );
        return;
      }
      if (!g.tips.has('swap') && g.invaded) {
        g.tips.add('swap');
        g.hud.hint(
          t('[Tab] swap heroes: your partner drives the route while you shoot'),
        );
      }
    }
  }

  private weapons(it: Intent, dt: number) {
    const g = this.game,
      me = g.player,
      i = g.input,
      a = g.arsenal;
    me.equip(a.unarmed ? null : a.spec);
    if (a.unarmed) return;
    if (me.driving) {
      if (i.fire && !this.wasFiring)
        g.hud.hint(
          t('Your partner shoots while you drive. [Tab] swaps seats.'),
        );
      this.wasFiring = i.fire;
      return;
    }
    WEAPON_ORDER.forEach((w, k) => {
      if (i.pressed(`w${k + 1}` as Action.Weapon1)) a.select(w);
    });
    if (i.pressed(Action.Next)) a.cycle(1);
    if (i.pressed(Action.Previous)) a.cycle(-1);
    if (!me.vehicle && i.pressed(Action.Reload) && a.startReload()) return;
    if (i.pressed(Action.Grenade) && a.grenades > 0 && !me.vehicle) {
      if (!g.settings.cheatAmmo) a.grenades--;
      const d = g.cam.forward(new THREE.Vector3());
      d.y += 0.12;
      g.combat.throwGrenade(me, d.normalize());
      me.yaw = g.cam.yaw;
      me.rig.once('Throw', 1.6, 0.5);
    }
    if (it.aim && g.input.usingPad) this.assist(dt);
    const fresh = i.fire && !this.wasFiring;
    this.wasFiring = i.fire;
    if (
      !i.fire ||
      !(a.spec.auto || fresh || g.overdrive > 0) ||
      me.rolling > 0.1 ||
      me.rig.carrying
    )
      return;
    const free = g.overdrive > 0 || g.settings.cheatAmmo;
    if (!(a.loaded[a.current]! > 0) && !free) {
      if (!a.startReload() && fresh && !(a.reserve[a.current]! > 0)) {
        g.voice.bark('b_ammo', 20);
        a.cycle(1);
      }
      return;
    }
    if (!a.tryFire(free)) return;
    const dir = g.cam.forward(new THREE.Vector3()),
      o = g.camera.position.clone(),
      skip = o.distanceTo(me.eye()) * 0.9;
    o.addScaledVector(dir, skip);
    let reach =
      g.world.collision.raycast(o.x, o.y, o.z, dir.x, dir.y, dir.z, 260)?.t ??
      260; // converge on what the crosshair covers
    for (const al of g.aliens.list)
      if (al.alive) {
        const h = al.hitTest(o, dir, reach);
        if (h) reach = h.t;
      }
    const from = me.eye(),
      aimAt = o.addScaledVector(dir, Math.max(reach, 2));
    g.combat.shoot(
      me,
      a.spec,
      from,
      aimAt.sub(from).normalize(),
      (g.overdrive > 0 ? 1.4 : 1) * g.career.power,
    );
    g.cam.recoil(a.spec.recoil * (me.aiming ? 0.7 : 1.1));
  }
  /** Gamepad-only aim friction toward the nearest target within a few degrees. */
  private assist(dt: number) {
    const g = this.game,
      e = g.camera.position,
      p = new THREE.Vector3();
    for (const al of g.aliens.list) {
      if (!al.alive) continue;
      al.aimPoint(p);
      const dy = wrapAngle(Math.atan2(p.x - e.x, p.z - e.z) - g.cam.yaw),
        dp =
          Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z)) - g.cam.pitch;
      if (Math.hypot(dy, dp) < 0.09) {
        g.cam.yaw += dy * 5 * dt;
        g.cam.pitch += dp * 5 * dt;
        return;
      }
    }
  }
}
