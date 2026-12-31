import jet from '../config/jet.json' with {type: 'json'};
import {perks} from '../story/gifts.ts';
import {drums} from '../world/mumbai/tide.ts';
import {onTrack} from '../world/serres/layout.ts';
import * as THREE from 'three';
import {clamp, damp, dampAngle, wrapAngle} from '../core/math.ts';
import type {Game} from '../game.ts';
import {t} from '../i18n/i18n.ts';
import type {RoadEdge} from '../world/roads.ts';
import {CITY, MUMBAI, THEIRS} from '../config.ts';
import {livery} from '../world/livery.ts';
import {newHoming, stepHoming, type Homing} from './autopilot.ts';
import {FLIGHT, FLYER, JET, newFlight, stepFlight} from './flight.ts';
import {hullBelow} from '../world/mothership.ts';
import type {Hero} from './hero.ts';
import traffic from '../config/traffic.json' with {type: 'json'};
import {REGION} from '../config.ts';
import {Motor} from '../audio/audio.ts';
import {
  VEHICLES,
  circles,
  newVehicleState,
  stepNitro,
  stepVehicle,
  type DriveInput,
  type VehicleSpec,
  type VehicleState,
} from './vehiclePhysics.ts';

const PAINT = [
  0xe9e4d8, 0x2a8f8a, 0xd8463c, 0x3a5fa8, 0xf2b84b, 0x3b3f46, 0xe88fa8,
  0x8fb8d8,
];
/** The mix of cars on the roads here, every kind as often as its weight in config/traffic.json. */
const KINDS = Object.entries(
  (traffic.regions as Record<string, Record<string, number>>)[REGION] ??
    traffic.mix,
).flatMap(([kind, n]) => Array<string>(n).fill(kind));
const REST: DriveInput = {throttle: 0, steer: 0, handbrake: false};

/** Gives a car its colour. The texture is grey where the paint is, and its alpha says how much of it is paint: a quarter means all of it. */
function painted(
  m: THREE.MeshStandardMaterial,
  colour: string | number,
): THREE.MeshStandardMaterial {
  const p = m.clone();
  p.color.set(colour);
  p.customProgramCacheKey = () => 'paint';
  p.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      'vec4 coat = texture2D(map, vMapUv); diffuseColor.rgb = coat.rgb * mix(diffuse, vec3(1.), clamp((coat.a - .25) / .75, 0., 1.));',
    );
  };
  return p;
}

/** Seconds the recorded start of the van lasts. It is cut to this by tools/audio/recorded.py. */
const VAN_START = 2;
/** How fast the same recording plays for the others: light engines turn over quicker. */
const START_RATE: Record<Motor, number> = {
  [Motor.Van]: 1,
  [Motor.Car]: 1.15,
  [Motor.Heavy]: 0.8,
  [Motor.Bike]: 1.45,
};
/** An engine that ran this many seconds ago is still running when somebody gets back in. */
const WARM = 20;

