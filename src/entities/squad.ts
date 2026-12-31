import {WEAPONS} from '../combat/weapons.ts';
import {PEDESTRIANS, SERGEANT, SOLDIERS} from '../core/assets.ts';
import type {Game} from '../game.ts';
import type {Structure} from './aliens.ts';
import {Npc} from './npc.ts';

export interface SquadOrder {
  n: number;
  who:
    'army' | 'locals' | /** Those of the aliens who came over to us. */ 'kin';
  /** Drakos comes along in person. */ lead?: boolean;
}

/** An allied fighter: keeps near the player when the player is on foot, otherwise holds the post, and attacks whatever is in sight. */
export class Soldier extends Npc {
  private readonly slot: number;
  private readonly post: {x: number; z: number};
  private side = Math.random() < 0.5 ? 1 : -1;
  private stuck = 0;
  constructor(
    game: Game,
    model: string,
    x: number,
    z: number,
    yaw: number,
    slot: number,
  ) {
    super(game, model, x, z, yaw);
    this.slot = slot;
    this.post = {x, z};
  }

  update(dt: number) {
    if (this.lying(dt)) {
      this.pose(dt);
      return;
    }
    const g = this.game,
      me = g.player,
      busy = this.fight(dt, 62, this.building()),
      p = this.pos;
    let mx = 0,
      mz = 0,
      speed = 3.2;
    this.rig.speaking = this.model === SERGEANT && g.voice.speaking === 'sgt';
    if (busy) {
      const o = this.target?.pos ?? this.building()?.pos ?? p,
        dx = o.x - p.x,
        dz = o.z - p.z,
        d = Math.hypot(dx, dz) || 1,
        far = this.target ? 26 : 30;
      if (Math.random() < dt * 0.3) this.side *= -1;
      if (d > far) {
        mx = dx / d;
        mz = dz / d;
      } else if (d < 9) {
        mx = -dx / d;
        mz = -dz / d;
      } else {
        mx = (dz / d) * this.side * 0.45;
        mz = (-dx / d) * this.side * 0.45;
      }
    } else {
      const follow = !me.vehicle && !me.down && p.distanceTo(me.pos) < 85,
        a = me.yaw + Math.PI + (this.slot - 1.5) * 0.7,
        x = follow
          ? me.pos.x + Math.sin(a) * (4 + (this.slot % 2) * 2)
          : this.post.x,
        z = follow
          ? me.pos.z + Math.cos(a) * (4 + (this.slot % 2) * 2)
          : this.post.z,
        dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz);
      if (d > (follow ? 2.5 : 1.5)) {
        mx = dx / d;
        mz = dz / d;
        speed = d > 9 ? 5.8 : 3.2;
      }
    }
    for (const o of g.squad.list)
      if (o !== this) {
        const dx = p.x - o.pos.x,
          dz = p.z - o.pos.z,
          d = Math.hypot(dx, dz);
        if (d < 1.6 && d > 0.01) {
          mx += (dx / d) * 0.8;
          mz += (dz / d) * 0.8;
        }
      }
    this.stuck =
      Math.hypot(mx, mz) > 0.5 && Math.hypot(this.vel.x, this.vel.z) < 0.8
        ? this.stuck + dt
        : Math.max(0, this.stuck - dt);
    if (this.stuck > 0.4) {
      const k = mx;
      mx = mz * this.side;
      mz = -k * this.side;
      if (this.stuck > 2) {
        this.stuck = 0;
        this.side *= -1;
      }
    }
    const m = Math.max(1, Math.hypot(mx, mz));
    this.walk(dt, mx / m, mz / m, speed);
    this.pose(dt);
  }
  private building(): Structure | null {
    return (
      this.game.aliens.structures.find(
        s =>
          s.health > 0 &&
          Math.hypot(s.pos.x - this.pos.x, s.pos.z - this.pos.z) < 60,
      ) ?? null
    );
  }
}

/** Soldiers and volunteers who fight beside the couple at the big objectives. */
export class Squad {
  readonly list: Soldier[] = [];
  private game: Game;
  /** Set by `kin.ts` users: makes an allied alien. */ static kin:
    typeof Soldier | null = null;
  constructor(game: Game) {
    this.game = game;
  }
  clear() {
    for (const s of this.list) s.dispose();
    this.list.length = 0;
  }
  add(model: string, x: number, z: number, yaw: number, kin = false): Soldier {
    [x, z] = this.game.world.outdoors(x, z);
    const p = {x, y: this.game.world.height(x, z), z};
    this.game.world.collision.resolve(p, 0.5, 1.75);
    const s = new (kin && Squad.kin ? Squad.kin : Soldier)(
      this.game,
      model,
      p.x,
      p.z,
      yaw,
      this.list.length,
    );
    s.arm(WEAPONS.rifle);
    this.list.push(s);
    return s;
  }
  /** Puts a squad on a line across `yaw`, centred on a point. */
  deploy(o: SquadOrder, x: number, z: number, yaw: number) {
    for (let i = 0; i < o.n; i++) {
      const k = (i - (o.n - 1) / 2) * 2.6;
      this.add(
        o.lead && i === 0
          ? SERGEANT
          : o.who === 'army'
            ? SOLDIERS[i % SOLDIERS.length]!
            : PEDESTRIANS[(i * 3 + 2) % PEDESTRIANS.length]!,
        x + Math.cos(yaw) * k,
        z - Math.sin(yaw) * k,
        yaw,
        o.who === 'kin',
      );
    }
  }
  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i]!;
      if (s.pos.distanceTo(this.game.player.pos) > 230) {
        s.dispose();
        this.list.splice(i, 1);
      } else s.update(dt);
    }
  }
}
