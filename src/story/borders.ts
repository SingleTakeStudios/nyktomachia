import {HeroId, RegionId} from '../core/enums.ts';
import {Region} from '../core/region.ts';
import * as THREE from 'three';
import {THEIRS, CITY, REGION, WAR, travelTo} from '../config.ts';
import type {SaveData} from '../core/save.ts';
import {clamp, smoothstep} from '../core/math.ts';
import type {Game} from '../game.ts';
import {FLIGHT} from '../entities/flight.ts';
import {Downfall} from '../combat/downfall.ts';
import {Flotilla} from '../combat/flotilla.ts';
import type {Vehicle} from '../entities/vehicles.ts';
import {t} from '../i18n/i18n.ts';
import {
  FLEET,
  HERE,
  HOLDERS,
  entrance,
  WALL_TOP,
  gateAt,
  rim,
  type Gate,
} from '../world/links.ts';
import {FAR, SHIP, buildMothership} from '../world/mothership.ts';
import {PlasmaWall} from '../world/plasmaWall.ts';
import {latest, unlocked} from '../world/route.ts';

export const PLACE = Object.fromEntries(
  Region.all.map(r => [r.id, r.name]),
) as Record<RegionId, string>;
/** What crosses from one region to the next while the page reloads. */
export interface Crossing {
  /** Null when nobody flies: a game is started from the menu, somewhere else than here. */ from: RegionId | null;
  to: RegionId;
  trial: boolean;
  hero: HeroId;
  /** Null for a new game. */ gear: SaveData | null;
  /** A mission of the list, and the step in it. */ pick?: [
    story: number,
    step?: number,
  ];
}
const KEY = 'nyktomachia.crossing';
/** The flight this page was loaded for, if any. `take` tells it only once; until then a page that is loaded again still knows. */
export function crossing(take: boolean): Crossing | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (take) sessionStorage.removeItem(KEY);
    const c = raw ? (JSON.parse(raw) as Crossing) : null;
    return c && c.to === REGION && (c.gear?.v === 2 || c.from === null)
      ? c
      : null;
  } catch {
    return null;
  }
}
export function depart(c: Crossing) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* then the next page opens with its menu */
  }
  travelTo(c.to);
}
const FALL = 17;
const v = new THREE.Vector3();

/** The plasma wall round the region, the motherships that hold it up, and the flights through its gates. */
export class Borders {
  readonly wall: PlasmaWall;
  readonly fleet: Flotilla;
  private game: Game;
  private ships: {mesh: THREE.Object3D; gate: Gate | null}[] = [];
  private scrape = 0;
  private told = 0;
  private falling = -1;
  private boom = 0;
  private leaving: {to: RegionId; t: number} | null = null;
  /** Just flown in: the browser wants a click before it hands over the mouse. */ fresh = false;
  constructor(game: Game) {
    this.game = game;
    this.fleet = new Flotilla(game);
    const all = [
      ...(CITY ? [] : HERE.map(g => ({...FAR, gate: g}))),
      ...HOLDERS.map(h => ({...h, gate: null})),
    ];
    let model: THREE.Object3D | null = null;
    for (const s of all) {
      let mesh: THREE.Object3D;
      if (!CITY && s.gate)
        mesh = game.scenes.ship; /* the one that can be shot down */
      else {
        mesh = model ? model.clone() : (model = buildMothership(game.assets));
        const k = s.r / SHIP.r;
        mesh.scale.set(SHIP.wide * k, SHIP.tall * k, SHIP.wide * k);
        mesh.position.set(s.x, s.y, s.z);
        mesh.visible = false;
        game.scene.add(mesh);
      }
      this.ships.push({mesh, gate: s.gate});
    }
    this.wall = new PlasmaWall(game.scene, [...all, ...FLEET]);
  }
  /** There is a wall once the motherships have come. */
  get up() {
    return (
      this.game.missions.index >= WAR.army && !THEIRS && !this.game.orbit?.on
    );
  }
  private down = (ship: string) => this.fleet.isDown(ship);
  isOpen(g: Gate) {
    // it opens from the other side: once the story has come through it
    if (g.inward)
      return unlocked(Region.of(g.to!).next!.id, this.game.story, this.down);
    if (g.ship) return this.fleet.isGone(g.ship);
    return (
      this.game.missions.index >= g.from ||
      (g.from === WAR.gate && this.game.flags.has('gate'))
    );
  }
  /** The way on, for whoever is in the air with nothing else to do: the next gate, or the ship that holds it. */
  get onward(): {x: number; y: number; z: number} | null {
    if (!this.up) return null;
    const d = this.fleet.exposed ? this.fleet.door : null;
    if (d) return d.spec;
    const q = HERE.find(g => g.to !== null && g.from > 0 && this.isOpen(g));
    return q ? {x: q.x, y: 500, z: q.z} : null;
  }

