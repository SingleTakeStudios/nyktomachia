import {TargetKind} from '../core/enums.ts';
import * as THREE from 'three';
import {CITY, WAR} from '../config.ts';
import type {Game} from '../game.ts';
import {t} from '../i18n/i18n.ts';
import {FLEET, type SmallShip} from '../world/links.ts';
import {
  SHIP,
  buildSmallShip,
  hullBelow,
  type Hull,
} from '../world/mothership.ts';
import type {Target} from './airWar.ts';
import {Blast} from './blast.ts';

/** Seconds between the last hit and the blast, how long the blast is seen, and how far it kills. Beyond that, up to twice as far, it only shakes the jet. */
const FUSE = 10,
  BLAST = 2.4,
  LETHAL = 1300,
  HEALTH = 3400,
  v = new THREE.Vector3();
const hullOf = (s: {x: number; y: number; z: number; r: number}): Hull => {
  const k = s.r / SHIP.r;
  return {
    x: s.x,
    y: s.y,
    z: s.z,
    r: s.r,
    wide: SHIP.wide * k,
    tall: SHIP.tall * k,
  };
};
interface Small {
  spec: SmallShip;
  hull: Hull;
  mesh: THREE.Object3D;
  core: THREE.Mesh;
  target: Target | null;
  /** Seconds since it was beaten, or -1. */ fall: number;
  boom: number;
  /** One of the ships whose crews never signed the peace. */ rebel: boolean;
}

/** The small motherships over a city. The big one shields them; once it is gone the jet can shoot them down, and some of them hold a gate shut. Which ones have fallen is kept with the player's statistics. */
export class Flotilla {
  readonly ships: Small[];
  private game: Game;
  private told = -99;
  /** When one of them was last hit: they only fight back. */ hurt = -99;
  private last: Small | null = null;
  private readonly nova = new Blast(new THREE.Color(3.2, 2, 4.4));
  constructor(game: Game) {
    this.game = game;
    const model = CITY ? buildSmallShip(game.assets) : null;
    this.ships = FLEET.map(spec => {
      const hull = hullOf(spec),
        mesh = model!.clone();
      mesh.position.set(spec.x, spec.y, spec.z);
      mesh.scale.set(hull.wide, hull.tall, hull.wide);
      mesh.visible = false;
      const core = new THREE.Mesh(CORE, CORE_SKIN);
      core.scale.setScalar(spec.r * 0.085);
      core.position.set(spec.x, hullBelow(0, hull) - 4, spec.z);
      core.visible = false;
      game.scene.add(mesh, core);
      return {
        spec,
        hull,
        mesh,
        core,
        target: null,
        fall: -1,
        boom: 0,
        rebel: !spec.door && FLEET.filter(f => !f.door).indexOf(spec) < 2,
      };
    });
    game.scene.add(this.nova.mesh);
  }
  /** After the peace two of them are back, and count anew: the unofficial army. */
  private key(id: string) {
    return `${this.game.won && this.ships.find(s => s.spec.id === id)?.rebel ? 'coup' : 'down'}_${id}`;
  }
  isDown(id: string) {
    return !!this.game.stats[this.key(id)];
  }
  /** Beaten, and blown up as well. */
  isGone(id: string) {
    return (
      this.isDown(id) &&
      !this.ships.some(s => s.spec.id === id && s.fall >= 0 && s.fall < FUSE)
    );
  }
  /** The big ship is gone, so these can be hurt. */
  get exposed() {
    return this.game.missions.index >= WAR.over;
  }
  /** The ship that still blocks the way on. */
  get door() {
    return this.ships.find(s => s.spec.door && !this.isDown(s.spec.id)) ?? null;
  }
  /** The one being fought, for the bar at the top of the screen. */
  get focus() {
    const b = this.ships.find(q => q.fall >= 0 && q.fall < FUSE);
    if (b) return {name: 'It is about to explode', part: 1 - b.fall / FUSE};
    const s = this.last;
    return s?.target && !s.target.dead && this.game.time < this.hurt + 14
      ? {
          name: this.game.won
            ? 'Mothership of the unofficial army'
            : 'Small mothership',
          part: Math.max(0, s.target.health / s.target.max),
        }
      : null;
  }
  get left() {
    return this.ships.filter(s => !s.spec.sealed && !this.isDown(s.spec.id))
      .length;
  }

