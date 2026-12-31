import {AlienKind, Source} from '../core/enums.ts';
import aliens from '../config/aliens.json' with {type: 'json'};
import {CITY} from '../config.ts';
import type {RoutePoint} from '../world/roads.ts';
import * as THREE from 'three';
import {clamp, damp, dampAngle} from '../core/math.ts';
import type {Game} from '../game.ts';
import {t} from '../i18n/i18n.ts';
import type {Foe} from './foe.ts';
import {Rig} from './rig.ts';
import {domeFrag, domeVert} from '../shaders/index.ts';

interface AlienSpec {
  model: string;
  scale: number;
  health: number;
  speed: number;
  radius: number;
  height: number;
  fly: number;
  melee: number;
  shot: {
    dmg: number;
    every: number;
    burst: number;
    speed: number;
    range: number;
    spread: number;
    size: number;
  } | null;
  keep: number;
  cash: number;
  clips: {
    idle: string;
    walk: string;
    run: string;
    attack: string;
    death: string;
  };
  /** Too big to die quietly: gets a health bar and its own music. */
  boss?: string;
  /** Runs at people and blows up: damage and radius. */ blast?: [
    dmg: number,
    r: number,
  ];
  /** Fades out of sight until it strikes or is hit. */ cloak?: boolean;
  /** One aimed shot at a time, after `charge` seconds in which its line of fire can be seen. */
  beam?: {dmg: number; charge: number; every: number; range: number};
  /** Walks straight through houses. */ wade?: boolean;
  /** Radius of the shield it holds over other aliens. */ ward?: number;
  /** Colour of each material, how bright it glows, and in which colour if not its own. */ tint?: Record<
    string,
    [color: number, glow: number, light: number]
  >;
  /** For long bodies on many legs: how far before and behind the middle they can be hit. In front is the head, their weak point. */
  long?: number;
  /** Metres per second at which the feet of the walk and the run do not slide. */ gait?: [
    walk: number,
    run: number,
  ];
  /** Metres between footfalls and body weight, a person being 1. Nothing for those that fly. */
  tread?: {stride: number; weight: number};
}
type AlienFile = Record<
  AlienKind,
  Omit<AlienSpec, 'tint'> & {
    tint?: Record<string, [color: string, glow: number, light?: string]>;
  }
>;
const hex = (c: string) => parseInt(c.slice(1), 16);
export const ALIENS = Object.fromEntries(
  Object.entries(aliens as unknown as AlienFile).map(([kind, {tint, ...a}]) => [
    kind,
    {
      ...a,
      ...(tint && {
        tint: Object.fromEntries(
          Object.entries(tint).map(([material, [color, glow, light]]) => [
            material,
            [hex(color), glow, hex(light ?? color)],
          ]),
        ),
      }),
    },
  ]),
) as Record<AlienKind, AlienSpec>;
/** What a shield leaves of the damage done to the aliens under it. */
const WARDED = 0.1;
const DOME = new THREE.SphereGeometry(1, 32, 16),
  BARREL = new THREE.CylinderGeometry(0.07, 0.13, 2.4, 10).rotateX(Math.PI / 2),
  COIL = new THREE.TorusGeometry(0.17, 0.045, 6, 14),
  COIL_SKIN = new THREE.MeshBasicMaterial({
    color: new THREE.Color(3.4, 0.4, 2.6),
  }),
  GUNMETAL = new THREE.MeshStandardMaterial({
    color: 0x1a2430,
    roughness: 0.4,
    metalness: 0.6,
  });
const domeSkin = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {t: {value: 0}, hit: {value: 0}},
    vertexShader: domeVert,
    fragmentShader: domeFrag,
  });

