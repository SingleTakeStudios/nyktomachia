import {THEIRS} from '../config.ts';
import * as THREE from 'three';
import {WEAPONS} from '../combat/weapons.ts';
import {PEDESTRIANS} from '../core/assets.ts';
import {clamp, dampAngle} from '../core/math.ts';
import type {Game} from '../game.ts';
import type {LineId} from '../story/missions.ts';
import type {RoadEdge} from '../world/roads.ts';
import {Npc} from './npc.ts';
import type {Vehicle} from './vehicles.ts';

const ARMS = [WEAPONS.pistol, WEAPONS.rifle, WEAPONS.shotgun, WEAPONS.rifle],
  P = {x: 0, z: 0, dx: 0, dz: 0};
const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!;

/** Somebody on the pavement. Strolls before the invasion; carries a gun and stands their ground after it. */
export class Pedestrian extends Npc {
  panic = 0;
  /** Seconds left of speaking to the couple before moving on. */ talk = 0;
  private readonly speed = 1.3 + Math.random() * 0.7;
  /** Somebody they have stopped to chat with. */
  mate: Pedestrian | null = null;
  private chat = Math.random() * 6;
  edge: RoadEdge;
  from: number;
  d: number;
  side: number;
  constructor(
    game: Game,
    model: string,
    x: number,
    z: number,
    edge: RoadEdge,
    d: number,
    side: number,
  ) {
    super(game, model, x, z);
    this.edge = edge;
    this.from = edge.a;
    this.d = d;
    this.side = side;
  }

  update(dt: number) {
    const g = this.game;
    this.firm = this.talk > 0;
    if (g.invaded !== (this.gun !== null))
      this.arm(g.invaded ? pick(ARMS) : null);
    const was = this.down;
    if (!this.lying(dt)) {
      if (was) this.panic = this.gun ? 0 : 5;
      if (this.talk > 0) this.speak(dt);
      else if (this.fight(dt, 44)) this.gait(0);
      else if (this.chatting()) this.gossip(dt);
      else this.stroll(dt);
      this.bump();
    }
    this.pose(dt);
  }
  private speak(dt: number) {
    const p = this.game.player.pos;
    this.talk -= dt;
    this.aiming = false;
    this.yaw = dampAngle(
      this.yaw,
      Math.atan2(p.x - this.pos.x, p.z - this.pos.z),
      7,
      dt,
    );
    this.rig.play('Talk', 0.3);
    this.rig.speaking =
      this.talk > 0 &&
      this.game.voice.speaking === (this.female ? 'civ_f' : 'civ_m');
    this.rig.showGun(this.talk <= 0);
  }
  private chatting() {
    const m = this.mate;
    if (
      m &&
      (this.panic > 0 ||
        this.gun ||
        m.down ||
        m.mate !== this ||
        m.pos.distanceTo(this.pos) > 3)
    )
      this.mate = m.mate = null;
    return this.mate !== null;
  }
  /** Two people standing on the pavement, taking turns to speak. */
  private gossip(dt: number) {
    const m = this.mate!,
      p = this.pos;
    this.yaw = dampAngle(
      this.yaw,
      Math.atan2(m.pos.x - p.x, m.pos.z - p.z),
      5,
      dt,
    );
    this.chat += dt;
    this.rig.play(Math.sin(this.chat * 0.9) > 0 ? 'Talk' : 'Idle', 0.4);
    p.y = this.game.world.height(p.x, p.z);
    this.rig.legYaw = 0;
  }
  private stroll(dt: number) {
    const n = this.game.world.roads,
      sp = this.panic > 0 ? 5.6 : this.gun ? 3.1 : this.speed;
    this.panic -= dt;
    this.d += sp * dt;
    if (this.d > this.edge.len) {
      const node = n.other(this.edge, this.from),
        o = n.nodes[node]!.edges.filter(
          e => e !== this.edge.id && n.edges[e]!.urban === this.edge.urban,
        );
      if (o.length) this.edge = n.edges[pick(o)]!;
      this.from = node;
      this.d = 0;
    }
    n.sample(this.edge, this.from, clamp(this.d, 11, this.edge.len - 11), P);
    const off = this.edge.kerb * this.side,
      dx = P.x - P.dz * off - this.pos.x,
      dz = P.z + P.dx * off - this.pos.z,
      d = Math.hypot(dx, dz);
    if (d > 0.05) {
      const s = Math.min(d, sp * 1.25 * dt);
      this.pos.x += (dx / d) * s;
      this.pos.z += (dz / d) * s;
      this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 8, dt);
    }
    this.pos.y = this.game.world.height(this.pos.x, this.pos.z);
    this.rig.legYaw = 0;
    this.gait(sp);
  }
  private bump() {
    const g = this.game,
      p = this.pos;
    for (const v of g.vehicles.list) {
      if (v.spec.air && !v.s.grounded) continue; // far above them
      const dx = p.x - v.s.x,
        dz = p.z - v.s.z;
      if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue;
      const s = Math.sin(v.s.yaw),
        c = Math.cos(v.s.yaw),
        f = dx * s + dz * c,
        l = dx * c - dz * s,
        sp = v.lane ? v.lane.speed : Math.hypot(v.s.vx, v.s.vz);
      if (
        Math.abs(f) < v.spec.length / 2 + 0.3 &&
        Math.abs(l) < v.spec.width / 2 + 0.25 &&
        sp > 2.5
      ) {
        this.talk = 0;
        this.knock(v.s.vx * 0.7, v.s.vz * 0.7, 3 + Math.random() * 2);
        if (v.driver === g.player) g.events.emit('pedHit', {pos: p});
        return;
      }
    }
    if (
      !g.player.vehicle &&
      p.distanceTo(g.player.pos) < 0.8 &&
      Math.hypot(g.player.vel.x, g.player.vel.z) > 6
    ) {
      this.panic = 3;
      g.voice.civilian(p, this.female);
    }
  }
}