  reset() {
    this.nova.at(1, 1, 1);
    this.hurt = this.told = -99;
    this.last = null;
    for (const s of this.ships) {
      s.fall = -1;
      s.target = null;
      s.mesh.position.set(s.spec.x, s.spec.y, s.spec.z);
      s.mesh.rotation.set(0, 0, 0);
    }
  }
  show(on: boolean) {
    for (const s of this.ships)
      s.mesh.visible = s.core.visible =
        on && (s.fall >= 0 ? s.fall < FUSE : !this.isDown(s.spec.id));
  }
  /** Whether a hit does anything. Says why when it does not. */
  strike(id: string): boolean {
    const g = this.game,
      s = this.ships.find(q => q.spec.id === id)!;
    if (this.exposed && !s.spec.sealed) {
      this.hurt = g.time;
      this.last = s;
      return true;
    }
    if (g.time > this.told + 8) {
      this.told = g.time;
      g.hud.toast(
        t(
          s.spec.sealed && this.exposed
            ? 'The shield of this ship cannot be broken yet.'
            : 'The big mothership shields the small ones. Bring that one down first.',
        ),
        'bad',
      );
    }
    return false;
  }
  sink(id: string) {
    const g = this.game,
      s = this.ships.find(q => q.spec.id === id)!;
    g.stats[this.key(id)] = 1;
    s.fall = 0;
    s.boom = 0;
    s.core.visible = false;
    g.addCash(1000);
    g.career.add(250);
    g.audio.play('mothership', {vol: 0.9, rate: 1.4});
    g.fx.shake = 1.2;
    g.hud.banner(
      t('Get away from it!'),
      t('The ship explodes in ten seconds.'),
    );
    g.voice.say(['sm_run']);
    g.save();
  }
  update(dt: number) {
    const g = this.game,
      j = g.air.jet;
    for (const s of this.ships) {
      if (s.fall >= 0) {
        this.burn(s, dt);
        continue;
      }
      if (!s.mesh.visible) continue;
      s.mesh.rotation.y += dt * 0.02;
      s.core.scale.setScalar(
        s.spec.r * 0.085 * (1 + Math.sin(g.time * 5 + s.spec.x) * 0.1),
      );
      if (j && !g.air.active && !g.cinematic) {
        if (!s.target || !g.air.targets.includes(s.target)) {
          const seen = s.target;
          const mark = new THREE.Object3D();
          mark.position.copy(s.core.position);
          g.scene.add(mark);
          mark.updateMatrixWorld(true);
          s.target = g.air.add(
            TargetKind.Small,
            mark,
            s.spec.id,
            s.spec.r * 0.4,
            HEALTH,
          );
          if (seen) s.target.health = seen.health;
        }
      }
      if (j && !g.cinematic) g.air.bump(j, s.hull);
    }
  }
  /** Beaten: small explosions run over the hull for ten seconds, then it blows up in the air. Whoever is still near it dies. */
  private burn(s: Small, dt: number) {
    const g = this.game,
      was = s.fall,
      k = Math.min(1, (s.fall += dt) / FUSE),
      at = s.mesh.position,
      off = at.distanceTo(g.player.pos);
    if (was < FUSE) {
      at.y = s.spec.y - k * k * 160;
      s.mesh.rotation.z = k * k * 0.16;
      s.mesh.rotation.y += dt * 0.05;
      if (off < LETHAL * 2) {
        g.prompt = t(
          off < LETHAL ? 'Too close! [Shift] Get away: {n}' : 'Keep going: {n}',
          {n: Math.ceil(FUSE - s.fall)},
        );
        g.fx.shake = Math.max(g.fx.shake, k * 0.35);
      }
      if ((s.boom -= dt) < 0) {
        s.boom = 0.42 - k * 0.3;
        const a = Math.random() * 6.28,
          d = Math.sqrt(Math.random()) * s.spec.r * 0.9;
        v.set(
          at.x + Math.sin(a) * d,
          at.y + (Math.random() < 0.5 ? 9 : -14),
          at.z + Math.cos(a) * d,
        );
        g.fx.explosion(
          v,
          10 + Math.random() * 16 + k * 16,
          Math.random() < 0.4,
        );
        g.audio.play('explosion', {
          at: v,
          range: 2500,
          vol: 0.6,
          gap: 0.12,
          rate: 1.1,
        });
      }
      if (s.fall < FUSE) return;
      this.blast(s, off);
    }
    const b = Math.min(1, Math.max(0.001, (s.fall - FUSE) / BLAST));
    this.nova.at(b, s.spec.r, LETHAL);
    if (b < 1) return;
    s.fall = -1;
    at.set(s.spec.x, s.spec.y, s.spec.z);
    s.mesh.rotation.set(0, 0, 0);
  }
  private blast(s: Small, off: number) {
    const g = this.game,
      at = s.mesh.position,
      j = g.air.jet;
    s.mesh.visible = false;
    this.nova.mesh.position.copy(at);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7,
        d = i ? s.spec.r * 0.7 : 0;
      g.fx.explosion(
        v.set(
          at.x + Math.sin(a) * d,
          at.y + (i % 3) * 30 - 30,
          at.z + Math.cos(a) * d,
        ),
        i ? 90 : 220,
        i % 3 === 0,
      );
    }
    g.audio.play('explosion', {vol: 1.3, rate: 0.45, gap: 0});
    g.fx.shake = off < LETHAL * 3 ? 1.6 : 0.5;
    const kills = off <= LETHAL && !g.cinematic;
    if (s.spec.door && !kills)
      g.hud.banner(t('The wall is open'), t('Fly through the golden gate.'));
    else
      g.hud.toast(
        t('Small mothership destroyed. Still in the sky: {n}', {n: this.left}),
        'good',
      );
    if (g.cinematic || off > LETHAL * 2) return;
    if (off > LETHAL) {
      if (j) g.vehicles.damage(j, 500 * (2 - off / LETHAL));
      return;
    }
    if (j) g.vehicles.shatter(j);
    for (const h of [g.player, g.partner])
      if (h.pos.distanceTo(at) < LETHAL) h.perish();
  }
}
const CORE = new THREE.SphereGeometry(1, 24, 16),
  CORE_SKIN = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.6, 0.25, 0.5),
  });