export class Vehicle {
  /** Seconds until the engine runs. Until then the car does not move. */
  starting = 0;
  /** Seconds the engine keeps running with nobody in it. */ warm = 0;
  /** Turns the key, unless the engine still runs. */
  ignite(play: (rate: number) => void) {
    if (this.spec.air || this.warm > 0 || this.starting > 0) return;
    const rate = START_RATE[this.motor];
    this.starting = VAN_START / rate;
    play(rate);
  }
  /** What it sounds like. */
  get motor(): Motor {
    const s = this.spec;
    return s.bike
      ? Motor.Bike
      : s.model === 'van' || s.model === 'post' || s.model === 'service'
        ? Motor.Van
        : s.mass >= 3
          ? Motor.Heavy
          : Motor.Car;
  }
  readonly root = new THREE.Group();
  readonly spec: VehicleSpec;
  readonly s: VehicleState;
  driver: Hero | null = null;
  passenger: Hero | null = null;
  health: number;
  tag = '';
  dead = false;
  burn = 0;
  input: DriveInput = {...REST};
  settle = 0;
  /** Seconds since it was last hit. */ calm = 9;
  readonly nitro = {tank: 1, on: false, spent: false};
  /** Seconds left in which nothing can harm the vehicle, its riders or the parcel: only with the cheat for it, all through nitro and until it has slowed down again. */ guard = 0;
  /** Set while an AI driver follows the road graph. */
  /** Has a driver who is not one of the couple: it can only be borrowed once the invasion has begun. */
  owned = false;
  lane: {
    edge: RoadEdge;
    from: number;
    d: number;
    speed: number;
    cruise: number;
  } | null = null;
  /** The jet has been left in the air and flies home by itself. */
  auto: Homing | null = null;
  readonly flight = newFlight();
  private gear: THREE.Object3D | null = null;
  private pilot: THREE.Object3D | null = null;
  private cone: THREE.Mesh<
    THREE.BufferGeometry,
    THREE.MeshBasicMaterial
  > | null = null;
  /** The colour of the jet's flame now, on its way to the next one. */ private flame =
    FIRE.normal.clone();
  private wheels: {pivot: THREE.Group; front: boolean}[] = [];
  private body: THREE.Object3D;
  private hood: THREE.Vector3 | null = null;
  constructor(
    game: Game,
    kind: string,
    x: number,
    z: number,
    yaw: number,
    paint: string | number = PAINT[Math.floor(Math.random() * PAINT.length)]!,
  ) {
    this.spec = kind === 'jet' ? (THEIRS ? FLYER : JET) : VEHICLES[kind]!;
    this.s = newVehicleState(x, game.world.collision.bed(x, z), z, yaw);
    this.health = this.spec.health;
    this.body = game.assets.model(this.spec.model);
    this.body.scale.multiplyScalar(this.spec.scale);
    if (kind === 'van') livery(this.body);
    if (kind === 'van' && MUMBAI) this.root.add(drums());
    this.root.add(this.body);
    this.root.updateMatrixWorld(true);
    const tops: THREE.Object3D[] = [];
    this.body.traverse(o => {
      if (/wheel/i.test(o.name) && !/wheel/i.test(o.parent?.name ?? ''))
        tops.push(o);
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.MeshStandardMaterial;
      if (m.name === 'Paint') o.material = painted(m, paint);
      else if (m.name === 'White') {
        o.material = m.clone();
        o.material.color.set(paint);
        o.material.roughness = 0.35;
      }
    });
    for (const w of tops) {
      const c = new THREE.Box3()
          .setFromObject(w)
          .getCenter(new THREE.Vector3()),
        pivot = new THREE.Group();
      this.root.add(pivot);
      pivot.position.copy(c);
      pivot.updateMatrixWorld(true);
      pivot.attach(w);
      pivot.rotation.order = 'YXZ';
      this.wheels.push({pivot, front: c.z > 0});
    }
    if (this.spec.air) {
      this.gear = this.body.getObjectByName('Gear') ?? null;
      this.cone = new THREE.Mesh(CONE, CONE_SKIN.clone());
      this.cone.position.set(0, THEIRS ? 1.9 : 1.97, THEIRS ? -4.3 : -7.4);
      this.pilot = this.body.getObjectByName('Pilot') ?? null;
      this.root.add(this.cone);
    }
    this.sync(0);
    game.scene.add(this.root);
  }
  /** Just above the bonnet, in vehicle space: where the driver's first-person camera sits. Measured once from the bodywork. */
  get bonnet(): THREE.Vector3 {
    if (!this.hood) {
      const z = this.spec.length / 2 - 1.05,
        h = this.spec.height + 1,
        up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.root.quaternion),
        hit = new THREE.Raycaster(
          this.root.localToWorld(new THREE.Vector3(0, h, z)),
          up.negate(),
          0,
          h,
        ).intersectObject(this.body, true)[0];
      this.hood = new THREE.Vector3(
        0,
        (hit ? h - hit.distance : this.spec.height * 0.6) + 0.3,
        z,
      );
    }
    return this.hood;
  }
  get speed() {
    return this.spec.air
      ? this.flight.speed
      : this.s.vx * Math.sin(this.s.yaw) + this.s.vz * Math.cos(this.s.yaw);
  }
  get occupied() {
    return this.driver !== null || this.lane !== null;
  }
  sync(dt: number) {
    const s = this.s;
    this.root.position.set(s.x, s.y, s.z);
    this.root.rotation.set(s.pitch, s.yaw, s.roll, 'YXZ');
    for (const w of this.wheels) {
      w.pivot.rotation.x = s.spin % (Math.PI * 2);
      if (w.front)
        w.pivot.rotation.y = damp(w.pivot.rotation.y, s.steer, 14, dt);
    }
    if (this.pilot) this.pilot.visible = this.driver !== null;
    if (this.gear)
      this.gear.visible =
        s.grounded || s.air < 1.5 || this.auto?.leg === 'final';
    if (this.cone) {
      const k = this.driver || this.auto ? this.flight.thrust : 0;
      this.cone.visible = k > 0.05;
      this.cone.material.color.copy(
        this.flame.lerp(
          !this.nitro.on
            ? FIRE.normal
            : this.input.hyper
              ? FIRE.hyper
              : FIRE.boost,
          1 - Math.exp(-7 * dt),
        ),
      );
      this.cone.scale.set(
        0.75 + k * 0.25,
        0.75 + k * 0.25,
        (0.6 + k * k * (this.input.hyper ? 14 : 6)) *
          (0.9 + Math.random() * 0.2),
      );
    }
    this.root.updateMatrixWorld(true);
  }
}

