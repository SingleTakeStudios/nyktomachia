import {Action, AirStage, Source, TargetKind} from '../core/enums.ts';
import jet from '../config/jet.json' with {type: 'json'};
import {CITY, HALF_WORLD, WAR, THEIRS} from '../config.ts';
import {stranded} from '../world/route.ts';
import * as THREE from 'three';
import {wrapAngle, clamp} from '../core/math.ts';
import type {Game} from '../game.ts';
import {t} from '../i18n/i18n.ts';
import type {Vehicle} from '../entities/vehicles.ts';
import {FLIGHT, MACH, TOP} from '../entities/flight.ts';
import {RUNWAY, runwayDistance} from '../world/layout.ts';
import {hullBelow, hullTop, type Hull} from '../world/mothership.ts';
import {MISSIONS, type LineId, type Step} from '../story/missions.ts';
import {Shield, shellHeight, shellHit, shellPush} from './shield.ts';
import {laserFor, type LaserTier} from './lasers.ts';
import {PODS, laserPods} from './laserPods.ts';

/** Something the jet can lock on to. `pos` is kept up to date in world space. */
export interface Target {
  kind: TargetKind;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
  health: number;
  max: number;
  mesh: THREE.Object3D;
  id: string;
  cool: number;
  phase: number;
  dead: boolean;
}
interface Missile {
  mesh: THREE.Object3D;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  speed: number;
  life: number;
  at: Target | null;
}
/** The laser drains its cell in `last` seconds and fills it again in `refill`. It is the only weapon the shield does not stop. */
const {cannon: GUN, rockets: MISSILE, laser: LASER} = jet.weapons;
export const JET_WEAPONS = ['Cannon', 'Rockets', 'Laser'] as const;
export type JetWeapon = (typeof JET_WEAPONS)[number];
const {
  generators: GENERATORS,
  core: CORE_HEALTH,
  fighters: FIGHTERS,
} = jet.mothership;
/** How far out the generators stand, as a share of the ship's radius: well under the shield. */
const RIM = 0.815;
/** Seconds of the first attack left once the shield has stopped the first shot. */
const PROBE = 9;
const isRefit = (s: Step) => s.do === 'scene' && s.id === 'refit';
const flies = (k: TargetKind) => k === 'saucer' || k === 'fighter';
const SPARK = new THREE.Color();
const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  q = new THREE.Quaternion();

/** Everything that fights in the sky: the jet's weapons, the interceptors, and the mothership's generators and core. */
export class AirWar {
  readonly targets: Target[] = [];
  missiles = MISSILE.rack;
  lock: Target | null = null;
  /** The assault on the mothership is on. */ active = false;
  coreOpen = false;
  won = false;
  private game: Game;
  private shots: Missile[] = [];
  private gun = 0;
  private rack = 0;
  private side = 1;
  private spawnT = 0;
  readonly shield: Shield;
  weapon: JetWeapon = 'Cannon';
  /** Charge of the laser, 0 to 1. */ charge = 1;
  private hot = false;
  private lasing = false;
  private idle = 0;
  private told = 0;
  private scrape = 0;
  private beams = [0, 1].map(() => new THREE.Mesh(BEAM, BEAM_SKIN));
  private halfway = false;
  private beep = 0;
  private lines: {stop?: LineId; half?: LineId; core?: LineId} = {};
  /** When the shield first stopped a shot of the first attack. */ private met = 0;
  /** The first attack is over: whatever still flies goes home. */ private recalled = false;
  private stage: AirStage = AirStage.Shield;
  private sent = 0;
  private downed = 0;
  private respawn = 0;
  constructor(game: Game) {
    this.game = game;
    this.shield = new Shield(game.scene);
    for (const m of this.beams) {
      m.visible = m.frustumCulled = false;
      m.renderOrder = 8;
      game.scene.add(m);
    }
  }
  /** The ship being fought, or the one in the sky. */
  private get hull(): Hull {
    return this.game.scenes.hull;
  }
  /** The jet the player is flying, if any. */
  get jet(): Vehicle | null {
    const j = this.game.player.vehicle;
    return j?.spec.air && this.game.player.driving ? j : null;
  }
  /** The laser is fitted halfway through the island's last mission, after the first attack has failed. */
  get fitted() {
    if (CITY) return true;
    const m = this.game.missions,
      i = MISSIONS.findIndex(x => x.steps.some(isRefit));
    return m.index === i
      ? m.active && m.step > MISSIONS[i]!.steps.findIndex(isRefit)
      : m.index > i;
  }
  /** Which laser it is: a new colour, and more power, every few cities. */
  get tier(): LaserTier {
    return laserFor(this.game.story);
  }
  /** What the pilot can choose from. */
  get weapons(): readonly JetWeapon[] {
    return this.fitted ? JET_WEAPONS : JET_WEAPONS.slice(0, 2);
  }
  /** Hangs the lasers under the wings of a jet, once there are any. */
  outfit<T extends THREE.Object3D>(jet: T, fitted = this.fitted): T {
    const old = jet.getObjectByName(PODS);
    if (THEIRS || (fitted ? this.tier : undefined) === old?.userData.tier)
      return jet;
    old?.removeFromParent();
    if (fitted) jet.add(laserPods(this.tier));
    return jet;
  }
  /** Whether the chosen weapon can hit what is locked. */
  get ready() {
    return this.weapon === 'Laser' ? !this.hot : this.missiles > 0;
  }
  get flying() {
    return this.jet !== null && !this.jet.s.grounded;
  }
  get generatorsLeft() {
    return this.targets.filter(x => x.kind === TargetKind.Generator && !x.dead)
      .length;
  }
  get boss(): {name: string; part: number} | null {
    if (!this.active) return this.game.borders.fleet.focus;
    if (this.stage === AirStage.Fighters)
      return {name: 'Alien jets', part: 1 - this.downed / this.many};
    const l = this.targets.filter(
      x => x.kind === (this.coreOpen ? 'core' : 'generator'),
    );
    return {
      name: this.coreOpen ? 'Mothership core' : 'Shield generators',
      part:
        l.reduce((a, x) => a + Math.max(0, x.health), 0) /
        (this.coreOpen ? CORE_HEALTH : GENERATORS * l[0]!.max),
    };
  }
  /** Where the fight is, for the objective marker. */
  get goals() {
    return this.targets.filter(
      x =>
        !x.dead &&
        x.kind !== TargetKind.Saucer &&
        (x.kind !== TargetKind.Core || this.coreOpen),
    );
  }
  private get many() {
    return Math.round(FIGHTERS * Math.min(1.4, this.game.difficulty.numbers));
  }
  /** Progress, for the objective. */
  get tally() {
    return this.stage === AirStage.Shield
      ? ` (${GENERATORS - this.generatorsLeft}/${GENERATORS})`
      : this.stage === AirStage.Fighters
        ? ` (${this.downed}/${this.many})`
        : '';
  }