export class Alien {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  readonly rig: Rig;
  readonly kind: AlienKind;
  readonly spec: AlienSpec;
  health: number;
  yaw = 0;
  alive = true;
  dying = 0;
  wave = '';
  /** Damage done to it while its time stood still, and by whom. */ owed = 0;
  owedBy: Source = Source.None;
  private cool: number;
  private burst = 0;
  private windup = 0;
  private strafe = Math.random() < 0.5 ? 1 : -1;
  private think = 0;
  private sees = false;
  private stuck = 0;
  private alt: number;
  private foe: Foe | null = null;
  private pace = 0;
  /** 1 in plain sight, 0 gone. */ seen = 1;
  /** Seconds until it goes off, once it is close enough. */ private fuse = 0;
  private charge = 0;
  /** Seconds it stands still to shoot. */ private brace = 0;
  private aim = new THREE.Vector3();
  readonly dome: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null =
    null;
  constructor(game: Game, kind: AlienKind, x: number, z: number) {
    this.kind = kind;
    this.spec = ALIENS[kind];
    this.health = this.spec.health * game.difficulty.alienHealth;
    this.cool = 0.8 + Math.random() * 2;
    this.rig = new Rig(
      game.assets,
      this.spec.model,
      game.assets.animations(this.spec.model),
      this.spec.scale,
      (n, m) => {
        const c = this.spec.tint?.[n];
        if (this.spec.cloak) {
          m.transparent = true;
          m.depthWrite = true;
        }
        if (c) {
          m.color.set(c[0]);
          if (c[1]) {
            m.emissive.set(c[2]);
            m.emissiveIntensity = c[1];
            if (c[1] < 1)
              m.emissiveMap ??=
                m.map; /* a faint shine of the skin itself, to be seen at night */
          }
        }
      },
    );
    this.alt = this.spec.fly ? this.spec.fly * (0.75 + Math.random() * 0.5) : 0;
    this.pos.set(x, game.world.height(x, z) + this.alt, z);
    game.scene.add(this.rig.root);
    if (this.spec.ward) {
      this.dome = new THREE.Mesh(DOME, domeSkin());
      this.dome.scale.setScalar(this.spec.ward);
      this.dome.renderOrder = 3;
      this.rig.root.add(this.dome);
    }
    if (this.spec.beam) {
      const gun = new THREE.Group(),
        b = new THREE.Mesh(BARREL, GUNMETAL);
      b.castShadow = true;
      gun.add(b);
      for (const z of [-0.5, 0, 0.5, 1]) {
        const c = new THREE.Mesh(COIL, COIL_SKIN);
        c.position.z = z;
        gun.add(c);
      }
      gun.position.set(0, this.spec.height * 0.72, 0.9);
      this.rig.root.add(gun);
    }
    if (this.spec.cloak) this.seen = 0;
  }
  /** Nobody aims at what they cannot see. */
  get hidden() {
    return this.seen < 0.35;
  }
  farFrom(p: THREE.Vector3) {
    return this.pos.distanceTo(p) > 160;
  }
  aimPoint(out: THREE.Vector3) {
    return out
      .copy(this.pos)
      .setY(this.pos.y + this.spec.height * (this.spec.boss ? 0.68 : 0.62));
  }
  /** Ray vs upright capsule approximated by a cylinder; returns distance and whether it was a weak-point hit. */
  hitTest(
    o: THREE.Vector3,
    d: THREE.Vector3,
    max: number,
  ): {t: number; weak: boolean} | null {
    const l = this.spec.long,
      r = this.spec.radius;
    if (!l) return this.drum(o, d, max, 0, r);
    const head = this.drum(o, d, max, l, r * 0.62, 0.62),
      rest = this.drum(o, d, max, 0, r) ?? this.drum(o, d, max, -l, r * 0.75);
    return head && (!rest || head.t <= rest.t)
      ? {t: head.t, weak: true}
      : rest && {t: rest.t, weak: false};
  }
  private drum(
    o: THREE.Vector3,
    d: THREE.Vector3,
    max: number,
    ahead: number,
    r: number,
    top = 1,
  ): {t: number; weak: boolean} | null {
    const px = this.pos.x + Math.sin(this.yaw) * ahead,
      pz = this.pos.z + Math.cos(this.yaw) * ahead,
      dx = px - o.x,
      dz = pz - o.z,
      hl = d.x * d.x + d.z * d.z || 1e-6,
      t = (dx * d.x + dz * d.z) / hl;
    if (t < 0 || t > max) return null;
    const cx = o.x + d.x * t - px,
      cz = o.z + d.z * t - pz,
      m2 = cx * cx + cz * cz;
    if (m2 > r * r) return null;
    const te = Math.max(0, t - Math.sqrt((r * r - m2) / hl)),
      y = o.y + d.y * te - this.pos.y;
    return y > -0.2 && y < this.spec.height * top
      ? {t: te, weak: y > this.spec.height * 0.66}
      : null;
  }