/** All cars: the ones people drive, the ones AI drives, and what happens when they meet. */
export class VehicleSystem {
  readonly list: Vehicle[] = [];
  private game: Game;
  private spawnT = 0;
  private head: THREE.SpotLight;
  private p = {x: 0, z: 0, dx: 0, dz: 0};
  constructor(game: Game) {
    this.game = game;
    this.head = new THREE.SpotLight(0xfff0d0, 0, 75, 0.62, 0.55, 1.1);
    game.scene.add(this.head, this.head.target);
  }

  spawn(
    kind: string,
    x: number,
    z: number,
    yaw: number,
    tag = '',
    paint?: string,
  ): Vehicle {
    const v = new Vehicle(this.game, kind, x, z, yaw, paint);
    v.tag = tag;
    this.list.push(v);
    return v;
  }
  byTag(tag: string) {
    return this.list.find(v => v.tag === tag && !v.dead);
  }
  remove(v: Vehicle) {
    v.driver?.leaveSeat();
    v.passenger?.leaveSeat();
    v.root.removeFromParent();
    const i = this.list.indexOf(v);
    if (i >= 0) this.list.splice(i, 1);
  }
  nearest(
    p: THREE.Vector3,
    r: number,
    ok: (v: Vehicle) => boolean = () => true,
  ): Vehicle | null {
    let b: Vehicle | null = null,
      bd = r;
    for (const v of this.list) {
      if (v.dead || !ok(v)) continue;
      const d = Math.hypot(v.s.x - p.x, v.s.z - p.z) - v.spec.width / 2;
      if (d < bd) {
        bd = d;
        b = v;
      }
    }
    return b;
  }

  /** The couple are in it, and have chosen never to be hurt. */
  private charmed(v: Vehicle) {
    const g = this.game,
      us = [g.player, g.partner];
    return (
      g.settings.cheatHealth &&
      us.some(h => v.driver === h || v.passenger === h)
    );
  }
  damage(v: Vehicle, amount: number) {
    if (v.dead || this.game.cinematic || v.guard > 0 || this.charmed(v)) return;
    v.calm = 0;
    const armored =
      v.tag === 'van'
        ? (1 - 0.18 * (this.game.upgrades.plating ?? 0)) * (1 - perks.plating)
        : 1;
    v.health -= amount * armored;
    if (v.driver === this.game.player && amount > 6)
      this.game.missions.bumpParcel(amount);
    if (v.health <= 0 && !v.burn) v.burn = 3.2; // a few seconds to bail out
  }
  /** Blows it up, with whoever is in it: nobody gets a parachute. */
  shatter(v: Vehicle) {
    if (this.charmed(v)) return;
    const who = [v.driver, v.passenger];
    this.explode(v);
    for (const h of who) h?.perish();
  }
  private explode(v: Vehicle) {
    v.dead = true;
    v.burn = 0;
    v.lane = null;
    const p = v.root.position.clone().setY(v.s.y + 1);
    v.driver?.leaveSeat();
    v.passenger?.leaveSeat();
    this.game.combat.explode(p, v.spec.air ? 14 : 6.5, 95, false);
    v.s.vy = 6;
    v.settle = 0;
    v.root.traverse(o => {
      if (o instanceof THREE.Mesh) o.material = CHARRED;
    });
  }