  /** Puts everything where the story says it is, without any show. */
  reset() {
    this.end?.dispose();
    this.end = null;
    this.sucking = this.veiled = false;
    this.fleet.reset();
    this.falling = -1;
    this.leaving = null;
    this.fresh = false;
    this.scrape = 0;
    HERE.forEach((g, i) => this.wall.setOpen(i, this.isOpen(g) ? 1 : 0));
    this.show();
  }
  hide() {
    this.fleet.show(false);
    this.wall.mesh.visible = false;
    for (const s of this.ships)
      if (s.mesh !== this.game.scenes.ship) s.mesh.visible = false;
  }
  /** Out of the picture, for a shot from beyond the wall. */
  veiled = false;
  private show() {
    this.wall.mesh.visible = this.up && !this.veiled;
    this.fleet.show(this.up);
    for (const s of this.ships)
      if (s.mesh !== this.game.scenes.ship)
        s.mesh.visible = this.up && !(s.gate && this.isOpen(s.gate));
    this.wall.feed(i => {
      const f = this.fleet.ships[i - this.ships.length];
      if (f) return f.mesh.visible && f.fall < 0;
      const s = this.ships[i]!;
      return s.mesh === this.game.scenes.ship
        ? this.game.scenes.far && s.mesh.visible && this.falling < 0
        : s.mesh.visible;
    });
  }
  /** The second mothership is beaten: it goes down, and the wall it held opens. */
  breakOpen() {
    const g = this.game;
    g.flags.add('gate');
    this.falling = 0;
    this.boom = 0;
    g.audio.play('mothership', {vol: 0.9});
    g.fx.shake = 1.5;
    g.hud.banner(
      t('The wall is open'),
      t('The way to {place} is free.', {place: t(PLACE.athens)}),
    );
  }

