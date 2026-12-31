import * as THREE from 'three';
import {WEAPONS} from '../combat/weapons.ts';
import {dampAngle} from '../core/math.ts';
import type {Game} from '../game.ts';
import type {LineId} from '../story/missions.ts';
import {Npc} from './npc.ts';

/** Who is waiting for a delivery, and what they say when they get it. */
export interface Recipient {
  model: string;
  role: string;
  line: LineId;
  /** Called out when the courier comes near. */ hello?: LineId;
}
const HANDS = new THREE.Vector3(0, 0.92, 0.42),
  PASS = 0.55;

/** Somebody waiting at the door for their parcel. */
export class Customer extends Npc {
  readonly who: Recipient;
  private readonly home: number;
  private t = 0;
  private item: THREE.Object3D | null = null;
  private from = new THREE.Vector3();
  private greeted = false;
  private waited = 0;
  private way = 1;
  private readonly scary: boolean;
  constructor(
    game: Game,
    who: Recipient,
    x: number,
    z: number,
    yaw: number,
    scary: boolean,
  ) {
    super(game, who.model, x, z, yaw, game.world.collision.perch(x, z));
    this.who = who;
    this.home = yaw;
    this.firm = true;
    this.scary = scary;
  }
  get served() {
    return this.t > 0;
  }
  private get hello() {
    return this.who.hello;
  }
  private get nudge(): LineId | undefined {
    return this.who.role === 'civ_f'
      ? 'n_f'
      : this.who.role === 'civ_m'
        ? 'n_m'
        : undefined;
  }
  /** Calls out to a courier who comes near, and once more to one who then just stands there. */
  private greet(dt: number, d: number) {
    const g = this.game,
      slow = !g.player.vehicle || Math.abs(g.player.vehicle.speed) < 6;
    if (g.cinematic || g.player.down) return;
    if (!this.greeted) {
      if (d < 15 && slow && this.hello && !g.voice.talking) {
        this.greeted = true;
        g.voice.say([this.hello]);
      }
      return;
    }
    if (d > 12) this.waited = 0;
    else if ((this.waited += dt) > 14 && this.nudge && !g.voice.talking) {
      this.waited = -1e9;
      g.voice.say([this.nudge]);
    }
  }

  /** Takes the item out of the courier's hands. */
  take(item: THREE.Object3D | null) {
    const g = this.game,
      me = g.player;
    this.t = 0.001;
    me.yaw = Math.atan2(this.pos.x - me.pos.x, this.pos.z - me.pos.z);
    this.way = me.pos.x > this.pos.x ? -1 : 1;
    this.item = item;
    this.rig.showGun(false);
    if (item) {
      item.getWorldPosition(this.from);
      g.scene.attach(item);
    }
    if (!this.rig.carrying) this.rig.once('Interact', 1.4, 0.7);
    g.voice.drop(this.hello, this.nudge);
    g.voice.interject(this.who.line);
  }
  update(dt: number) {
    const g = this.game,
      me = g.player,
      d = this.pos.distanceTo(me.pos),
      look = Math.atan2(me.pos.x - this.pos.x, me.pos.z - this.pos.z);
    if (this.gun === null && g.invaded && !this.served)
      this.arm(WEAPONS.shotgun);
    if (this.lying(dt)) {
      this.pose(dt);
      return;
    }
    this.rig.speaking = g.voice.speaking === this.who.role;
    if (this.served) this.t += dt;
    const busy =
      this.served &&
      (this.t < 4 ||
        (this.t < 20 && (this.rig.speaking || g.voice.pending(this.who.line))));
    if (!this.served || busy) {
      if (!this.served && this.fight(dt, 40)) {
        this.pose(dt);
        return;
      }
      this.vel.set(0, 0, 0);
      this.yaw = dampAngle(this.yaw, d < 20 ? look : this.home, 6, dt);
      if (!this.served) this.greet(dt, d);
      const talk = this.rig.speaking && !this.rig.carrying;
      this.rig.play(talk ? 'Talk' : 'Idle', 0.3);
    } else if (this.scary)
      this.walk(dt, -Math.sin(look), -Math.cos(look), this.t < 9 ? 1.6 : 0); // backs off from the crate
    else {
      this.firm = false;
      this.walk(dt, this.way, 0, 1.5);
    }
    this.pass();
    this.pose(dt);
  }
  /** Moves the item from the courier's hands to ours, or to the ground if nobody would want to hold it. */
  private pass() {
    const i = this.item;
    if (!i || i.parent === this.rig.root) return;
    const k = Math.min(1, this.t / PASS),
      e = k * k * (3 - 2 * k);
    const to = this.scary
      ? new THREE.Vector3().lerpVectors(this.pos, this.from, 0.5)
      : HANDS.clone()
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw)
          .add(this.pos);
    if (this.scary) to.y = this.game.world.height(to.x, to.z) + 0.02;
    i.position.lerpVectors(this.from, to, e);
    if (k === 1) {
      if (this.scary) {
        this.item = null;
        this.left = i;
      } else {
        this.rig.root.add(i);
        i.position.copy(HANDS);
        i.rotation.set(0, 0, 0);
        this.rig.load =
          new THREE.Box3().setFromObject(i).getSize(new THREE.Vector3()).x / 2;
        this.rig.carrying = true;
      }
    }
  }
  private left: THREE.Object3D | null = null;
  override dispose() {
    this.item?.removeFromParent();
    this.left?.removeFromParent();
    super.dispose();
  }
}

