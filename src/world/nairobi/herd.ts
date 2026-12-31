import {AnimalKind, Source} from '../../core/enums.ts';
import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import {dampAngle, wrapAngle} from '../../core/math.ts';
import type {Alien} from '../../entities/aliens.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';
import {SHIP} from '../../world/mothership.ts';
import {Animal, SPECS} from './animals.ts';
import {HERDS, HORN, RALLY} from './layout.ts';

export interface Beast {
  readonly kind: AnimalKind;
  readonly herd: number;
  readonly i: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  sore: number;
}
interface Mind {
  mode: 'stand' | 'warn' | 'charge' | 'back';
  t: number;
  dx: number;
  dz: number;
  rest: number;
}
const NOTICE = 44,
  WARN = 1.4,
  NIGH = 85;
/** The ship over Nairobi took the animals. It hums a note that nobody else hears, and they stand in rows and look at it. Come too close and they charge, straight ahead, through whatever is in the way. Break what sends the note, and they remember who did this to them. */
export class Herd implements CityEffect {
  readonly beasts: Beast[] = [];
  /** A cutscene moves the animals itself. */ act:
    ((b: Beast, dt: number) => void) | null = null;
  private game: Game;
  private minds: Mind[] = HERDS.map(() => ({
    mode: 'stand',
    t: 0,
    dx: 0,
    dz: 1,
    rest: 0,
  }));
  private animals = new Map<Beast, Animal>();
  private time = 0;
  private call = 4;
  private told = false;
  private met = false;
  constructor(game: Game) {
    this.game = game;
    HERDS.forEach((h, k) => {
      for (let i = 0; i < h.n; i++)
        this.beasts.push({
          kind: h.kind,
          herd: k,
          i,
          x: h.x,
          y: 0,
          z: h.z,
          yaw: 0,
          speed: 0,
          sore: 0,
        });
    });
    for (const b of this.beasts) {
      const a = new Animal(game.assets, b.kind, 0.88 + ((b.i * 5) % 7) * 0.035);
      a.rig.update(b.i * 1.3);
      game.scene.add(a.rig.root);
      this.animals.set(b, a);
    }
    game.events.on('objectDestroyed', e => {
      if (e.id === 'horn') game.flags.add('horn');
    });
    this.settle();
  }
  private march(b: Beast, dt: number) {
    const a = this.animals.get(b)!,
      root = a.rig.root,
      c = this.game.camera.position;
    root.visible = Math.hypot(b.x - c.x, b.z - c.z) < 420;
    if (!root.visible) return;
    const free = this.free(b.herd);
    a.held = !free;
    root.position.set(b.x, b.y, b.z);
    root.rotation.y = b.yaw;
    a.move(b.speed, dt, free && b.i % 2 ? 'Eat' : 'Idle');
  }
  /** Whether a herd is its own again. */
  free(k: number) {
    const g = this.game,
      m = HERDS[k]!.master,
      i = g.missions?.index ?? 0;
    return (
      !g.scenes?.ship.visible ||
      i >= WAR.beam ||
      (m === 'horn' && i > 0) ||
      (m !== 'beam' && g.flags.has(m))
    );
  }
  /** Once all the spires are down, they come to the park. */
  get rally() {
    const g = this.game;
    return (
      g.missions?.index === 1 &&
      ['spire1', 'spire2', 'spire3'].every(s => g.flags.has(s))
    );
  }
  private home(k: number): readonly [number, number] {
    const h = HERDS[k]!;
    if (!this.rally || h.master === 'beam') return [h.x, h.z];
    const a = 0.7 + k * 1.57;
    return [RALLY[0] + Math.sin(a) * 34, RALLY[1] + Math.cos(a) * 34];
  }
  private slot(b: Beast): readonly [number, number] {
    const [x, z] = this.home(b.herd),
      h = HERDS[b.herd]!,
      s = SPECS[b.kind].gap,
      w = Math.ceil(Math.sqrt(h.n * 1.6)),
      a = Math.atan2(SHIP.x - x, SHIP.z - z + 0.01),
      u = ((b.i % w) - (w - 1) / 2) * s,
      v = -Math.floor(b.i / w) * s * 1.25;
    return [
      x + Math.cos(a) * u + Math.sin(a) * v,
      z - Math.sin(a) * u + Math.cos(a) * v,
    ];
  }
  settle() {
    this.act = null;
    this.met = false;
    for (const m of this.minds) {
      m.mode = 'stand';
      m.rest = 2;
    }
    for (const b of this.beasts) this.stand(b);
    this.draw();
  }
  private stand(b: Beast) {
    [b.x, b.z] = this.slot(b);
    b.y = this.game.world.height(b.x, b.z);
    b.yaw = Math.atan2(SHIP.x - b.x, SHIP.z - b.z);
    b.speed = 0;
  }
  update(dt: number) {
    this.time += dt;
    const g = this.game,
      me = g.player,
      i = g.missions.index,
      still = g.cinematic || g.air.flying || !!g.world.deck;
    if (this.act) {
      for (const b of this.beasts) {
        this.act(b, dt);
      }
      this.draw(dt);
      return;
    }
    if (
      !still &&
      i === 0 &&
      !g.flags.has('horn') &&
      g.invaded &&
      !g.aliens.structures.some(s => s.id === 'horn')
    )
      g.aliens
        .addStructure('horn', 'spire', HORN[0], HORN[1], 620, 1.6, 11)
        .mesh.scale.setScalar(0.33);
    if (this.rally && !this.met) {
      this.met = true;
      HERDS.forEach((h, k) => {
        if (h.master === 'beam') return;
        const [x, z] = this.home(k),
          a = Math.atan2(x - RALLY[0], z - RALLY[1]);
        for (const b of this.beasts)
          if (b.herd === k) {
            b.x = x + Math.sin(a) * 90 + (b.i % 4) * 3;
            b.z = z + Math.cos(a) * 90 + Math.floor(b.i / 4) * 3;
          }
      });
    }
    HERDS.forEach((h, k) => {
      const [x, z] = this.home(k),
        d = Math.hypot(me.pos.x - x, me.pos.z - z);
      if (d > 330) return;
      if (this.free(k)) this.roam(k, dt, still, d);
      else this.obey(k, dt, still, d, h.kind);
    });
    this.draw(dt);
  }
  private obey(
    k: number,
    dt: number,
    still: boolean,
    d: number,
    kind: AnimalKind,
  ) {
    const g = this.game,
      m = this.minds[k]!,
      s = SPECS[kind],
      me = g.player.pos,
      [x, z] = this.home(k);
    m.t -= dt;
    m.rest -= dt;
    if (
      m.mode === 'stand' &&
      !still &&
      d < NOTICE &&
      m.rest <= 0 &&
      !g.player.down
    ) {
      m.mode = 'warn';
      m.t = WARN;
      if (kind === AnimalKind.Elephant)
        g.audio.play('elephant', {at: me, vol: 0.9, rate: 0.9});
      else g.audio.play('alien_call', {at: me, vol: 0.6, rate: 0.4});
      if (!this.told) {
        this.told = true;
        g.hud.hint(
          t(
            'They charge in a straight line, through everything. Step aside, and let the aliens stand in the way.',
          ),
        );
      }
    } else if (m.mode === 'warn' && m.t <= 0) {
      const l = Math.hypot(me.x - x, me.z - z) || 1;
      m.mode = 'charge';
      m.dx = (me.x - x) / l;
      m.dz = (me.z - z) / l;
      m.t = Math.min(6, (l + 24) / s.run);
      g.audio.play('crash', {at: me, vol: 0.7, rate: 0.45});
      g.fx.shake = Math.max(g.fx.shake, 0.4);
    } else if (m.mode === 'charge' && (m.t <= 0 || still)) {
      m.mode = 'back';
      m.t = 14;
    }
    let away = 0;
    for (const b of this.beasts)
      if (b.herd === k) {
        if (m.mode === 'warn') {
          b.speed = 0;
          b.yaw = dampAngle(b.yaw, Math.atan2(me.x - b.x, me.z - b.z), 5, dt);
        } else if (m.mode === 'charge')
          this.run(b, Math.atan2(m.dx, m.dz), s.run, dt, true);
        else {
          const [sx, sz] = this.slot(b),
            q = Math.hypot(sx - b.x, sz - b.z);
          if (q > 0.7) {
            away++;
            this.run(
              b,
              Math.atan2(sx - b.x, sz - b.z),
              Math.min(s.run * 0.45, q * 1.5 + 0.4),
              dt,
              false,
            );
          } else {
            b.speed = 0;
            b.yaw = dampAngle(
              b.yaw,
              Math.atan2(SHIP.x - b.x, SHIP.z - b.z),
              3,
              dt,
            );
          }
        }
      }
    if (m.mode === 'back') {
      if (m.t <= 0)
        for (const b of this.beasts) if (b.herd === k) this.stand(b);
      if (!away || m.t <= 0) {
        m.mode = 'stand';
        m.rest = 5;
      }
    }
  }
  /** Free: they go for whoever held them, and otherwise they graze. */
  private roam(k: number, dt: number, still: boolean, d: number) {
    if (
      HERDS[k]!.kind === AnimalKind.Elephant &&
      d < 120 &&
      (this.call -= dt) < 0
    ) {
      this.call = 9 + Math.random() * 14;
      const [cx, cz] = this.home(k);
      this.game.audio.play('elephant', {
        at: new THREE.Vector3(cx, this.game.player.pos.y, cz),
        vol: 0.8,
        rate: 0.85,
      });
    }
    const g = this.game,
      [x, z] = this.home(k),
      foes =
        still || d > 200
          ? []
          : g.aliens.list.filter(
              a =>
                a.alive &&
                !a.hidden &&
                !a.spec.fly &&
                Math.hypot(a.pos.x - x, a.pos.z - z) < NIGH,
            );
    for (const b of this.beasts)
      if (b.herd === k) {
        const s = SPECS[b.kind];
        let best: Alien | null = null,
          bd = 1e9;
        for (const a of foes) {
          const q =
            Math.hypot(a.pos.x - b.x, a.pos.z - b.z) + ((b.i * 7) % 5) * 4;
          if (q < bd) {
            bd = q;
            best = a;
          }
        }
        if (best) {
          const at = Math.atan2(best.pos.x - b.x, best.pos.z - b.z),
            off = wrapAngle(at - b.yaw),
            turn = Math.max(-2.6 * dt, Math.min(2.6 * dt, off));
          this.run(
            b,
            b.yaw + turn,
            s.run * (Math.abs(off) > 1.2 ? 0.6 : 0.95),
            dt,
            true,
            99,
          );
          continue;
        }
        const a = b.i * 2.4 + Math.floor(this.time / 14 + b.i * 0.37) * 1.9,
          r = 4 + ((b.i * 5) % 7) * 2.2,
          tx = x + Math.sin(a) * r,
          tz = z + Math.cos(a) * r,
          q = Math.hypot(tx - b.x, tz - b.z);
        if (q > 1.2)
          this.run(
            b,
            Math.atan2(tx - b.x, tz - b.z),
            q > 26 ? s.run * 0.8 : s.walk,
            dt,
            false,
          );
        else b.speed = 0;
      }
  }
  private run(
    b: Beast,
    yaw: number,
    speed: number,
    dt: number,
    hard: boolean,
    turn = 5,
  ) {
    const g = this.game,
      s = SPECS[b.kind];
    b.yaw = dampAngle(b.yaw, yaw, turn, dt);
    b.speed += (speed - b.speed) * Math.min(1, dt * 4);
    const p = {
      x: b.x + Math.sin(b.yaw) * b.speed * dt,
      y: b.y,
      z: b.z + Math.cos(b.yaw) * b.speed * dt,
    };
    for (const o of this.beasts)
      if (o !== b && o.herd === b.herd) {
        const dx = p.x - o.x,
          dz = p.z - o.z,
          q = Math.hypot(dx, dz),
          min = s.r * 1.7;
        if (q < min && q > 0.01) {
          p.x += (dx / q) * (min - q) * 0.2;
          p.z += (dz / q) * (min - q) * 0.2;
        }
      }
    g.world.collision.resolve(p, s.r * 0.8, 1.7);
    b.x = p.x;
    b.z = p.z;
    b.y = g.world.height(b.x, b.z);
    b.sore -= dt;
    if (!hard || b.sore > 0 || b.speed < 4) return;
    for (const a of g.aliens.list)
      if (
        a.alive &&
        !a.spec.fly &&
        Math.hypot(a.pos.x - b.x, a.pos.z - b.z) < s.r + a.spec.radius + 0.5
      ) {
        b.sore = 0.8;
        g.aliens.damage(a, s.hit * 4.5, Source.Ally);
        g.audio.play('crash', {at: a.pos, vol: 0.7, rate: 0.8, gap: 0.1});
        g.fx.gore(a.aimPoint(new THREE.Vector3()), 0x62ff9a);
        return;
      }
    if (this.free(b.herd)) return;
    for (const h of [g.player, g.partner]) {
      const v = h.vehicle;
      if (
        Math.hypot(h.pos.x - b.x, h.pos.z - b.z) > s.r + (v ? 1.9 : 0.7) ||
        h.pos.y > b.y + 3.5
      )
        continue;
      b.sore = 1.6;
      g.audio.play('crash', {at: h.pos, vol: 0.9, rate: 0.7, gap: 0.1});
      if (v) {
        g.vehicles.damage(v, s.hit * 1.5);
        v.s.vx += Math.sin(b.yaw) * 4;
        v.s.vz += Math.cos(b.yaw) * 4;
      } else {
        h.hurt(s.hit * 0.7);
        h.vel.x += Math.sin(b.yaw) * 9;
        h.vel.z += Math.cos(b.yaw) * 9;
      }
      if (h === g.player) g.fx.shake = 0.7;
    }
  }
  private draw(dt = 0) {
    for (const b of this.beasts) this.march(b, dt);
  }
}