  update(dt: number) {
    const g = this.game;
    this.wall.update(dt);
    if (this.leaving) {
      this.leave(dt);
      return;
    }
    if (this.falling >= 0) this.fall(dt);
    if (
      this.wall.mesh.visible !== (this.up && !this.veiled) ||
      g.time > this.told + 1
    ) {
      this.told = g.time;
      this.show();
    }
    this.fleet.update(dt);
    HERE.forEach((q, i) => {
      const k = this.wall.open(i),
        to = this.isOpen(q) ? 1 : 0;
      if (k !== to)
        this.wall.setOpen(i, clamp(k + Math.sign(to - k) * dt * 0.16, 0, 1));
    });
    this.scrape -= dt;
    if (g.input.locked) this.fresh = false;
    else if (this.fresh && !g.input.usingPad)
      g.prompt = t('[Left mouse] Click to take the controls');
    const j = g.air.jet;
    if (!j) return;
    if (this.up && !g.cinematic) this.meet(j);
  }
  /** At the wall: through an open gate, or back. */
  private meet(j: Vehicle) {
    const s = j.s,
      r = rim(s.x, s.z),
      g = this.game;
    if (r.out < -14) return;
    const high = s.y > WALL_TOP,
      gate = gateAt(s.x, s.z);
    if (gate?.to && this.isOpen(gate)) {
      if (g.missions.active) {
        this.rebound(j, r);
        this.say(t('Not now. We have a delivery to make.'));
      } else if (r.out > 30) this.go(latest(gate.to, g.story, this.down).id);
      return;
    }
    if (high || s.pitch > 0.2) {
      s.x -= r.nx * (r.out + 14.5);
      s.z -= r.nz * (r.out + 14.5);
      if (!high) this.wall.strike({x: s.x, y: s.y, z: s.z});
      return;
    } // whoever climbs slides up along the wall, and is never turned round
    this.rebound(j, r);
    this.say(
      t(
        gate?.inward
          ? 'This gate only opens from the other side.'
          : gate && gate.to === null
            ? 'The way there is not open yet.'
            : gate
              ? gate.ship
                ? 'A small mothership holds this gate shut. Shoot it down.'
                : 'The mothership holds this wall. It will not open until the ship is gone.'
              : 'The plasma wall. Nothing gets through.',
      ),
    );
  }
  private talk = -99;
  private say(text: string) {
    const g = this.game;
    if (g.time < this.talk + 6) return;
    this.talk = g.time;
    g.hud.toast(text, 'bad');
  }
  private rebound(j: Vehicle, r: {out: number; nx: number; nz: number}) {
    const s = j.s,
      g = this.game,
      back = r.out + 14.5,
      c = Math.cos(s.pitch),
      into = Math.max(0, (Math.sin(s.yaw) * r.nx + Math.cos(s.yaw) * r.nz) * c);
    this.wall.strike({x: s.x, y: s.y, z: s.z});
    j.flight.speed = Math.min(j.flight.speed, FLIGHT.boost);
    s.x -= r.nx * back;
    s.z -= r.nz * back;
    if (into > 0) {
      const fx = Math.sin(s.yaw) * c - r.nx * into * 1.5,
        fz = Math.cos(s.yaw) * c - r.nz * into * 1.5;
      s.yaw = g.cam.yaw = Math.atan2(fx, fz);
      j.flight.turn = 0;
    }
    if (this.scrape > 0) return;
    this.scrape = 0.5;
    g.fx.shake = 0.5 + into;
    g.audio.play('crash', {vol: 0.4 + into * 0.4, rate: 1.3, gap: 0.3});
    g.audio.play('arc', {rate: 0.4, vol: 0.7});
    g.vehicles.damage(j, 3 + into ** 1.5 * 60);
  }
  private end: Downfall | null = null;
  private sucking = false;
  private fall(dt: number) {
    const g = this.game,
      s = g.scenes.ship,
      k = (this.falling += dt) / FALL,
      j = g.air.jet,
      end = (this.end ??= new Downfall(s, FAR));
    if (!end.group.parent) g.scene.add(end.group);
    end.at(Math.min(k, 1));
    if (j && Downfall.sucks(k)) {
      v.set(FAR.x, end.y, FAR.z).sub(j.root.position);
      const d = v.length(),
        pull = 70 * clamp(1 - d / 5000, 0, 1);
      if (d > 500) {
        v.multiplyScalar((pull * dt) / d);
        j.s.x += v.x;
        j.s.y += v.y;
        j.s.z += v.z;
        g.fx.shake = Math.max(g.fx.shake, pull / 90);
      }
    }
    if (Downfall.sucks(k) && !this.sucking) {
      this.sucking = true;
      g.audio.play('mothership', {vol: 1, rate: 0.45});
    }
    if (k > 0.92 && this.sucking) {
      this.sucking = false;
      g.audio.play('explosion', {vol: 1.3, rate: 0.35, gap: 0});
      g.fx.shake = 1.4;
    }
    if ((this.boom -= dt) < 0 && k < 0.52) {
      this.boom = 0.3;
      const a = Math.random() * 6.28,
        d = Math.random() * FAR.r * 0.8;
      v.set(
        FAR.x + Math.sin(a) * d,
        s.position.y - 30,
        FAR.z + Math.cos(a) * d,
      );
      g.combat.explode(v.clone(), 60, 0, true, true);
    }
    if (k < 1) return;
    this.falling = -1;
    this.end?.dispose();
    this.end = null;
    s.visible = false;
    g.scenes.setOccupied(g.invaded);
    this.show();
  }

  // ---------- from one region to the next ----------
  /** Leaves from wherever the couple are, by the map of the world. */
  travel(to: RegionId) {
    if (!this.leaving && to !== REGION) this.go(to);
  }
  private go(to: RegionId) {
    this.leaving = {to, t: 0};
    this.game.audio.play('launcher', {vol: 0.6});
  }
  private leave(dt: number) {
    const l = this.leaving!,
      g = this.game;
    l.t += dt;
    g.renderer.set('fade', smoothstep(0, 0.9, l.t));
    if (l.t < 1 || l.t > 90) return;
    l.t = 100;
    g.save();
    g.pauseAudio();
    g.audio.hush();
    g.input.leaving = true;
    depart({
      from: REGION,
      to: l.to,
      trial: g.trial,
      hero: g.player.id,
      gear: g.snapshot(),
    });
  }
  /** Flies in through the gate that leads back to `from`. */
  arrive(from: RegionId) {
    const g = this.game,
      e = entrance(from);
    g.air.tour(e.x, e.z, e.yaw, CITY ? 330 : 800);
    this.fresh = true;
    g.hud.banner(t(Region.of(REGION).town), t('Through the wall'));
  }
}