  update(g: Game, dt: number): boolean {
    const s = this.spec,
      r = this.rig;
    if (!this.alive) {
      this.dying += dt;
      if (s.fly) {
        this.vel.y -= 14 * dt;
        this.pos.y = Math.max(
          g.world.height(this.pos.x, this.pos.z),
          this.pos.y + this.vel.y * dt,
        );
      }
      if (!r.has(s.clips.death))
        r.topple(Math.min(1, this.dying / 0.7), s.radius, !!s.long);
      r.root.position.copy(this.pos);
      if (this.dying > 2.4) r.root.position.y -= (this.dying - 2.4) * 1.2;
      r.update(dt);
      return this.dying < 4;
    }
    const think = (this.think -= dt) <= 0;
    if (think || !this.foe || this.foe.down)
      this.foe = g.nearestFoe(this.pos, this.wave !== '');
    const foe = this.foe,
      t = foe.eye(),
      dx = t.x - this.pos.x,
      dz = t.z - this.pos.z,
      d = Math.hypot(dx, dz) || 1,
      face = Math.atan2(dx, dz);
    if (think) {
      this.think = 0.3 + Math.random() * 0.3;
      const e = this.aimPoint(new THREE.Vector3());
      this.sees =
        d <
          Math.min(g.sight, s.beam?.range ?? (s.boss ? s.shot!.range : 110)) &&
        g.world.collision.clear(e.x, e.y, e.z, t.x, t.y, t.z);
      if (Math.random() < 0.18) this.strafe *= -1;
    }
    let mx = 0,
      mz = 0,
      speed = s.speed;
    const ux = dx / d,
      uz = dz / d;
    if (
      !this.sees ||
      d >
        (s.shot
          ? s.boss
            ? s.shot.range * 0.8
            : Math.min(s.shot.range * 0.8, 36)
          : s.beam
            ? 80
            : s.ward
              ? 34
              : 0) +
          0.1
    ) {
      mx = ux;
      mz = uz;
      if (d > 30) speed *= 1.35;
    } else if (d < s.keep * 0.6) {
      mx = -ux;
      mz = -uz;
    } else {
      mx = uz * this.strafe * 0.6;
      mz = -ux * this.strafe * 0.6;
    }
    if (CITY && !this.sees && d > 9 && !s.boss) {
      const w = this.wayTo(g, foe.pos, dt);
      if (w) {
        const ex = w[0] - this.pos.x,
          ez = w[1] - this.pos.z,
          l = Math.hypot(ex, ez) || 1;
        mx = ex / l;
        mz = ez / l;
      }
    }
    if (s.melee && !s.shot && d < s.radius + 1.3) {
      mx = mz = 0;
    }
    if (this.fuse > 0 || this.charge > 0) {
      mx = mz = 0;
    }
    for (const o of g.aliens.list)
      if (o !== this && o.alive) {
        const ex = this.pos.x - o.pos.x,
          ez = this.pos.z - o.pos.z,
          q = Math.hypot(ex, ez),
          min = s.radius + o.spec.radius + 0.6;
        if (q < min && q > 0.01) {
          mx += (ex / q) * 0.9;
          mz += (ez / q) * 0.9;
        }
      }
    if (
      CITY &&
      this.wave &&
      !s.boss &&
      !g.world.deck &&
      !(
        g.world.collision.roofs &&
        this.pos.y > g.world.height(this.pos.x, this.pos.z) + 3
      )
    )
      this.rescue(g, d, dt);
    if (this.stuck > 0.4) {
      const mm = mx;
      mx = mz * this.strafe;
      mz = -mm * this.strafe;
    }
    if (this.windup > 0 && s.melee && !s.shot) speed *= 0.3;
    if ((this.brace -= dt) > 0) speed *= 0.2;
    if (
      g.world.collision.sea > 0 &&
      !s.fly &&
      !g.world.deck &&
      g.world.collision.depth(this.pos.x, this.pos.z) > 0.6
    )
      speed *= 0.6; // they wade, too
    this.vel.x = damp(this.vel.x, mx * speed, 5, dt);
    this.vel.z = damp(this.vel.z, mz * speed, 5, dt);
    const bx = this.pos.x,
      bz = this.pos.z;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    let ground = Math.max(
      g.world.collision.floor(this.pos.x, this.pos.z, this.pos.y),
      s.fly ? 0 : -1,
    );
    if (g.world.collision.roofs) {
      if (s.fly) {
        if (d < 80) ground = Math.max(ground, g.player.pos.y - 1);
      } else if (ground < this.pos.y - 0.7)
        ground = Math.max(ground, this.pos.y - 9 * dt);
    } // they float down from a roof, and drones follow up to it
    const col = {x: this.pos.x, y: this.pos.y, z: this.pos.z};
    if (!s.wade) g.world.collision.resolve(col, s.radius, s.height);
    this.pos.x = col.x;
    this.pos.z = col.z;
    this.stuck =
      Math.hypot(this.pos.x - bx, this.pos.z - bz) <
        Math.hypot(this.vel.x, this.vel.z) * dt * 0.35 &&
      Math.hypot(mx, mz) > 0.3
        ? this.stuck + dt
        : Math.max(0, this.stuck - dt * 0.5);
    this.pos.y = s.fly
      ? damp(
          this.pos.y,
          ground + this.alt + Math.sin(g.time * 1.8 + this.alt * 9) * 0.6,
          2.5,
          dt,
        )
      : ground;
    this.yaw = dampAngle(
      this.yaw,
      this.sees || d < 20 ? face : Math.atan2(this.vel.x, this.vel.z),
      6,
      dt,
    );

    this.cool -= dt;
    if (s.shot && this.sees && d < s.shot.range && this.cool <= 0) {
      if (this.burst === 0) {
        this.burst = s.shot.burst;
        if (s.long) {
          r.once(s.clips.attack, 2, 1.1);
          this.brace = 1.1;
        } else r.once(s.clips.attack, 1.4, 0.45);
      }
      const lead = foe.vehicle ? 0.8 : 0.35,
        ft = d / s.shot.speed,
        vx = foe.vehicle ? foe.vehicle.s.vx : foe.vel.x,
        vz = foe.vehicle ? foe.vehicle.s.vz : foe.vel.z;
      const from = this.aimPoint(new THREE.Vector3()).addScaledVector(
          new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)),
          s.radius + 0.3,
        ),
        dir = new THREE.Vector3(
          t.x + vx * ft * lead,
          t.y - 0.35,
          t.z + vz * ft * lead,
        )
          .sub(from)
          .normalize();
      dir.x += (Math.random() - 0.5) * s.shot.spread * 2;
      dir.y += (Math.random() - 0.5) * s.shot.spread;
      dir.z += (Math.random() - 0.5) * s.shot.spread * 2;
      g.combat.plasma(
        from,
        dir.normalize().multiplyScalar(s.shot.speed),
        s.shot.dmg,
        s.shot.size,
        this.kind === AlienKind.Walker ? 3 : s.boss ? 3.6 : 0,
      );
      this.burst--;
      this.cool =
        this.burst > 0
          ? 0.16
          : s.shot.every *
            (0.8 + Math.random() * 0.5) *
            g.difficulty.alienCadence;
    }
    if (
      s.melee &&
      d < s.radius + 2 &&
      this.windup <= 0 &&
      (s.shot === null || this.cool > 0.5)
    ) {
      this.windup = 0.95;
      r.release();
      r.once(s.shot ? 'Attack' : s.clips.attack, 1.1, 0.8);
    }
    if (this.windup > 0) {
      const w = this.windup;
      this.windup -= dt;
      if (w > 0.5 && this.windup <= 0.5 && d < s.radius + 2.6) {
        if (foe.vehicle) g.vehicles.damage(foe.vehicle, s.melee * 1.3);
        foe.hurt(s.melee * (foe.vehicle ? 0.3 : 1));
        if (!foe.vehicle) {
          foe.vel.x += ux * 9;
          foe.vel.z += uz * 9;
        }
        g.fx.shake += 0.5;
        g.audio.play('crash', {at: this.pos, vol: 0.6});
      }
    }
    if (s.blast) this.burstNear(g, d, dt);
    if (s.beam) this.lance(g, foe, d, dt);
    if (s.cloak) this.cloak(g, d, dt);
    if (this.dome) {
      const u = this.dome.material.uniforms;
      u.t!.value = g.time;
      u.hit!.value = Math.max(0, u.hit!.value - dt * 3);
    }
    const sp = Math.hypot(this.vel.x, this.vel.z);
    const fast = sp > s.speed * 0.8 && !s.fly;
    r.play(
      sp < 0.5 ? s.clips.idle : fast ? s.clips.run : s.clips.walk,
      0.2,
      sp < 0.5
        ? 1
        : s.gait
          ? clamp(sp / s.gait[fast ? 1 : 0], 0.3, 3)
          : clamp(sp / s.speed, 0.6, 1.4),
    );
    const tread = s.tread;
    if (tread && sp > 0.5 && (this.pace -= sp * dt) < 0) {
      this.pace = tread.stride;
      g.steps.fall(this.pos, {
        force: clamp(sp / s.speed, 0.2, 1),
        weight: tread.weight,
      });
    }
    r.root.position.copy(this.pos);
    r.root.rotation.y = this.yaw;
    r.update(dt);
    return true;
  }
  private rest = {x: 0, z: 0, t: 0, n: 0};
  /** Behind a quay or in a closed yard it would wait for ever, and the wave would never end: after a while without getting anywhere it goes to the nearest street, and then to one near its target. */
  private rescue(g: Game, d: number, dt: number) {
    const r = this.rest;
    if (
      (this.sees && (this.spec.shot || this.spec.beam || this.spec.ward)) ||
      d < 8 ||
      Math.hypot(this.pos.x - r.x, this.pos.z - r.z) > 6
    ) {
      r.x = this.pos.x;
      r.z = this.pos.z;
      r.t = 0;
      return;
    }
    if ((r.t += dt) < 9) return;
    r.t = 0;
    const at = r.n++ && this.foe ? this.foe.pos : this.pos,
      q = g.world.roads.nearestPoint(
        at.x + (r.n > 1 ? this.strafe * 22 : 0),
        at.z,
      );
    this.pos.x = q.x;
    this.pos.z = q.z;
    this.vel.set(0, 0, 0);
    this.wayT = 0;
  }
  private way: RoutePoint[] = [];
  private wayT = 0;
  /** In the city they cannot walk straight at anyone: the next corner of the way there through the streets. */
  private wayTo(
    g: Game,
    to: THREE.Vector3,
    dt: number,
  ): RoutePoint | undefined {
    if ((this.wayT -= dt) < 0) {
      this.wayT = 1.5 + Math.random();
      this.way = g.world.roads
        .route(this.pos.x, this.pos.z, to.x, to.z)
        .slice(1);
    }
    while (
      this.way.length > 1 &&
      Math.hypot(this.way[0]![0] - this.pos.x, this.way[0]![1] - this.pos.z) <
        2.5 + this.spec.radius
    )
      this.way.shift();
    return this.way[0];
  }
  /** Mites: a short warning, then the bang. Shooting one early sets it off where it stands, next to its friends. */
  private burstNear(g: Game, d: number, dt: number) {
    if (this.fuse > 0) {
      if ((this.fuse -= dt) <= 0) g.aliens.damage(this, 9999, Source.None);
      else if (Math.random() < dt * 30)
        g.fx.burst(this.aimPoint(V), 1, 2, {
          life: 0.2,
          s0: 0.3,
          s1: 0.05,
          color: 0xff6a20,
          power: 5,
        });
      return;
    }
    if (d < 2.3) {
      this.fuse = 0.5;
      g.audio.play('mite', {at: this.pos, vol: 0.9});
    }
  }
  /** Lancers: the thin line follows its target and stops moving just before the shot, which is the moment to be somewhere else. */
  private lance(g: Game, foe: Foe, d: number, dt: number) {
    const b = this.spec.beam!,
      from = this.aimPoint(V).add(
        W.set(Math.sin(this.yaw) * 2, 0.25, Math.cos(this.yaw) * 2),
      ),
      to = foe.vehicle
        ? W.copy(foe.vehicle.root.position).setY(foe.vehicle.s.y + 0.8)
        : foe.eye(W).setY(W.y - 0.45);
    if (this.charge <= 0) {
      if (this.sees && d < b.range && this.cool <= 0) {
        this.charge = b.charge;
        this.aim.copy(to);
        g.audio.play('charge', {at: this.pos, range: 170, vol: 0.9});
      }
      return;
    }
    if (this.charge > 0.38) this.aim.lerp(to, 1 - Math.exp(-5 * dt));
    this.charge -= dt;
    const dir = X.copy(this.aim).sub(from).normalize(),
      len =
        g.world.collision.raycast(
          from.x,
          from.y,
          from.z,
          dir.x,
          dir.y,
          dir.z,
          b.range,
        )?.t ?? b.range;
    if (this.charge > 0) {
      const k = 1 - this.charge / b.charge;
      g.fx.tracer(
        from,
        Y.copy(from).addScaledVector(dir, len),
        0xff2bd0,
        0.012 + k * 0.03,
        0.05,
      );
      return;
    }
    this.cool =
      b.every * (0.8 + Math.random() * 0.4) * g.difficulty.alienCadence;
    this.rig.once(this.spec.clips.attack, 1.2, 0.5);
    g.audio.play('lance', {at: this.pos, range: 260, vol: 1.1});
    g.fx.tracer(
      from,
      Y.copy(from).addScaledVector(dir, len),
      0xff7be6,
      0.22,
      0.28,
    );
    g.fx.impact(Y, true);
    g.fx.burst(Y, 12, 6, {
      life: 0.4,
      s0: 0.35,
      s1: 0.05,
      color: 0xff2bd0,
      power: 5,
    });
    for (const h of g.foes()) {
      if (h.down) continue;
      const c = h.vehicle
          ? W.copy(h.vehicle.root.position).setY(h.vehicle.s.y + 0.8)
          : h.eye(W).setY(W.y - 0.5),
        t = clamp(Z.copy(c).sub(from).dot(dir), 0, len + 1);
      if (
        Z.copy(from).addScaledVector(dir, t).distanceTo(c) >
        (h.vehicle ? h.vehicle.spec.width * 0.8 : 0.75)
      )
        continue;
      if (h.vehicle) g.vehicles.damage(h.vehicle, b.dmg * 1.4);
      h.hurt(b.dmg * (h.vehicle ? 0.25 : 1));
    }
  }
  /** Stalkers: a shimmer at a distance, plain to see when they strike, when they are hurt, and when a car's lights are on them. */
  private cloak(g: Game, d: number, dt: number) {
    const shown = this.windup > 0 || d < 3.2 || this.shock > 0,
      was = this.seen;
    this.shock -= dt;
    this.seen = damp(this.seen, shown ? 1 : 0, shown ? 12 : 1.6, dt);
    if (was < 0.4 && this.seen >= 0.4)
      g.audio.play('cloak', {at: this.pos, vol: 0.8, gap: 0.3});
    this.rig.fade(
      0.07 +
        0.93 * this.seen +
        (d < 26 ? 0.07 * (0.5 + 0.5 * Math.sin(g.time * 9 + this.pos.x)) : 0),
    );
  }
  /** Seconds a hit keeps it visible. */
  private shock = 0;
  reveal() {
    this.shock = 1.6;
  }
}