/** The most people about at once: in the streets, and walking the country roads. Fewer on weak machines, and fewer once the island is at war. */
const CROWD = {
    low: {town: 22, country: 4},
    medium: {town: 40, country: 7},
    high: {town: 50, country: 9},
  },
  WAR = 0.45,
  REACH = 115;

/** Street life around the player, and the drivers who hand over their cars. */
export class Pedestrians {
  readonly list: Pedestrian[] = [];
  private game: Game;
  private t = 0;
  private said = 0;
  private streets: RoadEdge[] = [];
  private lanes: RoadEdge[] = [];
  private scan = 0;
  constructor(game: Game) {
    this.game = game;
    const scare = (pos: THREE.Vector3, r: number) => {
      for (const p of this.list)
        if (!p.gun && p.pos.distanceTo(pos) < r) p.panic = 7;
    };
    game.events.on('shotFired', e => scare(e.pos, 55));
    game.events.on('explosion', e => scare(e.pos, 90));
  }
  clear() {
    for (const p of this.list) p.dispose();
    this.list.length = 0;
  }
  update(dt: number) {
    const g = this.game;
    if ((this.t -= dt) <= 0) {
      this.t = 0.35;
      this.populate();
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]!;
      if (p.pos.distanceTo(g.player.pos) > 130) {
        p.dispose();
        this.list.splice(i, 1);
      } else p.update(dt * g.still.rate(p.pos.x, p.pos.y, p.pos.z));
    }
  }
  /** The driver of a borrowed car steps out, cheers the couple on, and joins the fight on foot. */
  handOver(v: Vehicle): Pedestrian {
    const g = this.game,
      off = v.spec.width / 2 + 1.5,
      at = new THREE.Vector3(
        v.s.x + Math.cos(v.s.yaw) * off,
        v.s.y,
        v.s.z - Math.sin(v.s.yaw) * off,
      );
    g.world.collision.resolve(at, 0.4, 1.7);
    const r = g.world.roads.nearestPoint(at.x, at.z),
      p = new Pedestrian(
        g,
        pick(PEDESTRIANS),
        at.x,
        at.z,
        r.edge,
        r.edge.len / 2,
        1,
      );
    p.yaw = v.s.yaw + Math.PI / 2;
    this.list.push(p);
    if (g.invaded) {
      p.talk = 7;
      const sex = p.female ? 'f' : 'm';
      g.voice.interject(`ow_${sex}${(this.said++ % 3) + 1}` as LineId);
    }
    return p;
  }
  /** Keeps the roads near the player as busy as they should be. */
  private populate() {
    if (THEIRS) return;
    const g = this.game,
      me = g.player.pos,
      most = CROWD[g.settings.quality],
      k = g.invaded ? WAR : 1;
    if ((this.scan -= 0.35) <= 0) {
      // the roads within reach change slowly
      this.scan = 1;
      this.streets = [];
      this.lanes = [];
      for (const e of g.world.roads.edges) {
        if (e.len < 30) continue;
        const n = e.pts.length,
          x = (e.pts[0]! + e.pts[n - 2]!) / 2,
          z = (e.pts[1]! + e.pts[n - 1]!) / 2;
        if (Math.hypot(x - me.x, z - me.z) < REACH + e.len / 2)
          (e.urban ? this.streets : this.lanes).push(e);
      }
    }
    let town = 0,
      country = 0;
    for (const p of this.list)
      if (p.edge.urban) town++;
      else country++;
    const room =
      Math.min(most.town, this.streets.reduce((s, e) => s + e.len, 0) / 45) * k;
    for (let i = 0; i < 3 && town < room; i++) town += this.spawn(this.streets);
    if (country < Math.min(most.country, this.lanes.length * 3) * k)
      this.spawn(this.lanes);
  }
  /** Puts somebody, or two people chatting, beside one of these roads, out of sight. Returns how many. */
  private spawn(roads: RoadEdge[]): number {
    const g = this.game,
      n = g.world.roads;
    if (!roads.length) return 0;
    for (let k = 0; k < 40; k++) {
      const e = pick(roads),
        d = 12 + Math.random() * (e.len - 24),
        side = Math.random() < 0.5 ? 1 : -1;
      n.sample(e, e.a, d, P);
      const x = P.x - P.dz * e.kerb * side,
        z = P.z + P.dx * e.kerb * side,
        dist = Math.hypot(x - g.player.pos.x, z - g.player.pos.z);
      if (
        dist < 28 ||
        dist > REACH ||
        g.world.height(x, z) < 0.3 ||
        (dist < 75 &&
          g.cameraSees(new THREE.Vector3(x, g.world.height(x, z), z)))
      )
        continue;
      const a = new Pedestrian(g, pick(PEDESTRIANS), x, z, e, d, side);
      this.list.push(a);
      if (g.invaded || !e.urban || Math.random() > 0.22) return 1;
      const b = new Pedestrian(
        g,
        pick(PEDESTRIANS),
        x + P.dx * 1.15,
        z + P.dz * 1.15,
        e,
        d + 1.15,
        side,
      );
      a.mate = b;
      b.mate = a;
      this.list.push(b);
      return 2;
    }
    return 0;
  }
}