  update(dt: number) {
    const g = this.game,
      me = g.player.pos;
    this.traffic(dt);
    for (const v of [...this.list]) {
      const d = Math.hypot(v.s.x - me.x, v.s.z - me.z);
      if (!v.tag && !v.driver && d > (v.lane ? 420 : 330)) {
        this.remove(v);
        continue;
      }
      if (v.burn > 0) {
        if (Math.random() < 0.7)
          g.fx.smokeTrail(v.root.position.clone().setY(v.s.y + 1.2), true);
        if ((v.burn -= dt) <= 0) this.explode(v);
      } else if (v.health < v.spec.health * 0.35 && Math.random() < 0.2)
        g.fx.smokeTrail(v.root.position.clone().setY(v.s.y + 1.2), v.dead);
      if (v.driver) v.warm = WARM;
      else {
        v.warm = Math.max(0, v.warm - dt);
        v.starting = 0;
      }
      if (v.starting > 0) {
        v.starting = Math.max(0, v.starting - dt);
        v.input = {throttle: 0, steer: v.input.steer, handbrake: true};
      }
      const lit = v.nitro.on;
      stepNitro(
        v.nitro,
        v.driver !== null && !v.dead && v.input.nitro === true,
        dt,
        ...(v.spec.air
          ? [g.settings.cheatBoost ? null : v.input.hyper ? HYPER : BURNER]
          : []),
      );
      if (!v.nitro.on) v.input.hyper = false;
      if (!v.spec.air)
        v.guard = !g.settings.cheatNitro
          ? 0
          : v.nitro.on
            ? 1
            : v.guard > 0 && Math.hypot(v.s.vx, v.s.vz) > v.spec.top * 1.4
              ? 1
              : Math.max(0, v.guard - dt);
      if (v.lane) {
        const slow = dt * g.still.rate(v.s.x, v.s.y, v.s.z);
        this.drive(v, slow);
        v.sync(slow);
        continue;
      }
      if (v.spec.air) {
        this.fly(v, dt);
        continue;
      }
      const active =
        v.driver !== null ||
        Math.hypot(v.s.vx, v.s.vz) > 0.15 ||
        !v.s.grounded ||
        v.settle < 0.5;
      if (!active && d < 500 && g.world.collision.sea > 0) {
        const y = g.world.collision.bed(v.s.x, v.s.z);
        if (Math.abs(y - v.s.y) > 0.004) {
          v.s.y = y;
          v.sync(dt);
        }
      }
      if (!active || (!v.driver && d > 500)) continue;
      if (!v.driver) v.settle += dt;
      else v.settle = 0;
      const air = v.s.air,
        boost =
          v.tag === 'van'
            ? 1 + 0.12 * (g.upgrades.engine ?? 0) + perks.engine
            : 1;
      const steps = Math.max(
        Math.ceil(dt / 0.0125),
        Math.ceil((Math.hypot(v.s.vx, v.s.vz) * dt) / 0.6),
      ); // never moves further than a wall is thick
      const input = v.driver
        ? {...v.input, nitro: v.nitro.on}
        : {throttle: 0, steer: 0, handbrake: !v.dead};
      let impact = 0,
        res = {impact: 0, nx: 0, nz: 0, landed: 0, water: 0};
      for (let i = 0; i < steps; i++) {
        res = stepVehicle(
          v.s,
          v.spec,
          input,
          dt / steps,
          g.world.collision,
          boost,
        );
        impact = Math.max(impact, res.impact);
      }
      if (air > 0.7 && v.s.air === 0 && v.driver === g.player)
        g.events.emit('vehicleAirtime', {seconds: air});
      if (impact > 4) this.crashed(v, impact);
      if (res.water > 1.1 && v.driver) {
        g.events.emit('toast', {
          text: t(
            CITY ? 'Boats float. Vans do not.' : 'Pelicans float. Vans do not.',
          ),
          tone: 'bad',
        });
        this.rescue(v);
      }
      if (v.s.slip > 0.45 && v.s.grounded && Math.random() < 0.6)
        g.fx.dust(
          new THREE.Vector3(
            v.s.x - Math.sin(v.s.yaw) * 1.6,
            v.s.y + 0.2,
            v.s.z - Math.cos(v.s.yaw) * 1.6,
          ),
        );
      v.sync(dt);
      if (v.nitro.on) this.flames(v, !lit);
    }
    this.collidePairs();
    this.headlights(g.player.vehicle ?? null, dt);
  }
  /** One pair of real headlights, on the car that matters. */
  headlights(pv: Vehicle | null, dt: number) {
    this.head.intensity = damp(
      this.head.intensity,
      pv && !pv.spec.air && this.game.world.sky.night > 0.25 ? 190 : 0,
      8,
      dt,
    );
    if (pv) {
      const f = new THREE.Vector3(Math.sin(pv.s.yaw), 0, Math.cos(pv.s.yaw));
      this.head.position
        .copy(pv.root.position)
        .addScaledVector(f, pv.spec.length / 2)
        .setY(pv.s.y + 1);
      this.head.target.position
        .copy(this.head.position)
        .addScaledVector(f, 20)
        .setY(pv.s.y - 1.2);
    }
  }
  /** The jet: flies while it has a pilot, goes home and lands when they have jumped out, falls when it is lost, and mends itself slowly when left alone. */
  private fly(v: Vehicle, dt: number) {
    const g = this.game,
      s = v.s,
      look = v.input.look,
      piloted = v.driver !== null && !v.dead;
    if (piloted) v.auto = null;
    if (!piloted && s.grounded && v.flight.speed < 0.1) return;
    if (v.dead && s.grounded) return;
    if (
      !piloted &&
      !v.dead &&
      v.burn <= 0 &&
      v.health > 0 &&
      (v.auto || !s.grounded)
    ) {
      if (!v.auto) {
        v.auto = newHoming();
        this.game.audio.play('flyby', {
          at: v.root.position,
          range: 900,
          vol: 0.9,
        });
      }
      v.calm += dt;
      if (v.calm > 5) v.health = Math.min(v.spec.health, v.health + 26 * dt);
      const h = g.scenes.hull,
        hull = g.scenes.steady
          ? {x: h.x, z: h.z, r: h.r, under: hullBelow(0, h)}
          : null,
        col = g.world.collision;
      for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.02)); i < n; i++)
        if (
          stepHoming(
            s,
            v.flight,
            v.auto,
            dt / n,
            (x, z) => g.world.below(x, z, s.y),
            CITY ? (x, z, pad) => col.top(x, z, pad) : undefined,
            hull,
          ).landed
        ) {
          g.audio.play('skid', {at: v.root.position, vol: 0.6, range: 260});
          for (const side of [-1.6, 1.6])
            g.fx.dust(
              new THREE.Vector3(
                s.x + Math.cos(s.yaw) * side,
                s.y + 0.2,
                s.z - Math.sin(s.yaw) * side,
              ),
            );
        }
      if (v.auto.leg === 'parked') v.auto = null;
      v.sync(dt);
      return;
    }
    const inp = piloted
        ? {
            yaw: look?.yaw ?? s.yaw,
            pitch: look?.pitch ?? 0,
            throttle: v.input.throttle,
            steer: v.input.steer,
            boost: v.nitro.on,
            hyper: v.nitro.on && v.input.hyper === true,
            ...(g.air.active ? {low: g.scenes.hull.y + FLIGHT.ceiling} : {}),
            ...(g.orbit?.on ? {floor: 260} : {}),
          }
        : null,
      n = Math.max(1, Math.ceil(dt / 0.02));
    v.calm += dt;
    if (v.calm > 5 && v.health > 0 && v.health < v.spec.health)
      v.health = Math.min(v.spec.health, v.health + 26 * dt);
    for (let i = 0; i < n; i++) {
      const r = stepFlight(
        s,
        v.flight,
        inp,
        dt / n,
        g.orbit?.on ? () => 0 : (x, z) => g.world.below(x, z, s.y),
        CITY && !g.orbit?.on
          ? (x, z, pad) => g.world.collision.top(x, z, pad)
          : undefined,
      );
      if (r.landed && v.driver === g.player) {
        g.audio.play('skid', {vol: 0.5});
        g.fx.dust(v.root.position.clone());
      }
      const p = {x: s.x, y: s.y + 0.6, z: s.z},
        hit =
          v.flight.speed > 1
            ? g.world.collision.resolve(p, s.grounded ? 2 : 3, 1.6, !s.grounded)
            : null;
      if (hit) {
        s.x = p.x;
        s.z = p.z;
        r.crash = Math.max(r.crash, v.flight.speed * 0.6);
        v.flight.speed *= 0.5;
      }
      if (r.crash > 0) {
        const at = v.root.position.clone();
        if (!piloted || (r.crash > 45 && !this.charmed(v))) {
          v.health = 0;
          v.burn = 0;
          this.explode(v);
          s.grounded = true;
          v.flight.speed = 0;
          v.sync(0);
          return;
        }
        g.audio.play('crash', {at, gap: 0.3});
        g.fx.impact(at, false);
        if (v.driver === g.player) g.fx.shake = 1;
        this.damage(v, r.crash * 7);
      }
    }
    v.sync(dt);
  }
  /** Exhaust fire while nitro burns, with a kick when it lights. */
  private flames(v: Vehicle, first: boolean) {
    const g = this.game,
      s = v.s,
      fx = Math.sin(s.yaw),
      fz = Math.cos(s.yaw),
      vel = new THREE.Vector3(s.vx * 0.97, s.vy * 0.5, s.vz * 0.97),
      p = new THREE.Vector3(),
      [core, outer] = !v.spec.air
        ? [0xbfe4ff, 0x3a8cff]
        : v.input.hyper
          ? [0xffffff, 0xf2f6ff]
          : [0xc8ffff, 0x18e0ff];
    if (first) {
      g.audio.play('overdrive', {
        at: v.driver === g.player ? undefined : v.root.position,
        vol: 0.55,
        rate: 1.7,
        gap: 0.6,
      });
      if (v.driver === g.player) g.fx.shake = Math.max(g.fx.shake, 0.5);
    }
    for (const side of v.spec.bike ? [0.14] : [-0.5, 0.5])
      for (let i = 0; i < 3; i++) {
        const back = v.spec.length / 2 + 0.05 + i * 0.22;
        p.set(
          s.x - fx * back + fz * side,
          s.y + (v.spec.bike ? 0.42 : 0.36),
          s.z - fz * back - fx * side,
        );
        g.fx.emit(p, vel, {
          life: 0.07 + Math.random() * 0.07,
          s0: 0.42 - i * 0.08,
          s1: 0.1,
          color: i ? outer : core,
          power: 3.2,
        });
      }
    g.fx.flash(p, outer, v.spec.air && v.input.hyper ? 5 : 14);
    if (v.driver === g.player) g.fx.shake = Math.max(g.fx.shake, 0.14);
  }
  private crashed(v: Vehicle, impact: number) {
    impact = Math.min(impact, 33); // a nitro crash wrecks a light car, but never kills anyone in good health
    const g = this.game,
      mine = v.driver === g.player;
    g.audio.play('crash', {
      at: v.root.position,
      vol: clamp(impact / 16, 0.2, 1),
      gap: 0.15,
    });
    if (mine) {
      g.fx.shake = Math.min(1.2, g.fx.shake + impact * 0.03);
      g.events.emit('vehicleCrash', {impact});
    }
    this.damage(v, impact * impact * 0.16);
    if (mine && impact > 17) g.player.hurt((impact - 17) * 1.6);
  }
  private rescue(v: Vehicle) {
    const r = this.game.world.roads.nearestPoint(v.s.x, v.s.z);
    Object.assign(
      v.s,
      newVehicleState(r.x, this.game.world.height(r.x, r.z), r.z, r.yaw),
    );
    this.damage(v, 25);
  }

  private collidePairs() {
    const g = this.game,
      L = this.list;
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i]!,
          b = L[j]!,
          dx = b.s.x - a.s.x,
          dz = b.s.z - a.s.z;
        const far = Math.max(7, (a.spec.length + b.spec.length) / 2 + 1);
        if (
          Math.abs(dx) > far ||
          Math.abs(dz) > far ||
          Math.abs(a.s.y - b.s.y) > 2.2 ||
          (a.lane && b.lane) ||
          (a.spec.air && !a.s.grounded) ||
          (b.spec.air && !b.s.grounded)
        )
          continue;
        const ra = a.spec.width / 2,
          rb = b.spec.width / 2;
        let best = 0,
          nx = 0,
          nz = 0;
        for (const oa of circles(a.spec, ra))
          for (const ob of circles(b.spec, rb)) {
            const ex =
                b.s.x + Math.sin(b.s.yaw) * ob - a.s.x - Math.sin(a.s.yaw) * oa,
              ez =
                b.s.z + Math.cos(b.s.yaw) * ob - a.s.z - Math.cos(a.s.yaw) * oa,
              d = Math.hypot(ex, ez) || 0.01,
              pen = ra + rb - d;
            if (pen > best) {
              best = pen;
              nx = ex / d;
              nz = ez / d;
            }
          }
        if (!best) continue;
        const ma = a.spec.mass,
          mb = b.spec.mass,
          ta = mb / (ma + mb),
          tb = 1 - ta;
        a.s.x -= nx * best * ta;
        a.s.z -= nz * best * ta;
        b.s.x += nx * best * tb;
        b.s.z += nz * best * tb;
        const va = this.velocity(a),
          vb = this.velocity(b),
          rel = (va.x - vb.x) * nx + (va.z - vb.z) * nz;
        if (rel < 0.5) continue;
        for (const v of [a, b])
          if (v.lane) {
            const u = this.velocity(v);
            v.s.vx = u.x;
            v.s.vz = u.z;
            v.lane = null;
            v.settle = 0;
            g.audio.play('horn', {at: v.root.position, vol: 0.5, gap: 1.5});
          }
        a.s.vx -= nx * rel * 1.3 * ta;
        a.s.vz -= nz * rel * 1.3 * ta;
        b.s.vx += nx * rel * 1.3 * tb;
        b.s.vz += nz * rel * 1.3 * tb;
        b.settle = a.settle = 0;
        b.s.yaw = wrapAngle(
          b.s.yaw + (nx * Math.cos(b.s.yaw) - nz * Math.sin(b.s.yaw)) * 0.06,
        );
        if (rel > 4) {
          this.crashed(a, rel * ta * 1.2);
          this.crashed(b, rel * tb * 1.2);
        }
      }
  }
  private velocity(v: Vehicle) {
    return v.lane
      ? {
          x: Math.sin(v.s.yaw) * v.lane.speed,
          z: Math.cos(v.s.yaw) * v.lane.speed,
        }
      : {x: v.s.vx, z: v.s.vz};
  }

  // ---------- ambient traffic ----------
  private traffic(dt: number) {
    if (THEIRS || (this.spawnT -= dt) > 0) return;
    this.spawnT = 0.3;
    const g = this.game,
      cap = g.invaded ? traffic.capAtWar : traffic.cap;
    if (this.list.filter(v => v.lane).length >= cap) return;
    const e =
      g.world.roads.edges[
        Math.floor(Math.random() * g.world.roads.edges.length)
      ]!; // rejection-sample an edge near the player
    for (
      let k = 0, c = e;
      k < 40;
      k++,
        c =
          g.world.roads.edges[
            Math.floor(Math.random() * g.world.roads.edges.length)
          ]!
    ) {
      if (c.walk) continue;
      const from = c.oneway || Math.random() < 0.5 ? c.a : c.b,
        d = Math.random() * c.len;
      g.world.roads.sample(c, from, d, this.p);
      const dist = Math.hypot(
        this.p.x - g.player.pos.x,
        this.p.z - g.player.pos.z,
      );
      if (
        dist < 90 ||
        dist > 330 ||
        (dist < 200 &&
          g.cameraSees(
            new THREE.Vector3(
              this.p.x,
              g.world.height(this.p.x, this.p.z) + 1,
              this.p.z,
            ),
          ))
      )
        continue;
      if (onTrack(this.p.x, this.p.z)) continue;
      if (
        this.list.some(v => Math.hypot(v.s.x - this.p.x, v.s.z - this.p.z) < 16)
      )
        return;
      const kind = KINDS[Math.floor(Math.random() * KINDS.length)]!;
      if (VEHICLES[kind]!.length > 6 && c.half < traffic.wide) return;
      const v = this.spawn(
        kind,
        this.p.x - this.p.dz * c.half * lane(c),
        this.p.z + this.p.dx * c.half * lane(c),
        Math.atan2(this.p.dx, this.p.dz),
      );
      v.owned = true;
      v.lane = {
        edge: c,
        from,
        d,
        speed: 8,
        cruise:
          (c.urban ? 10 : 17) *
          (0.85 + Math.random() * 0.3) *
          (g.invaded ? 1.7 : 1),
      };
      return;
    }
  }
  private drive(v: Vehicle, dt: number) {
    const g = this.game,
      net = g.world.roads,
      L = v.lane!,
      sin = Math.sin(v.s.yaw),
      cos = Math.cos(v.s.yaw);
    let want = L.cruise * (L.edge.len - L.d < 16 ? 0.55 : 1);
    const ahead = (x: number, z: number, w: number, gap: number) => {
      // the gap is from middle to middle
      const dx = x - v.s.x,
        dz = z - v.s.z,
        f = dx * sin + dz * cos;
      if (
        f > 0 &&
        f < gap + 0.5 + L.speed * 0.9 &&
        Math.abs(dx * cos - dz * sin) < w
      )
        want = Math.min(want, Math.max(0, (f - gap) * 0.9));
    };
    for (const o of this.list)
      if (
        o !== v &&
        Math.abs(o.s.x - v.s.x) < 26 &&
        Math.abs(o.s.z - v.s.z) < 26 &&
        Math.cos(o.s.yaw - v.s.yaw) > -0.5
      )
        ahead(o.s.x, o.s.z, 1.9, (v.spec.length + o.spec.length) / 2 + 2);
    for (const h of [g.player, g.partner])
      if (!h.vehicle) ahead(h.pos.x, h.pos.z, 1.6, v.spec.length / 2 + 4.2);
    const left = L.edge.len - L.d; // give way at junctions to anyone about to drive through
    if (left > 3 && left < 15) {
      const n = net.nodes[net.other(L.edge, L.from)]!;
      for (const o of this.list)
        if (
          o.driver &&
          Math.hypot(o.s.vx, o.s.vz) > 1.5 &&
          Math.cos(o.s.yaw - v.s.yaw) < 0.7 &&
          [0.4, 1.2, 2].some(
            t =>
              Math.hypot(o.s.x + o.s.vx * t - n.x, o.s.z + o.s.vz * t - n.z) <
              9,
          )
        )
          want = Math.min(want, (left - 3) * 0.6);
    }
    L.speed = damp(L.speed, want, want < L.speed ? 3.5 : 0.9, dt);
    L.d += L.speed * dt;
    if (L.d >= L.edge.len) {
      const node = net.other(L.edge, L.from);
      L.d -= L.edge.len;
      L.edge = net.onward(L.edge, node, v.spec.length > 6 ? traffic.wide : 0);
      L.from = node;
      L.cruise =
        (L.edge.urban ? 10 : 17) *
        (0.85 + Math.random() * 0.3) *
        (g.invaded ? 1.7 : 1);
    }
    net.sample(L.edge, L.from, L.d, this.p);
    const tx = this.p.x - this.p.dz * L.edge.half * lane(L.edge),
      tz = this.p.z + this.p.dx * L.edge.half * lane(L.edge),
      ox = v.s.x,
      oz = v.s.z;
    v.s.x = damp(v.s.x, tx, 4.5, dt);
    v.s.z = damp(v.s.z, tz, 4.5, dt);
    const mv = Math.hypot(v.s.x - ox, v.s.z - oz);
    if (mv > 0.004)
      v.s.yaw = dampAngle(v.s.yaw, Math.atan2(v.s.x - ox, v.s.z - oz), 7, dt);
    const b = v.spec.wheelbase / 2,
      hf = g.world.height(v.s.x + sin * b, v.s.z + cos * b),
      hb = g.world.height(v.s.x - sin * b, v.s.z - cos * b);
    v.s.y = (hf + hb) / 2;
    v.s.pitch = -Math.atan2(hf - hb, b * 2);
    v.s.spin += mv / v.spec.wheelRadius;
  }
}
/** Share of the half width cars keep to: the right-hand lane, or the middle of a one-way street. */
const lane = (e: RoadEdge) => (e.oneway ? 0 : 0.5);
/** How long the jet can burn, and how long it takes to gather breath: the afterburner, and hyper speed. */
const BURNER = {burn: jet.boost.burn, refill: jet.boost.refill},
  HYPER = {burn: jet.boost.hyper, refill: jet.boost.refill};
/** The jet's exhaust: red in normal flight, cyan on the afterburner, white at hyper speed. */
const FIRE = {
  normal: new THREE.Color(1.7, 0.015, 0.015),
  boost: new THREE.Color(0.1, 2.6, 3.2),
  hyper: new THREE.Color(2.2, 2.2, 2.2),
};
const CONE = new THREE.ConeGeometry(0.4, 1, 16, 1, true)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, -0.5),
  CONE_SKIN = new THREE.MeshBasicMaterial({
    color: FIRE.normal,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
const CHARRED = new THREE.MeshStandardMaterial({color: 0x1c1a19, roughness: 1});