const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  Z = new THREE.Vector3();

/** A destructible alien building (spires, shield nodes). */
export interface Structure {
  id: string;
  pos: THREE.Vector3;
  health: number;
  max: number;
  radius: number;
  height: number;
  mesh: THREE.Object3D;
}

const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!;
/** Owns every hostile thing, plus the "threat" director that sends patrols once the island has fallen. */
export class AlienSystem {
  readonly list: Alien[] = [];
  readonly structures: Structure[] = [];
  threat = 0;
  patrols = false;
  /** Patrols may bring the kinds that arrived later in the war. */ veterans = false;
  private game: Game;
  private t = 8;
  constructor(game: Game) {
    this.game = game;
    game.events.on('shotFired', e => {
      this.threat = Math.min(5, this.threat + e.loud * 0.012);
    });
    game.events.on('alienKilled', () => {
      this.threat = Math.min(5, this.threat + 0.12);
    });
  }
  spawn(kind: AlienKind, x: number, z: number, wave = '', pod = false): Alien {
    [x, z] = this.game.world.outdoors(x, z);
    const p = {x, y: this.game.world.height(x, z) + 0.5, z};
    this.game.world.collision.resolve(p, ALIENS[kind].radius + 0.3, 3);
    const a = new Alien(this.game, kind, p.x, p.z);
    a.wave = wave;
    this.list.push(a);
    if (pod) {
      this.game.fx.explosion(a.pos.clone(), 2.5, true);
      this.game.audio.play('explosion', {at: a.pos, vol: 0.5, range: 220});
      this.game.fx.tracer(
        a.pos.clone().add(new THREE.Vector3(20, 160, 10)),
        a.pos,
        0xb04dff,
        0.5,
        0.45,
      );
    }
    return a;
  }
  addStructure(
    id: string,
    model: string,
    x: number,
    z: number,
    health: number,
    radius: number,
    height: number,
  ): Structure {
    const mesh = this.game.assets.model(model),
      y = this.game.world.height(x, z);
    mesh.position.set(x, y, z);
    this.game.scene.add(mesh);
    const s = {
      id,
      pos: mesh.position.clone(),
      health,
      max: health,
      radius,
      height,
      mesh,
    };
    this.structures.push(s);
    return s;
  }
  nearestVisible(from: THREE.Vector3, r: number): Alien | null {
    let best: Alien | null = null,
      bd = r;
    const p = new THREE.Vector3();
    for (const a of this.list)
      if (a.alive && !a.hidden) {
        const d = a.pos.distanceTo(from);
        if (d < bd) {
          a.aimPoint(p);
          if (
            this.game.world.collision.clear(
              from.x,
              from.y,
              from.z,
              p.x,
              p.y,
              p.z,
            )
          ) {
            best = a;
            bd = d;
          }
        }
      }
    return best;
  }
  damage(a: Alien, amount: number, by: Source) {
    if (
      by !== 'none' &&
      this.game.still.rate(a.pos.x, a.pos.y, a.pos.z) < 0.5
    ) {
      a.owed = Math.min(
        a.owed + amount,
        a.spec.health * (a.spec.boss ? 0.35 : 2),
      );
      a.owedBy = by;
      return;
    } // it will feel this as soon as time goes on
    const byPlayer = by === Source.Player;
    if (!a.alive) return;
    if (!a.spec.ward && amount < 1e4) {
      const w = this.wardOver(a);
      if (w) {
        amount *= WARDED;
        w.dome!.material.uniforms.hit!.value = 1;
        this.game.audio.play('ward', {at: a.pos, vol: 0.5, gap: 0.09});
        if (byPlayer && !this.game.tips.has('ward')) {
          this.game.tips.add('ward');
          this.game.hud.hint(
            t(
              'A Warden is shielding them. Shoot it down first: it floats above the dome.',
            ),
          );
        }
      }
    }
    a.health -= amount;
    a.rig.hitFlash();
    a.reveal();
    if (a.health > 0) {
      if (!a.spec.boss && Math.random() < 0.25)
        a.rig.once('HitReact', 1.4, 0.3);
      return;
    }
    a.alive = false;
    a.vel.set(0, 2, 0);
    a.rig.release();
    a.rig.once(a.spec.clips.death, a.kind === AlienKind.Brute ? 1.8 : 1, 1e9);
    this.game.audio.play('alien_die', {
      at: a.pos,
      rate: a.spec.boss
        ? 0.4
        : a.kind === AlienKind.Brute
          ? 0.65
          : a.kind === AlienKind.Mite
            ? 1.9
            : 1,
    });
    a.dome?.removeFromParent();
    a.rig.fade(1);
    if (a.spec.blast) {
      if (amount < 1e4)
        this.game.combat.explode(
          a.aimPoint(new THREE.Vector3()),
          a.spec.blast[1],
          a.spec.blast[0],
          false,
          true,
        );
      a.dying = 3.9;
      a.rig.root.visible = false;
    } else if (
      a.spec.boss ||
      a.spec.fly ||
      a.kind === AlienKind.Walker ||
      a.kind === AlienKind.Lancer
    )
      this.game.combat.explode(
        a.aimPoint(new THREE.Vector3()),
        a.kind === AlienKind.Colossus ? 15 : a.spec.boss ? 9 : 3,
        0,
        byPlayer,
        true,
      );
    this.game.events.emit('alienKilled', {kind: a.kind, pos: a.pos, by});
  }
  /** The Warden whose shield covers this alien, if any. */
  wardOver(a: Alien): Alien | null {
    for (const w of this.list)
      if (w.alive && w.spec.ward && w.pos.distanceTo(a.pos) < w.spec.ward + 1)
        return w;
    return null;
  }
  get boss(): Alien | undefined {
    return this.list.find(a => a.alive && a.spec.boss);
  }
  damageStructure(s: Structure, amount: number) {
    if (s.health <= 0) return;
    s.health -= amount;
    if (s.health <= 0) {
      for (let i = 0; i < 5; i++)
        setTimeout(() => {
          this.game.combat.explode(
            s.pos
              .clone()
              .add(
                new THREE.Vector3(
                  (Math.random() - 0.5) * 6,
                  3 + i * Math.max(0.6, (s.height - 9) / 4),
                  (Math.random() - 0.5) * 6,
                ),
              ),
            8,
            0,
            true,
            true,
          );
          if (i === 4) {
            s.mesh.removeFromParent();
            this.structures.splice(this.structures.indexOf(s), 1);
          }
        }, i * 260);
      this.game.events.emit('objectDestroyed', {id: s.id, pos: s.pos});
    }
  }
  clear(wave?: string) {
    for (let i = this.list.length - 1; i >= 0; i--)
      if (wave === undefined || this.list[i]!.wave === wave) {
        this.list[i]!.rig.dispose();
        this.list.splice(i, 1);
      }
  }
  /** Patrols lose the trail: called when the player restarts from a checkpoint. */
  calm() {
    this.threat = Math.min(this.threat, 1);
    this.t = 25;
  }
  waveAlive(wave: string) {
    return this.list.filter(a => a.alive && a.wave === wave).length;
  }