  // ---------- the assault ----------
  /** Starts the attack on the mothership, or restarts it: broken generators stay broken. Anyone not in the air is put there. */
  begin(
    stage: AirStage,
    lines: {stop?: LineId; half?: LineId; core?: LineId} = {},
    far = false,
  ) {
    const g = this.game,
      ship = g.scenes.ship;
    if (far && !g.scenes.far) g.scenes.setOccupied(false);
    this.clear();
    this.shield.place(this.hull);
    this.active = true;
    this.won = false;
    this.stage = stage;
    this.lines = lines;
    this.sent = this.downed = 0;
    this.missiles = MISSILE.rack;
    this.charge = 1;
    this.met = 0;
    this.recalled = false;
    this.weapon = stage === AirStage.Shield ? 'Laser' : 'Rockets';
    this.told = 0;
    if (!this.flying) this.launch(stage);
    else if (stage !== AirStage.Shield && stage !== AirStage.Probe)
      this.jet!.health = this.jet!.spec.health;
    this.spawnT = 3;
    if (stage === AirStage.Fighters) {
      this.spawnT = 1.5;
      return;
    }
    ship.visible = true;
    ship.updateMatrixWorld(true);
    const gen = (i: number) => `${far ? 'far' : 'gen'}${i}`;
    for (let i = 0; i < GENERATORS; i++) {
      if (stage === AirStage.Core || g.flags.has(gen(i))) continue;
      const a = (i / GENERATORS) * Math.PI * 2 + 0.4,
        r = this.hull.r * RIM,
        m = g.assets.model('generator');
      m.scale.setScalar(24);
      this.add(
        TargetKind.Generator,
        this.mount(
          m,
          Math.sin(a) * r,
          hullTop(r, this.hull) - this.hull.y - 6,
          Math.cos(a) * r,
        ),
        gen(i),
        72,
        1700,
      );
    }
    if (stage !== AirStage.Core) {
      this.halfway = this.generatorsLeft <= 2;
      this.shield.up = this.generatorsLeft > 0;
      this.won = !this.shield.up;
      return;
    }
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(125, 32, 20),
      new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 0.25, 0.5)}),
    );
    this.add(
      TargetKind.Core,
      this.mount(core, 0, hullBelow(0, this.hull) - this.hull.y - 30, 0),
      'core',
      130,
      CORE_HEALTH,
    );
    this.open();
  }
  /** Fixes something to the hull, in metres from the ship's centre, undoing the stretch of the model. */
  private mount(o: THREE.Object3D, x: number, y: number, z: number) {
    const pod = new THREE.Group();
    pod.scale.set(1 / this.hull.wide, 1 / this.hull.tall, 1 / this.hull.wide);
    pod.position.set(
      x / this.hull.wide,
      y / this.hull.tall,
      z / this.hull.wide,
    );
    pod.add(o);
    this.game.scenes.ship.add(pod);
    pod.updateMatrixWorld(true);
    return pod;
  }
  add(
    kind: TargetKind,
    mesh: THREE.Object3D,
    id: string,
    radius: number,
    health: number,
  ): Target {
    const x: Target = {
      kind,
      mesh,
      id,
      radius,
      health,
      max: health,
      pos: mesh.getWorldPosition(new THREE.Vector3()),
      vel: new THREE.Vector3(),
      cool: 2 + Math.random() * 2,
      phase: Math.random() * 6.28,
      dead: false,
    };
    mesh.traverse(o => {
      o.castShadow = false;
      o.frustumCulled = flies(kind);
    });
    this.targets.push(x);
    return x;
  }
  private open() {
    this.coreOpen = true;
    if (this.lines.core) this.game.voice.say([this.lines.core]);
    this.game.hud.banner(t('The core is open'), t('Hit it from below.'));
  }
  /** Puts the couple in the air: level with the rim, below it for the core, or on the way home once the ship is gone. */
  launch(stage: AirStage | 'home' = AirStage.Shield) {
    const g = this.game,
      h = this.hull,
      far = g.scenes.far,
      u = Math.hypot(h.x, h.z),
      old = g.vehicles.byTag('jet');
    if (old) g.vehicles.remove(old);
    const [x, y, z, to] = CITY
        ? [
            h.x - (h.x / u) * (h.r + 700),
            stage === AirStage.Core ? h.y - 430 : h.y + 330,
            h.z - (h.z / u) * (h.r + 700),
            h,
          ]
        : far && stage !== 'home'
          ? [
              h.x - (h.x / u) * (h.r + 1500),
              stage === AirStage.Core ? h.y - 700 : h.y + 260,
              h.z - (h.z / u) * (h.r + 1500),
              h,
            ]
          : stage === AirStage.Shield || stage === AirStage.Probe
            ? [RUNWAY.x - 100, h.y + 260, h.z - h.r - 1500, h]
            : stage === AirStage.Core
              ? [h.x + 300, h.y - 530, h.z - 2300, h]
              : stage === AirStage.Fighters
                ? [h.x, h.y - 250, h.z - 600, RUNWAY]
                : [RUNWAY.x + 1900, 330, RUNWAY.z, RUNWAY],
      yaw = Math.atan2(to.x - x, to.z - z),
      j = g.vehicles.spawn('jet', x, z, yaw, 'jet');
    j.s.y = y;
    j.s.grounded = false;
    j.flight.speed = CITY ? 120 : 175;
    for (const h of [g.player, g.partner]) if (h.down) h.revive(h.maxHealth);
    g.partner.leaveSeat();
    g.player.enter(j, 'driver');
    g.partner.enter(j, 'passenger');
    g.cam.yaw = yaw;
    g.cam.pitch = 0;
    j.sync(0);
    g.cam.snap();
  }
  /** A city seen from the air: puts the couple in the jet over a point, looking along `yaw`. */
  tour(x: number, z: number, yaw: number, up = 260) {
    const g = this.game,
      old = g.vehicles.byTag('jet');
    if (old) g.vehicles.remove(old);
    g.placeCouple(x, z, yaw);
    for (const h of [g.player, g.partner]) if (h.down) h.revive(h.maxHealth);
    const j = g.vehicles.spawn('jet', x, z, yaw, 'jet');
    j.s.y = Math.max(0, g.world.height(x, z)) + up;
    j.s.grounded = false;
    j.s.air = 9;
    j.flight.speed = FLIGHT.cruise;
    g.player.enter(j, 'driver');
    g.partner.enter(j, 'passenger');
    g.cam.pitch = -0.12;
    j.sync(0);
    g.cam.snap();
    this.dropped = false;
    g.hud.hint(
      t(
        '[Mouse] steer   [W] faster   [S] slower   [Shift] afterburner   [Ctrl] hyper speed   [M] choose a place   [E] jump out with a parachute',
      ),
    );
  }
  /** The couple in free fall over a place, without a jet to go back to. */
  drop(x: number, z: number, yaw: number, up: number) {
    const g = this.game;
    g.placeCouple(x, z, yaw);
    for (const [i, h] of [g.player, g.partner].entries()) h.bail(up + i * 14);
  }
  private dropped = false;
  /** Still under a parachute. */
  get dropping() {
    return this.game.player.canopy || this.game.partner.canopy;
  }
  /** Coming down by parachute: the van waits at the nearest street, and nobody is left in the sea. */
  private touchdown(dt: number) {
    const g = this.game,
      both = [g.player, g.partner];
    if (g.calm?.aloft) return;
    if (both.some(h => h.canopy)) {
      // they glide to the nearest street, not into a backyard
      this.dropped = true;
      const to = this.street();
      both.forEach((h, i) => {
        if (!h.canopy) return;
        const dx = to.x + i * 1.6 - h.pos.x,
          dz = to.z + i * 0.8 - h.pos.z,
          d = Math.hypot(dx, dz),
          k = Math.min(1, (Math.min(45, 4 + d * 0.5) * dt) / (d || 1));
        h.pos.x += dx * k;
        h.pos.z += dz * k;
      });
      return;
    }
    if (
      !this.dropped ||
      g.player.vehicle ||
      g.partner.vehicle ||
      both.some(h => !h.grounded && !h.down)
    )
      return;
    this.dropped = false;
    const to = this.street(),
      wet = both.some(h => g.world.height(h.pos.x, h.pos.z) < 1.2);
    if (wet || Math.hypot(to.x - g.player.pos.x, to.z - g.player.pos.z) > 15) {
      g.placeCouple(to.x, to.z, to.yaw);
      if (wet) g.hud.toast(t('A fishing boat brought you ashore.'));
    }
    g.callVehicle('van');
    if (!g.missions.waiting && !stranded(g.story))
      g.hud.hint(
        t(
          THEIRS
            ? 'Your van is on the road beside you. To fly again: [Esc], then Take the flyer.'
            : 'Your van is on the road beside you. To fly again: [Esc], then Back to the jet.',
        ),
      );
  }
  /** Where to leave someone who stops playing in mid-air. */
  get refuge(): {x: number; z: number} {
    return CITY
      ? this.street()
      : {x: RUNWAY.x + RUNWAY.half - 60, z: RUNWAY.z + 26};
  }
  /** The pavement nearest to the player, looking further and further inland when there is no street around. */
  private street(): {x: number; z: number; yaw: number} {
    const w = this.game.world,
      p = this.game.player.pos,
      far = HALF_WORLD - 60;
    let x = clamp(p.x, -far, far),
      z = clamp(p.z, -far, far),
      r = w.roads.nearestPoint(x, z);
    for (let i = 0; i < 40 && !Number.isFinite(r.dist); i++) {
      x *= 0.93;
      z *= 0.93;
      r = w.roads.nearestPoint(x, z);
    }
    const s = r.edge.walk ? 0 : r.edge.half + 1.2,
      c = Math.cos(r.yaw) * s,
      n = Math.sin(r.yaw) * s,
      ok = (a: number, b: number) =>
        w.height(a, b) > 2 && !w.collision.indoors(a, b);
    return ok(r.x + c, r.z - n)
      ? {x: r.x + c, z: r.z - n, yaw: r.yaw}
      : ok(r.x - c, r.z + n)
        ? {x: r.x - c, z: r.z + n, yaw: r.yaw}
        : {x: r.x, z: r.z, yaw: r.yaw};
  }
  /** The jet waits on the runway once the war has reached the sky, and is replaced when lost. */
  private park(dt: number) {
    const g = this.game,
      p = g.player;
    if ((this.respawn -= dt) > 0) return;
    this.respawn = 1;
    if (
      CITY ||
      g.missions.index < WAR.beam ||
      g.missions.scripted ||
      g.cinematic ||
      runwayDistance(p.pos.x, p.pos.z) > 500
    )
      return;
    const j = g.vehicles.byTag('jet');
    if (!j) this.deliverJet();
    else if (
      !j.driver &&
      !j.auto &&
      Math.hypot(j.s.x - p.pos.x, j.s.z - p.pos.z) > 900
    ) {
      g.vehicles.remove(j);
      this.deliverJet();
    }
  }
  deliverJet(): Vehicle {
    return this.game.vehicles.spawn(
      'jet',
      RUNWAY.x + RUNWAY.half - 45,
      RUNWAY.z,
      -Math.PI / 2,
      'jet',
    );
  }
  clear() {
    for (const x of this.targets) x.mesh.removeFromParent();
    this.targets.length = 0;
    for (const s of this.shots) s.mesh.removeFromParent();
    this.shots = [];
    this.lock = null;
    this.active = this.coreOpen = this.lasing = false;
    this.shield.hide();
    for (const m of this.beams) m.visible = false;
  }

  // ---------- the pilot ----------
  /** Turns input into flight and fire. The jet follows the camera, so aiming and steering are one movement. */
  pilot(dt: number) {
    const g = this.game,
      i = g.input,
      j = this.jet!,
      s = j.s,
      gear = s.grounded;
    g.cam.yaw -= gear ? 0 : i.steer * 0.95 * dt;
    const hyper = i.down(Action.Hyper),
      nitro = hyper || i.down(Action.Nitro),
      throttle = i.moveY;
    j.input = {
      throttle,
      steer: i.steer,
      handbrake: false,
      nitro,
      hyper,
      look: {yaw: g.cam.yaw, pitch: g.cam.pitch},
    };
    const mach = Math.floor(j.flight.speed / MACH);
    if (hyper && j.nitro.on && mach > this.mach) this.boom(j, mach);
    this.mach = mach;
    if (i.pressed(Action.Use)) {
      if (gear && j.flight.speed < 14) {
        g.audio.play('door');
        g.player.leaveSeat();
        g.partner.leaveSeat();
        return;
      }
      if (
        this.active ||
        (g.missions.scripted && (!CITY || g.missions.setPiece))
      )
        g.hud.toast(t('Not now. We have a delivery to make.'), 'bad');
      else if (!gear) {
        this.eject(j);
        return;
      }
    }
    if (s.y < TOP - 1500) this.topped = false;
    else if (s.y > TOP - 60 && !this.topped) {
      this.topped = true;
      g.hud.toast(t('This is as high as the jet can fly.'));
    }
    if (gear && j.flight.speed < 2 && throttle <= 0)
      g.prompt = t('[W] take off   [E] get out');
    JET_WEAPONS.forEach((w, k) => {
      if (i.pressed(`w${k + 1}` as Action.Weapon1)) this.select(w);
    });
    const step = i.pressed(Action.Next)
      ? 1
      : i.pressed(Action.Previous)
        ? 2
        : 0;
    if (step)
      this.select(
        this.weapons[
          (this.weapons.indexOf(this.weapon) +
            (step > 1 ? -1 : 1) +
            this.weapons.length) %
            this.weapons.length
        ]!,
      );
    this.aim(dt, j);
    this.gun -= dt;
    if (!i.fire) this.gun = Math.min(this.gun, 0);
    this.lasing =
      i.fire && this.weapon === 'Laser' && !this.hot && this.charge > 0;
    if (i.fire && this.gun <= 0) {
      if (this.weapon === 'Cannon') {
        this.gun = GUN.every;
        this.cannon(j);
      } else if (this.weapon === 'Rockets' && !gear) {
        this.gun = 0.42;
        this.fire(j);
      } else if (this.weapon === 'Laser' && this.hot) {
        this.gun = 0.5;
        g.audio.play('ui_move', {gap: 0.4});
      }
    }
    if ((i.pressed(Action.Grenade) || i.pressed(Action.Jump)) && !gear)
      this.fire(j);
    if (this.missiles < MISSILE.rack && (this.rack -= dt) <= 0) {
      this.rack = MISSILE.reload;
      this.missiles++;
    }
  }
  private mach = 0;
  private topped = false;
  /** Another multiple of the speed of sound: a ring of vapour and a bang. */
  private boom(j: Vehicle, mach: number) {
    const g = this.game,
      p = new THREE.Vector3(),
      d = new THREE.Vector3();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      j.root.localToWorld(p.set(Math.cos(a) * 4, Math.sin(a) * 4, 14));
      d.set(Math.cos(a) * 55, Math.sin(a) * 55, 0).applyQuaternion(
        j.root.quaternion,
      );
      d.x += j.s.vx;
      d.y += j.s.vy;
      d.z += j.s.vz;
      g.fx.emit(p, d, {
        life: 0.5,
        s0: 2,
        s1: 9,
        color: mach > 2 ? 0x9fc4ff : 0xe6f0ff,
        power: 0.9,
      });
    }
    g.fx.shake = Math.max(g.fx.shake, 0.8);
    g.audio.play('explosion', {vol: 0.55, rate: 1.3 + mach * 0.12, gap: 0.2});
  }
  select(w: JetWeapon) {
    if (w === this.weapon) return;
    if (!this.weapons.includes(w)) {
      this.game.audio.play('ui_move', {gap: 0.3});
      this.game.hud.toast(t('This jet has no laser yet.'), 'bad');
      return;
    }
    this.weapon = w;
    this.gun = 0.15;
    this.lock = null;
    this.game.audio.play('reload', {vol: 0.5, gap: 0.05});
  }
  private eject(j: Vehicle) {
    const g = this.game;
    g.audio.play('launcher');
    for (const h of [g.player, g.partner])
      if (h.vehicle === j) {
        h.leaveSeat();
        h.vel.y = 9;
      }
    j.nitro.on = false;
    g.hud.hint(
      t(
        'The parachute opens by itself near the ground. The jet flies back and lands at the airfield.',
      ),
    );
  }
  /** Chooses what the crosshair covers best, and plays the lock tone. */
  private aim(dt: number, j: Vehicle) {
    const g = this.game,
      f = g.cam.forward(v),
      from = g.camera.position;
    let best: Target | null = null,
      score = MISSILE.cone;
    for (const x of this.targets) {
      if (
        x.dead ||
        (x.kind === TargetKind.Core && !this.coreOpen) ||
        (x.kind === TargetKind.Generator && this.weapon !== 'Laser')
      )
        continue;
      w.copy(x.pos).sub(from);
      const d = w.length();
      if (d > (x.kind === TargetKind.Generator ? LASER.range : MISSILE.range))
        continue;
      const a =
        Math.max(0, w.angleTo(f) - x.radius / d) +
        (x === this.lock ? -0.03 : 0);
      if (a < score && this.sees(j.root.position, x)) {
        score = a;
        best = x;
      }
    }
    if (best && best !== this.lock) this.beep = 0;
    this.lock = best;
    if (
      best &&
      best.kind !== TargetKind.Generator &&
      this.missiles > 0 &&
      (this.beep -= dt) < 0
    ) {
      this.beep = 0.55;
      g.audio.play('lock', {vol: 0.25});
    }
  }
  /** The hull hides whatever is on its far side. */
  private sees(from: THREE.Vector3, x: Target) {
    if (flies(x.kind) || x.kind === TargetKind.Small) return true;
    const s = this.game.scenes.ship.position;
    return x.kind === TargetKind.Core
      ? from.y < s.y - 60
      : from.y > s.y ||
          Math.hypot(from.x - s.x, from.z - s.z) > this.hull.r * 1.05;
  }
  private nose(j: Vehicle, side: number, out: THREE.Vector3) {
    return j.root.localToWorld(out.set(side, 1, 5));
  }
  /** What a straight shot along the crosshair is aimed at, with a little help. */
  private trace(
    j: Vehicle,
    from: THREE.Vector3,
    range: number,
    assist: number,
  ): {to: THREE.Vector3; hit: Target | null; reach: number} {
    const g = this.game,
      ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(j.root.quaternion);
    let to = g.camera.position
        .clone()
        .addScaledVector(g.cam.forward(new THREE.Vector3()), range)
        .sub(from)
        .normalize(),
      hit: Target | null = null,
      best = assist,
      reach = range;
    if (to.angleTo(ahead) > 0.5) to = ahead; // guns do not point backwards
    for (const x of this.targets) {
      if (x.dead || (x.kind === TargetKind.Core && !this.coreOpen)) continue;
      w.copy(x.pos).sub(from);
      const d = w.length();
      if (d > range || !this.sees(from, x)) continue;
      const a = Math.max(0, w.angleTo(to) - x.radius / d);
      if (a < best) {
        best = a;
        hit = x;
        reach = d;
      }
    }
    if (hit) to = (hit as Target).pos.clone().sub(from).normalize();
    return {to, hit, reach};
  }
  /** Something of ours broke up on the shield. */
  private stopped(p: THREE.Vector3) {
    const g = this.game;
    this.shield.strike(p);
    g.audio.play('arc', {vol: 0.25, rate: 0.5, gap: 0.12});
    this.meet();
    if (g.time > this.told) {
      this.told = g.time + 9;
      g.hud.toast(
        t(
          this.fitted
            ? 'The shield stops it. Only the laser gets through: [3]'
            : 'The shield stops it.',
        ),
        'bad',
      );
    }
  }
  /** The first attack ends a little after the shield has shown what it can do. */
  private meet() {
    if (!this.active || this.stage !== AirStage.Probe || this.met) return;
    this.met = this.game.time;
    if (this.lines.stop) this.game.voice.say([this.lines.stop]);
  }
  /** The laser: two beams that meet on the target and pass through the shield. Runs after the jet has moved, so they stay on its wings. */
  private laser(dt: number) {
    const g = this.game,
      j = this.jet,
      on = this.lasing && j !== null && !g.cinematic;
    this.lasing = false;
    for (const m of this.beams) m.visible = on;
    if (!on) {
      if ((this.idle += dt) > 0.45)
        this.charge = Math.min(1, this.charge + dt / LASER.refill);
      if (this.charge >= LASER.restart) this.hot = false;
      return;
    }
    this.idle = 0;
    if (!g.settings.cheatAmmo) this.charge -= dt / LASER.last;
    if (this.charge <= 0) {
      this.charge = 0;
      this.hot = true;
      g.audio.play('ui_move', {rate: 0.6});
    }
    const mid = this.nose(j, 0, new THREE.Vector3());
    let {to, hit, reach} = this.trace(j, mid, LASER.range, LASER.assist);
    if (hit) reach = Math.max(10, reach - hit.radius * 0.45);
    const wall = g.world.collision.raycast(
      mid.x,
      mid.y,
      mid.z,
      to.x,
      to.y,
      to.z,
      Math.min(reach, 1500),
    );
    if (wall && wall.t < reach) {
      reach = wall.t;
      hit = null;
    }
    for (const a of g.aliens.list)
      if (a.alive) {
        const h = a.hitTest(mid, to, reach);
        if (h) {
          reach = h.t;
          hit = null;
          g.aliens.damage(
            a,
            LASER.damage * this.tier.power * dt,
            Source.Player,
          );
        }
      }
    const end = mid.clone().addScaledVector(to, reach),
      dome = this.shield.up ? shellHit(mid, to, reach, this.hull) : null;
    BEAM_SKIN.color.setRGB(...this.tier.color);
    this.beams.forEach((m, i) => {
      j.root.localToWorld(m.position.set(i ? 3.4 : -3.4, 0.7, 1));
      m.lookAt(end);
      const k = 0.3 + Math.sin(g.time * 60 + i * 2) * 0.07;
      m.scale.set(k, k, m.position.distanceTo(end));
    });
    g.audio.play('arc', {vol: 0.4, rate: 1.5, gap: 0.16});
    g.fx.shake = Math.max(g.fx.shake, 0.08);
    if (dome !== null && Math.random() < dt * 9)
      this.shield.strike(mid.clone().addScaledVector(to, dome));
    if (hit || wall)
      g.fx.emit(
        end,
        v.set((Math.random() - 0.5) * 30, 20, (Math.random() - 0.5) * 30),
        {
          life: 0.35,
          s0: hit ? 16 : 3,
          s1: 3,
          color: SPARK.setRGB(...this.tier.color)
            .multiplyScalar(0.35)
            .getHex(),
          power: 2,
        },
      );
    if (hit)
      this.damage(
        hit,
        LASER.damage * this.tier.power * dt * g.career.power,
        end,
      );
  }
  private cannon(j: Vehicle) {
    const g = this.game,
      from = this.nose(j, (this.side *= -1) * 0.9, new THREE.Vector3());
    let {to, hit, reach} = this.trace(j, from, GUN.range, GUN.assist);
    to.x += (Math.random() - 0.5) * 0.006;
    to.y += (Math.random() - 0.5) * 0.006;
    to.normalize();
    const dome = this.shield.up ? shellHit(from, to, reach, this.hull) : null;
    if (dome !== null) {
      reach = dome;
      hit = null;
    }
    const wall = g.world.collision.raycast(
      from.x,
      from.y,
      from.z,
      to.x,
      to.y,
      to.z,
      Math.min(reach, 900),
    );
    if (wall && wall.t < reach) {
      reach = wall.t;
      hit = null;
    }
    let foe = false;
    for (const a of g.aliens.list)
      if (a.alive) {
        const h = a.hitTest(from, to, reach);
        if (h) {
          reach = h.t;
          g.aliens.damage(a, GUN.damage * 1.5, Source.Player);
          foe = true;
        }
      }
    const end = from
      .clone()
      .addScaledVector(to, Math.max(4, hit ? reach - hit.radius * 0.5 : reach));
    g.fx.tracer(from, end, 0xffc070, 0.09, 0.06);
    g.audio.play('cannon', {vol: 0.5, gap: 0.05});
    g.fx.flash(from, 0xffc070, 20);
    g.fx.shake = Math.max(g.fx.shake, 0.12);
    if (hit) this.damage(hit, GUN.damage * g.career.power, end);
    else if (dome !== null && reach === dome) this.stopped(end);
    else if (wall && !foe) {
      g.fx.impact(end, false);
      if (Math.random() < 0.3) g.combat.explode(end, 3, 60, true);
    }
    if (foe) g.hud.hitmarker(false);
  }
  private fire(j: Vehicle) {
    const g = this.game;
    if (this.missiles <= 0) {
      g.audio.play('ui_move', {gap: 0.3});
      return;
    }
    if (!g.settings.cheatAmmo) this.missiles--;
    this.rack = Math.max(this.rack, MISSILE.reload);
    const pos = j.root.localToWorld(
        new THREE.Vector3((this.side *= -1) * 3.2, 0.4, 0),
      ),
      mesh = new THREE.Mesh(ROCKET, ROCKET_SKIN);
    g.scene.add(mesh);
    this.shots.push({
      mesh,
      pos,
      dir: this.lock
        ? new THREE.Vector3(0, 0, 1).applyQuaternion(j.root.quaternion)
        : g.cam.forward(new THREE.Vector3()),
      speed: j.flight.speed + 60,
      life: 9,
      at: this.lock?.kind === TargetKind.Generator ? null : this.lock,
    });
    g.audio.play('missile', {vol: 0.9});
  }

  damage(x: Target, amount: number, at: THREE.Vector3) {
    const g = this.game;
    if (x.dead) return;
    if (x.kind === TargetKind.Core && !this.coreOpen) return;
    if (x.kind === TargetKind.Small && !g.borders.fleet.strike(x.id)) {
      g.audio.play('arc', {vol: 0.25, rate: 0.5, gap: 0.12});
      return;
    }
    x.health -= amount;
    g.fx.gore(at, 0xb04dff);
    g.hud.hitmarker(x.health <= 0);
    g.audio.play('hit', {vol: 0.4, gap: 0.08});
    if (x.health > 0) return;
    x.dead = true;
    x.mesh.removeFromParent();
    const small = flies(x.kind);
    g.combat.explode(x.pos.clone(), small ? 14 : 60, 0, true, !small);
    g.audio.play('explosion', {
      vol: small ? 0.7 : 1.2,
      rate: small ? 1 : 0.6,
      gap: 0,
    });
    if (x.kind === TargetKind.Small) {
      g.borders.fleet.sink(x.id);
      return;
    }
    if (flies(x.kind)) {
      g.stats.kills!++;
      g.addCash(x.kind === TargetKind.Fighter ? 150 : 80, true);
      g.career.add(x.kind === TargetKind.Fighter ? 70 : 45);
      if (x.kind === TargetKind.Fighter) {
        this.downed++;
        const j = this.jet;
        if (j) j.health = Math.min(j.spec.health, j.health + 90);
        if (this.downed >= this.many) {
          this.won = true;
          this.active = false;
        }
      }
      return;
    }
    if (x.kind === TargetKind.Generator) {
      g.flags.add(x.id);
      g.career.add(120);
      const j = this.jet;
      if (j) j.health = Math.min(j.spec.health, j.health + 380);
      this.missiles = MISSILE.rack; // a breather between targets that are kilometres apart
      this.shield.flash(1.4);
      const left = this.generatorsLeft;
      g.hud.toast(
        t('Generator destroyed ({n}/4)', {n: GENERATORS - left}),
        'good',
      );
      if (!left) {
        this.shield.up = false;
        this.shield.flash(2.2);
        this.won = true;
        this.active = false;
      } else if (left === 2 && !this.halfway) {
        this.halfway = true;
        if (this.lines.half) g.voice.say([this.lines.half]);
      }
      return;
    }
    this.won = true;
    this.active = false;
  }

  // ---------- every frame ----------
  update(dt: number) {
    const g = this.game;
    this.park(dt);
    if (CITY) this.touchdown(dt);
    this.fly(dt);
    const parked = g.vehicles.byTag('jet');
    if (parked) this.outfit(parked.root);
    if (this.active && this.met && g.time > this.met + PROBE && this.jet) {
      this.won = this.recalled = true;
      this.active = false;
    }
    const brawl = !this.active && g.time < g.borders.fleet.hurt + 16;
    if ((this.active || (brawl && this.jet)) && !g.cinematic)
      this.reinforce(dt);
    if (!this.active && !this.jet)
      for (const x of this.targets)
        if (flies(x.kind) && !x.dead) {
          x.dead = true;
          x.mesh.removeFromParent();
        }
    this.scrape -= dt;
    this.laser(dt);
    this.shield.update(dt);
    for (const x of this.targets)
      if (!x.dead) {
        if (flies(x.kind)) this.chase(x, dt);
        else {
          x.mesh.getWorldPosition(x.pos);
          if (x.kind === TargetKind.Core)
            x.mesh.children[0]!.scale.setScalar(
              this.coreOpen ? 1 + Math.sin(g.time * 7) * 0.12 : 0.6,
            );
          this.guard(x, dt);
        }
      }
    for (let i = this.targets.length - 1; i >= 0; i--)
      if (
        this.targets[i]!.dead &&
        (flies(this.targets[i]!.kind) ||
          this.targets[i]!.kind === TargetKind.Small)
      )
        this.targets.splice(i, 1);
    const j = this.jet;
    if (j && !g.cinematic && g.scenes.steady) {
      if (this.shield.up) this.bounce(j);
      else this.bump(j);
    }
  }
  /** The shield is solid to the jet: a graze slides along it, a head-on hit throws it off and hurts. */
  private bounce(j: Vehicle) {
    const s = j.s,
      out = shellPush(s, 9, this.hull);
    if (!out) return;
    const g = this.game,
      n = v.copy(out.n),
      f = w.set(
        Math.sin(s.yaw) * Math.cos(s.pitch),
        -Math.sin(s.pitch),
        Math.cos(s.yaw) * Math.cos(s.pitch),
      ),
      into = -f.dot(n);
    s.x = out.x;
    s.y = out.y;
    s.z = out.z;
    if (into > 0) {
      f.addScaledVector(n, into * 1.45).normalize();
      s.yaw = g.cam.yaw = Math.atan2(f.x, f.z);
      s.pitch = -Math.asin(clamp(f.y, -1, 1));
      g.cam.pitch = -s.pitch;
      j.flight.turn = j.flight.lift = 0;
    }
    this.shield.strike(j.root.position);
    this.meet();
    if (this.scrape > 0) return;
    this.scrape = 0.5;
    this.shield.flash(0.5);
    g.fx.shake = 0.5 + Math.max(0, into);
    g.audio.play('crash', {
      vol: 0.5 + Math.max(0, into) * 0.5,
      rate: 1.3,
      gap: 0.3,
    });
    g.audio.play('arc', {rate: 0.4, vol: 0.7});
    g.vehicles.damage(j, 3 + Math.max(0, into) ** 1.5 * 120);
  }
  /** Keeps the jet out of the mothership's hull. */
  bump(j: Vehicle, h = this.hull) {
    const s = j.s,
      d = Math.hypot(s.x - h.x, s.z - h.z);
    if (d > h.r) return;
    const top = hullTop(d, h) + 34,
      low = hullBelow(d, h) - 24;
    if (s.y > top || s.y < low) return;
    const g = this.game,
      up = top - s.y < s.y - low ? 1 : -1;
    s.y = up > 0 ? top + 3 : low - 3;
    s.pitch = -up * 0.35;
    g.cam.pitch = up * 0.35;
    g.fx.shake = 1.2;
    g.audio.play('crash', {gap: 0.4});
    g.vehicles.damage(j, 70);
  }
  /** The nearest height to `y` that clears the hull by `gap`. */
  private around(x: number, y: number, z: number, gap: number) {
    const d = Math.hypot(x - this.hull.x, z - this.hull.z);
    if (this.shield.up) {
      const h = shellHeight(d, this.hull);
      return !h
        ? y
        : y >= this.hull.y
          ? Math.max(y, this.hull.y + h + gap)
          : Math.min(y, this.hull.y - h - gap);
    }
    if (d > this.hull.r + 60 || !this.game.scenes.steady) return y;
    return y >= this.hull.y
      ? Math.max(y, hullTop(d, this.hull) + gap)
      : Math.min(y, hullBelow(d, this.hull) - gap);
  }
  private reinforce(dt: number) {
    const n = this.targets.filter(x => flies(x.kind)).length,
      g = this.game,
      last = this.active && this.stage === AirStage.Fighters,
      most = !this.active
        ? 2
        : last
          ? Math.min(5, 3 + Math.floor(this.downed / 3))
          : Math.round(
              (this.coreOpen
                ? 4
                : 2 + (GENERATORS - this.generatorsLeft) * (CITY ? 0.5 : 1)) *
                g.difficulty.numbers,
            );
    if (
      (this.spawnT -= dt) > 0 ||
      n >= most ||
      (last && this.sent >= this.many)
    )
      return;
    this.spawnT = last ? 1.2 : 3.5;
    if (last) this.sent++;
    const c = this.jet?.root.position ?? g.player.pos,
      a = g.cam.yaw + (Math.random() - 0.5) * 2,
      m = g.assets.model(
        !last
          ? 'saucer'
          : this.sent > this.many / 2 && this.sent % 2
            ? 'raptor'
            : 'fighter',
      ),
      px = c.x + Math.sin(a) * 1000,
      pz = c.z + Math.cos(a) * 1000;
    m.position.set(px, this.around(px, c.y + 60, pz, 90), pz);
    g.scene.add(m);
    const x = this.add(
      last ? TargetKind.Fighter : TargetKind.Saucer,
      m,
      'flyer',
      last ? 10 : 9,
      (last ? 240 : 150) * g.difficulty.alienHealth,
    );
    const mark = new THREE.Sprite(MARK);
    mark.scale.setScalar(0.035);
    m.add(mark);
    x.vel.set(Math.sin(a), 0.1, Math.cos(a)).multiplyScalar(150);
    g.audio.play('alien_call', {at: x.pos, range: 1500, vol: 0.6});
  }
  /** Interceptors swing around behind the jet, shoot in bursts and break away when close. */
  private chase(x: Target, dt: number) {
    const g = this.game,
      j = this.jet,
      p = j ? j.root.position : g.player.pos,
      k = x.phase + g.time * 0.55,
      sp = j ? clamp(j.flight.speed * 0.92, 110, 300) : 120,
      d = x.pos.distanceTo(p);
    v.set(
      p.x + Math.sin(k) * 190,
      p.y + Math.sin(k * 1.7) * 60 + 15,
      p.z + Math.cos(k) * 190,
    );
    if (this.recalled) v.set(this.hull.x, this.hull.y + 900, this.hull.z);
    else if (j) v.addScaledVector(w.set(j.s.vx, j.s.vy, j.s.vz), 0.9);
    const jet = x.kind === TargetKind.Fighter;
    if (d > 2600) {
      if (!jet) {
        x.dead = true;
        x.mesh.removeFromParent();
        return;
      }
      x.pos.lerp(p, 0.3);
    }
    v.y = this.around(
      x.pos.x,
      x.pos.y > this.hull.y
        ? Math.max(v.y, this.hull.y)
        : Math.min(v.y, this.hull.y - 1),
      x.pos.z,
      70,
    );
    v.y = Math.max(v.y, g.world.height(x.pos.x, x.pos.z) + 50);
    v.sub(x.pos)
      .normalize()
      .multiplyScalar(sp + clamp((d - 400) * 0.3, 0, 180));
    x.vel.lerp(v, 1 - Math.exp(-1.7 * dt));
    x.pos.addScaledVector(x.vel, dt);
    x.mesh.position.copy(x.pos);
    if (jet) {
      const l = x.vel.length() || 1,
        yaw = Math.atan2(x.vel.x, x.vel.z),
        turn = wrapAngle(yaw - x.mesh.rotation.y) / Math.max(dt, 1e-3);
      x.mesh.rotation.set(
        -Math.asin(clamp(x.vel.y / l, -1, 1)),
        yaw,
        x.mesh.rotation.z +
          (clamp(-turn * 0.9, -1.3, 1.3) - x.mesh.rotation.z) *
            Math.min(1, dt * 4),
        'YXZ',
      );
      if (Math.random() < 0.6)
        g.fx.emit(
          w.copy(x.pos).addScaledVector(x.vel, -7 / l),
          v.set(0, 0, 0),
          {life: 0.5, s0: 1.6, s1: 0.3, color: 0x8a5cff, power: 2},
        );
    } else
      x.mesh.rotation.set(
        clamp(x.vel.z / 500, -0.5, 0.5),
        x.phase + g.time * 2,
        clamp(-x.vel.x / 500, -0.5, 0.5),
      );
    if (
      j &&
      !this.recalled &&
      (x.cool -= dt * g.difficulty.alienCadence) < 0 &&
      d < 900 &&
      d > 60
    ) {
      x.phase += 0.001;
      x.cool = Math.random() < 0.65 ? 0.16 : 2.4 + Math.random() * 2;
      this.shoot(x.pos, j, jet ? 15 : 12, 0.028);
    }
  }
  /** Generators and the open core defend themselves. */
  private guard(x: Target, dt: number) {
    const j = this.jet,
      g = this.game;
    if (
      !j ||
      g.cinematic ||
      (x.kind === TargetKind.Core && !this.coreOpen) ||
      (x.kind === TargetKind.Small && g.time > g.borders.fleet.hurt + 16) ||
      (x.cool -= dt * g.difficulty.alienCadence) > 0
    )
      return;
    const d = x.pos.distanceTo(j.root.position);
    x.cool = Math.random() < 0.55 ? 0.24 : 3;
    if (d < 1900 && this.sees(j.root.position, x))
      this.shoot(x.pos, j, 16, 0.034);
  }
  private shoot(from: THREE.Vector3, j: Vehicle, dmg: number, spread: number) {
    const sp = 520,
      time = from.distanceTo(j.root.position) / sp,
      to = j.root.position
        .clone()
        .addScaledVector(w.set(j.s.vx, j.s.vy, j.s.vz), time * 0.92)
        .sub(from)
        .normalize();
    to.x += (Math.random() - 0.5) * spread * 2;
    to.y += (Math.random() - 0.5) * spread * 2;
    to.z += (Math.random() - 0.5) * spread * 2;
    const start = from.clone().addScaledVector(to, 14);
    this.game.combat.plasma(
      start,
      to.multiplyScalar(sp),
      CITY
        ? dmg * 0.45
        : dmg /* over the cities the jet is slower, and easier to hit */,
      1.1,
      0,
    );
  }
  private fly(dt: number) {
    const g = this.game;
    this.shots = this.shots.filter(m => {
      m.life -= dt;
      m.speed = Math.min(m.speed + 320 * dt, 640);
      if (m.at?.dead) m.at = null;
      if (m.at) {
        v.copy(m.at.pos).sub(m.pos).normalize();
        const a = m.dir.angleTo(v);
        if (a > 1e-3)
          m.dir
            .lerp(v, Math.min(1, (MISSILE.turn * dt * (1 + (9 - m.life))) / a))
            .normalize();
      }
      const step = m.speed * dt;
      let boom = m.life <= 0;
      const dome = this.shield.up
        ? shellHit(m.pos, m.dir, step, this.hull)
        : null;
      if (dome !== null) {
        m.pos.addScaledVector(m.dir, dome);
        this.stopped(m.pos);
        boom = true;
      }
      const wall = g.world.collision.raycast(
        m.pos.x,
        m.pos.y,
        m.pos.z,
        m.dir.x,
        m.dir.y,
        m.dir.z,
        step,
      );
      for (const x of this.targets)
        if (!x.dead && !boom) {
          const k = clamp(w.copy(x.pos).sub(m.pos).dot(m.dir), 0, step),
            near = v.copy(m.pos).addScaledVector(m.dir, k).distanceTo(x.pos);
          if (near < x.radius) {
            m.pos.copy(v);
            this.damage(x, MISSILE.damage * g.career.power, m.pos.clone());
            boom = true;
          }
        }
      if (wall && !boom) {
        m.pos.addScaledVector(m.dir, wall.t);
        boom = true;
      }
      if (boom) {
        g.combat.explode(m.pos.clone(), 12, 260, true);
        m.mesh.removeFromParent();
        return false;
      }
      for (let i = 0; i < 3; i++)
        g.fx.emit(
          w.copy(m.pos).addScaledVector(m.dir, (step * i) / 3),
          v.set(0, 0, 0),
          {
            life: 0.9,
            s0: 0.7,
            s1: 2.4,
            color: 0xd8d8d8,
            solid: 0.5,
            power: 0.6,
          },
        );
      m.pos.addScaledVector(m.dir, step);
      m.mesh.position.copy(m.pos);
      m.mesh.quaternion.copy(q.setFromUnitVectors(w.set(0, 0, 1), m.dir));
      return true;
    });
  }
  /** The angle between where the pilot looks and where the nose points, for the overlay. */
  get lag() {
    const j = this.jet;
    return j
      ? Math.hypot(
          wrapAngle(this.game.cam.yaw - j.s.yaw),
          this.game.cam.pitch + j.s.pitch,
        )
      : 0;
  }
}
const BEAM = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true)
    .translate(0, 0.5, 0)
    .rotateX(Math.PI / 2),
  BEAM_SKIN = new THREE.MeshBasicMaterial({
    color: new THREE.Color(),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
const ROCKET = new THREE.CylinderGeometry(0.14, 0.14, 3.2, 8).rotateX(
    Math.PI / 2,
  ),
  ROCKET_SKIN = new THREE.MeshBasicMaterial({color: 0xf2f2f2});
/** A red ring that keeps its size on screen, so distant interceptors can be found. */
const MARK = (() => {
  if (typeof document === 'undefined') return new THREE.SpriteMaterial();
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.strokeStyle = '#ff4d6d';
  x.lineWidth = 6;
  x.beginPath();
  x.arc(32, 32, 26, 0, 7);
  x.stroke();
  return new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c),
    sizeAttenuation: false,
    depthTest: false,
    transparent: true,
  });
})();