/** The people at the other end of every delivery. */
export class Customers {
  readonly list: Customer[] = [];
  private game: Game;
  constructor(game: Game) {
    this.game = game;
  }
  clear() {
    for (const c of this.list) c.dispose();
    this.list.length = 0;
  }
  private at(x: number, z: number) {
    return this.list.find(
      c => !c.served && Math.hypot(c.pos.x - x, c.pos.z - z) < 6,
    );
  }
  /** Makes sure somebody is waiting behind the drop-off point. `yaw` is the way they face. */
  expect(who: Recipient, x: number, z: number, yaw: number, scary = false) {
    const g = this.game;
    if (this.at(x, z)) return;
    for (const c of [...this.list]) if (!c.served) this.remove(c);
    const p = {x: x - Math.sin(yaw) * 1.15, y: 0, z: z - Math.cos(yaw) * 1.15};
    p.y = g.world.collision.perch(p.x, p.z);
    g.world.collision.resolve(p, 0.4, 1.75);
    this.list.push(new Customer(g, who, p.x, p.z, yaw, scary));
  }
  /** Whether somebody stands there and waits. The van may have been parked on the marker, and then the person beside it is what counts. */
  waiting(x: number, z: number) {
    return !!this.at(x, z);
  }
  /** True once the player is close enough to hand something over. Standing on the marker always is, even where a wall pushed the recipient aside. */
  reach(x: number, z: number) {
    const c = this.at(x, z),
      p = this.game.player.pos;
    return (
      !c ||
      Math.hypot(c.pos.x - p.x, c.pos.z - p.z) <
        Math.max(1.7, Math.hypot(c.pos.x - x, c.pos.z - z) + 0.6)
    );
  }
  /** Hands over the item. Returns false if nobody is there to take it. */
  deliver(item: THREE.Object3D | null, x: number, z: number) {
    const c = this.at(x, z);
    if (!c) {
      item?.removeFromParent();
      return false;
    }
    if (c.down) c.revive();
    c.take(item);
    return true;
  }
  private remove(c: Customer) {
    c.dispose();
    this.list.splice(this.list.indexOf(c), 1);
  }
  update(dt: number) {
    for (const c of [...this.list]) {
      c.update(dt);
      const d = c.pos.distanceTo(this.game.player.pos);
      if (
        d > 190 ||
        (c.served && (d > 45 || (d > 14 && !this.game.cameraSees(c.pos))))
      )
        this.remove(c);
    }
  }
}