  update(dt: number) {
    const g = this.game,
      me = g.player.pos;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i]!;
      if (a.owed && a.alive && g.still.rate(a.pos.x, a.pos.y, a.pos.z) > 0.5) {
        const n = a.owed;
        a.owed = 0;
        this.damage(a, n, a.owedBy);
      }
      if (
        !a.update(g, dt * g.still.rate(a.pos.x, a.pos.y, a.pos.z)) ||
        (!a.wave && a.pos.distanceTo(me) > 260)
      ) {
        a.rig.dispose();
        this.list.splice(i, 1);
      }
    }
    this.threat = Math.max(
      0,
      this.threat -
        dt *
          (this.list.some(a => a.alive && a.pos.distanceTo(me) < 70)
            ? 0.008
            : 0.05),
    );
    if (
      !this.patrols ||
      g.cinematic ||
      g.missions.setPiece ||
      (this.t -= dt) > 0
    )
      return;
    // Reinforcements stop while plenty are already here, so a long fight cannot turn into a siege.
    const here = this.list.filter(a => a.alive && !a.farFrom(me)),
      room = 9 - here.length;
    let heavy =
      2 -
      here.filter(
        a =>
          a.kind === AlienKind.Walker ||
          a.kind === AlienKind.Lancer ||
          a.kind === AlienKind.Warden,
      ).length;
    if (room < 2) {
      this.t = 6;
      return;
    }
    const lvl = this.threat;
    this.t = 26 - lvl * 3.4 + Math.random() * 8;
    if (this.list.filter(a => a.alive).length > 5 + lvl * 2) return;
    const v = g.player.vehicle,
      h =
        v && v.speed > 8
          ? v.s.yaw + (Math.random() - 0.5) * 0.6
          : Math.random() * 6.28,
      r = v ? 130 : 75,
      x = me.x + Math.sin(h) * r,
      z = me.z + Math.cos(h) * r;
    if (g.world.height(x, z) < 1.5 || g.nearSafeZone(x, z)) return;
    const n = Math.min(room, 2 + Math.floor(lvl * 0.9));
    for (let i = 0; i < n; i++) {
      const roll = Math.random() * (1 + lvl * 0.35);
      this.spawn(
        roll > 1.9 && heavy-- > 0
          ? this.veterans
            ? pick([
                AlienKind.Walker,
                AlienKind.Lancer,
                AlienKind.Warden,
              ] as const)
            : AlienKind.Walker
          : roll > 1.45
            ? this.veterans && Math.random() < 0.5
              ? AlienKind.Stalker
              : AlienKind.Brute
            : roll > 0.65
              ? AlienKind.Drone
              : AlienKind.Grunt,
        x + (Math.random() - 0.5) * 16,
        z + (Math.random() - 0.5) * 16,
        '',
        i === 0,
      );
    }
    g.audio.play('alien_call', {at: new THREE.Vector3(x, me.y, z), range: 200});
    if (lvl > 2) g.voice.bark('b_threat', 40);
  }
}
