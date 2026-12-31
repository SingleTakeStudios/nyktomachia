import type {Game} from '../game.ts';
import {CITY} from '../config.ts';
import {clamp, damp, wrapAngle} from '../core/math.ts';
import type {RoutePoint} from '../world/roads.ts';
import type {Vehicle} from './vehicles.ts';

const STEP = 2,
  TOWN_SPEED = 17,
  OPEN_SPEED = 27,
  SIDE_GRIP = 5.2,
  BRAKING = 5,
  SIGHT = 280; // overtaking at speed needs a long clear view
/** Evenly spaced samples of the line to drive: position, direction, safe speed and lane offset (metres right of the road centre). */
export interface DrivePath {
  x: number[];
  z: number[];
  dx: number[];
  dz: number[];
  v: number[];
  lane: number[];
  town: boolean[];
}

/** Turns a road-centre route into a smooth line in the right-hand lane, with a speed for every point on it. `clear` moves a point away from walls that stand too close. */
export function buildPath(
  route: RoutePoint[],
  clear?: (p: {x: number; z: number}) => void,
): DrivePath {
  const pts = route.filter(
      (p, i) =>
        i === 0 ||
        Math.hypot(p[0] - route[i - 1]![0], p[1] - route[i - 1]![1]) > 0.5,
    ),
    n = pts.length,
    ox: number[] = [],
    oz: number[] = [];
  const dir = (i: number) => {
    const a = pts[clamp(i, 0, n - 2)]!,
      b = pts[clamp(i, 0, n - 2) + 1]!,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as const;
  };
  for (let i = 0; i < n; i++) {
    // mitred offset, so both lanes stay parallel to the road through corners
    const [ax, az] = dir(i - 1),
      [bx, bz] = dir(i),
      k = (pts[i]![2] * 0.5) / Math.max(1 + ax * bx + az * bz, 0.6);
    ox.push(pts[i]![0] - (az + bz) * k);
    oz.push(pts[i]![1] + (ax + bx) * k);
  }
  let x: number[] = [],
    z: number[] = [];
  const cap: number[] = [],
    lane: number[] = [];
  let left = 0;
  for (let i = 0; i < n - 1; i++) {
    const l = Math.hypot(ox[i + 1]! - ox[i]!, oz[i + 1]! - oz[i]!);
    for (; left < l; left += STEP) {
      const t = left / l;
      x.push(ox[i]! + (ox[i + 1]! - ox[i]!) * t);
      z.push(oz[i]! + (oz[i + 1]! - oz[i]!) * t);
      cap.push(pts[i + 1]![3] || pts[i]![3] ? TOWN_SPEED : OPEN_SPEED);
      lane.push(Math.max(pts[i]![2], pts[i + 1]![2]) * 0.5);
    }
    left -= l;
  }
  x.push(ox[n - 1]!);
  z.push(oz[n - 1]!);
  cap.push(cap[cap.length - 1] ?? TOWN_SPEED);
  lane.push(lane[lane.length - 1] ?? 0);
  const m = x.length,
    smooth = (a: number[]) =>
      a.map((v, i) => {
        const w = Math.min(3, i, m - 1 - i);
        let s = 0;
        for (let k = -w; k <= w; k++) s += a[i + k]!;
        return w ? s / (2 * w + 1) : v;
      });
  for (let k = 0; k < 2; k++) {
    x = smooth(x);
    z = smooth(z);
  }
  if (clear)
    for (let k = 0; k < 3; k++) {
      if (k) {
        x = smooth(x);
        z = smooth(z);
      }
      for (let i = 0; i < m; i++) {
        const p = {x: x[i]!, z: z[i]!};
        clear(p);
        x[i] = p.x;
        z[i] = p.z;
      }
    }
  const dx: number[] = [],
    dz: number[] = [];
  for (let i = 0; i < m; i++) {
    const a = Math.max(0, i - 1),
      b = Math.min(m - 1, i + 1),
      l = Math.hypot(x[b]! - x[a]!, z[b]! - z[a]!) || 1;
    dx.push((x[b]! - x[a]!) / l);
    dz.push((z[b]! - z[a]!) / l);
  }
  const v = cap.map((c, i) => {
    const a = Math.max(0, i - 2),
      b = Math.min(m - 1, i + 2),
      turn =
        Math.abs(
          wrapAngle(Math.atan2(dx[b]!, dz[b]!) - Math.atan2(dx[a]!, dz[a]!)),
        ) /
        (Math.max(1, b - a) * STEP);
    return Math.min(c, Math.sqrt(SIDE_GRIP / Math.max(turn, 1e-4)));
  });
  v[m - 1] = 0;
  for (let i = m - 2; i >= 0; i--)
    v[i] = Math.min(v[i]!, Math.sqrt(v[i + 1]! ** 2 + 2 * BRAKING * STEP)); // brake in time for what comes next
  return {x, z, dx, dz, v, lane, town: cap.map(c => c === TOWN_SPEED)};
}

interface Other {
  s: number;
  d: number;
  along: number;
  long: number;
  wide: number;
}

/** The partner at the wheel: keeps to the right-hand lane, slows for bends, follows or overtakes traffic, and frees itself when stuck. */
export class AutoDriver {
  private game: Game;
  private path: DrivePath | null = null;
  private plan = -1;
  private car: Vehicle | null = null;
  private i = 0;
  private shift = 0;
  private lat = 0;
  private wait = 0;
  private rude = 0;
  private stuck = 0;
  private back = 0;
  private tries = 0;
  private turns = 0;
  private calm = 0;
  private blocked = 0;
  private squeeze = 0;
  constructor(game: Game) {
    this.game = game;
  }

  drive(v: Vehicle, dt: number) {
    const map = this.game.hud.map,
      speed = v.speed,
      sp = Math.abs(speed),
      s = v.s;
    if (map.planId !== this.plan || v !== this.car) {
      this.plan = map.planId;
      this.car = v;
      this.path =
        map.plan.length > 1
          ? buildPath(this.leg(map.plan), this.clearance(v))
          : null;
      this.i = 0;
      this.shift =
        this.lat =
        this.stuck =
        this.back =
        this.tries =
        this.turns =
        this.blocked =
        this.squeeze =
          0;
      if (this.path) this.track(v, 1e9);
    }
    const p = this.path;
    if (!p) {
      v.input = {
        throttle: sp > 1 ? -Math.sign(speed) * 0.7 : 0,
        steer: 0,
        handbrake: sp < 3,
      };
      return;
    }
    this.track(v, 40);
    const end = p.x.length - 1,
      remaining = (end - this.i) * STEP;
    if (
      remaining < (sp < 1.5 ? 10 : 4) &&
      Math.hypot(p.x[end]! - s.x, p.z[end]! - s.z) < 12
    ) {
      if (map.waypoint) map.arrive();
      v.input = {
        throttle: sp > 1 ? -Math.sign(speed) * 0.6 : 0,
        steer: 0,
        handbrake: sp < 3,
      };
      return;
    }

    let want = Math.min(p.v[this.i]!, p.v[Math.min(end, this.i + 2)]!);
    want = Math.min(
      want,
      this.traffic(v, p, want, dt),
      this.game.missions.listening === 'hush' ? 15 : Infinity,
    );
    this.lat += clamp(this.shift - this.lat, -dt * 3.2, dt * 3.2);
    // Pure pursuit: aim at a point ahead on the line and take the arc that reaches it.
    const ahead = 4.5 + sp * 0.42,
      k = Math.min(end, this.i + Math.round(ahead / STEP)),
      tx = p.x[k]! + p.dz[k]! * this.lat,
      tz = p.z[k]! - p.dx[k]! * this.lat,
      off = wrapAngle(Math.atan2(tx - s.x, tz - s.z) - s.yaw),
      reach = Math.max(4, Math.hypot(tx - s.x, tz - s.z));
    const wheel =
        Math.abs(off) > 1.5
          ? Math.sign(off)
          : Math.atan2(2 * v.spec.wheelbase * Math.sin(off), reach),
      limit = 0.62 / (1 + sp * (v.spec.bike ? 0.045 : 0.055));
    let steer = clamp(-wheel / limit, -1, 1);
    if (Math.abs(off) > 0.5)
      want = Math.min(want, Math.max(3.6, 13 - Math.abs(off) * 8));

    // Stuck against something: back out on the opposite lock, try again, and as a last resort restart on the road.
    this.stuck = sp < 0.8 && want > 2.5 && this.back <= 0 ? this.stuck + dt : 0;
    this.calm = sp > 5 ? this.calm + dt : 0;
    if (this.calm > 5) this.tries = this.turns = 0;
    if (this.blocked > 3.5) {
      this.blocked = 0;
      this.squeeze = 7;
      this.back = 1.1;
      if (++this.tries > 4) {
        this.tries = 0;
        this.back = 0;
        this.restart(v, p);
        return;
      }
    } // boxed in by something that is not moving: make room, then go round it
    // Three-point turn: facing the wrong way with the kerb coming up, so back up on the opposite lock. After the fifth time, over the kerb they go.
    if (
      Math.abs(off) > 1.1 &&
      this.back <= 0 &&
      speed > 0.5 &&
      this.turns < 5
    ) {
      const r = this.game.world.roads.nearestPoint(
        s.x + Math.sin(s.yaw) * (v.spec.length / 2 + speed * 0.35),
        s.z + Math.cos(s.yaw) * (v.spec.length / 2 + speed * 0.35),
      );
      if (r.dist > r.edge.half - 0.8) {
        this.back = 1.5;
        this.turns++;
      }
    }
    if (this.stuck > 1.3) {
      this.stuck = 0;
      this.back = 1.5 + this.tries * 0.4;
      if (++this.tries > 3) {
        this.tries = 0;
        this.back = 0;
        this.restart(v, p);
        return;
      }
    }
    if ((this.back -= dt) > 0) {
      if (this.behind(v)) this.back = 0;
      v.input = {throttle: -1, steer: -steer, handbrake: false};
      return;
    }
    const gap = want - speed;
    if (want < 0.4) steer *= 0.5;
    v.input = {
      throttle:
        gap > 0
          ? clamp(gap * 0.4, 0, 1)
          : gap > -0.6
            ? 0
            : clamp(gap * 0.16, -1, 0),
      steer,
      handbrake: want < 0.3 && sp < 1.5,
    };
  }

  /** The GPS plan ends at the goal itself. Leave the road for it only when the goal cannot be served from the kerb and the way is open. */
  private leg(plan: RoutePoint[]): RoutePoint[] {
    const g = this.game,
      goal = plan[plan.length - 1]!,
      kerb = plan[plan.length - 2]!,
      d = Math.hypot(goal[0] - kerb[0], goal[1] - kerb[1]),
      r = g.hud.map.waypoint ? 40 : (g.missions.goal?.r ?? 0),
      y = (p: RoutePoint) => g.world.height(p[0], p[1]) + 1;
    const road = plan.slice(1, -1);
    if (road.length < 2) return plan;
    return d > Math.max(r - 3, 16) &&
      d < 140 &&
      g.world.collision.clear(
        kerb[0],
        y(kerb),
        kerb[1],
        goal[0],
        y(goal),
        goal[1],
      )
      ? [...road, goal]
      : road;
  }
  /** Would the car clip a wall if it drove `lat` metres to the left of its line for the next few metres? */
  private room(v: Vehicle, p: DrivePath, lat: number) {
    const w = this.game.world;
    return (
      !CITY ||
      [1, 3, 5, 7].every(k => {
        const i = Math.min(p.x.length - 1, this.i + k),
          x = p.x[i]! + p.dz[i]! * lat,
          z = p.z[i]! - p.dx[i]! * lat;
        return !w.collision.resolve(
          {x, y: w.height(x, z) + 0.6, z},
          v.spec.width / 2 + 0.1,
          1.4,
        );
      })
    );
  }
  /** In Athens the line stays on the asphalt in hairpins, and gives way to the houses that stand in the lane. */
  private clearance(v: Vehicle) {
    const w = this.game.world,
      at = {x: 0, y: 0, z: 0};
    return CITY
      ? (p: {x: number; z: number}) => {
          const r = w.roads.nearestPoint(p.x, p.z),
            wide = Math.max(0.3, r.edge.half - v.spec.width / 2 - 0.2);
          if (r.dist > wide && r.dist < r.edge.half + 4) {
            const k = wide / r.dist;
            p.x = r.x + (p.x - r.x) * k;
            p.z = r.z + (p.z - r.z) * k;
          }
          at.x = p.x;
          at.z = p.z;
          at.y = w.height(p.x, p.z) + 0.6;
          w.collision.resolve(at, v.spec.width / 2 + 0.55, 1.4);
          p.x = at.x;
          p.z = at.z;
        }
      : undefined;
  }
  private track(v: Vehicle, window: number) {
    const p = this.path!,
      from = Math.max(0, this.i - 4),
      to = Math.min(p.x.length - 1, this.i + window);
    let bd = Infinity;
    for (let i = from; i <= to; i++) {
      const d = (p.x[i]! - v.s.x) ** 2 + (p.z[i]! - v.s.z) ** 2;
      if (d < bd) {
        bd = d;
        this.i = i;
      }
    }
  }
  /** Is there something right behind the bumper? */
  private behind(v: Vehicle): boolean {
    const s = v.s,
      sin = Math.sin(s.yaw),
      cos = Math.cos(s.yaw),
      h = v.spec.length / 2;
    if (
      this.game.vehicles.list.some(o => {
        const dx = o.s.x - s.x,
          dz = o.s.z - s.z,
          b = -(dx * sin + dz * cos);
        return (
          o !== v &&
          b > 0 &&
          b < h + o.spec.length / 2 + 1.2 &&
          Math.abs(dx * cos - dz * sin) < 2.2
        );
      })
    )
      return true;
    const at = {
      x: s.x - sin * (h + 0.6),
      y: s.y + 0.4,
      z: s.z - cos * (h + 0.6),
    };
    return (
      this.game.world.collision.resolve(at, v.spec.width / 2, 1.5) !== null
    );
  }
  private restart(v: Vehicle, p: DrivePath) {
    let i = Math.min(p.x.length - 1, this.i + 3);
    while (
      i < p.x.length - 1 &&
      this.game.vehicles.list.some(
        o => o !== v && Math.hypot(o.s.x - p.x[i]!, o.s.z - p.z[i]!) < 7,
      )
    )
      i++;
    const y = this.game.world.height(p.x[i]!, p.z[i]!);
    Object.assign(v.s, {
      x: p.x[i]!,
      y: y + 0.1,
      z: p.z[i]!,
      yaw: Math.atan2(p.dx[i]!, p.dz[i]!),
      vx: 0,
      vy: 0,
      vz: 0,
      steer: 0,
    });
    this.i = i;
    this.lat = this.shift = 0;
  }

  /** Returns the speed traffic allows, and picks a lane: `shift` is metres to the left of our own line. */
  private traffic(v: Vehicle, p: DrivePath, limit: number, dt: number): number {
    const near: Other[] = [],
      me = v.s,
      sp = Math.max(0, v.speed),
      end = p.x.length - 1,
      half = v.spec.length / 2;
    let want = Infinity,
      crossing = Infinity;
    for (const o of this.game.vehicles.list) {
      if (
        o === v ||
        Math.abs(o.s.x - me.x) > SIGHT ||
        Math.abs(o.s.z - me.z) > SIGHT
      )
        continue;
      let k = this.i,
        bd = Infinity;
      for (
        let i = Math.max(0, this.i - 8);
        i <= Math.min(end, this.i + SIGHT / STEP);
        i++
      ) {
        const d = (p.x[i]! - o.s.x) ** 2 + (p.z[i]! - o.s.z) ** 2;
        if (d < bd) {
          bd = d;
          k = i;
        }
      }
      if (bd > 150) continue;
      const dx = p.dx[k]!,
        dz = p.dz[k]!,
        vel = o.lane
          ? {
              x: Math.sin(o.s.yaw) * o.lane.speed,
              z: Math.cos(o.s.yaw) * o.lane.speed,
            }
          : {x: o.s.vx, z: o.s.vz},
        turn = Math.abs(Math.sin(o.s.yaw - Math.atan2(dx, dz))),
        face = Math.sqrt(1 - turn * turn);
      const across = vel.x * dz - vel.z * dx,
        other: Other = {
          s: (k - this.i) * STEP,
          d: (o.s.x - p.x[k]!) * dz - (o.s.z - p.z[k]!) * dx,
          along: vel.x * dx + vel.z * dz,
          long: (face * o.spec.length + turn * o.spec.width) / 2,
          wide: (face * o.spec.width + turn * o.spec.length) / 2,
        };
      near.push(other);
      if (Math.abs(across) > 1.5)
        for (let t = 0.3; t < 2.6; t += 0.3) {
          // someone crossing our line: would we meet?
          const i = Math.min(end, this.i + Math.round((sp * t) / STEP));
          if (
            i > this.i &&
            Math.hypot(
              p.x[i]! - o.s.x - vel.x * t,
              p.z[i]! - o.s.z - vel.z * t,
            ) < 3.4
          ) {
            crossing = Math.min(crossing, (i - this.i) * STEP);
            break;
          }
        }
    }
    const inWay = (o: Other, lat: number, room = 0.45) =>
        Math.abs(o.d - lat) < o.wide + v.spec.width / 2 + room,
      gapTo = (o: Other) => o.s - half - o.long;
    let lead: Other | null = null;
    for (const o of near)
      if (
        o.s > 0 &&
        (inWay(o, this.lat) || inWay(o, this.shift)) &&
        (!lead || gapTo(o) < gapTo(lead))
      )
        lead = o;
    const left = p.lane[this.i]! * 2;
    if (this.shift > 0) {
      // overtaking: pull back in as soon as our own lane is free
      const mine = near.some(
          o => inWay(o, 0) && o.s > -(half + o.long + 3) && o.s < 9 + sp * 0.9,
        ),
        oncoming = near.some(
          o =>
            o.along < -1 &&
            inWay(o, left) &&
            o.s > 0 &&
            o.s < 20 + (sp - o.along) * 1.6,
        );
      if (
        !mine ||
        (oncoming &&
          !near.some(o => inWay(o, 0) && Math.abs(o.s) < half + o.long + 2))
      )
        this.shift = 0;
    } else if (
      lead &&
      left > 2 &&
      lead.along > -1 &&
      lead.along < limit - 7 &&
      gapTo(lead) < 10 + sp * 1.3
    ) {
      const pass = Math.max((sp + limit) / 2, 6),
        run = gapTo(lead) + lead.long * 2 + half * 2 + 12,
        time = run / Math.max(pass - lead.along, 4),
        dist = pass * time,
        last = this.i + Math.ceil(dist / STEP);
      const open =
        last < end - 6 &&
        dist + 18 * time * +(lead.along >= 1) < SIGHT &&
        (lead.along < 1 || !p.town.slice(this.i, last + 15).includes(true)) &&
        p.v.slice(this.i, last).every(x => x > 11 || lead!.along < 1) &&
        !near.some(
          o =>
            o !== lead &&
            inWay(o, left, 0.2) &&
            (o.along < -1
              ? o.s > -6 && o.s < dist - o.along * time * 1.15 + 25
              : o.s > -10 && o.s < run + 14),
        );
      if (open) this.shift = left;
    }
    // Boxed in: ignore the usual overtaking manners and slide past on whichever side needs the smaller detour.
    const still = lead !== null && lead.along < 1 && gapTo(lead) < 12;
    this.blocked = sp < 1 && still && this.back <= 0 ? this.blocked + dt : 0;
    if ((this.squeeze -= dt) > 0 && lead && lead.along < 1) {
      const need = lead.wide + v.spec.width / 2 + 0.6,
        sides = [lead.d + need, lead.d - need].filter(
          d =>
            this.room(v, p, d) &&
            !near.some(
              o => o !== lead && o.s > 0 && o.s < 14 && inWay(o, d, 0.2),
            ),
        );
      if (sides.length)
        this.shift = sides.reduce((a, b) =>
          Math.abs(b) < Math.abs(a) ? b : a,
        );
      want = Math.max(gapTo(lead) * 0.8, inWay(lead, this.lat, 0.1) ? 1.6 : 4);
    } else if (
      this.shift < 0 &&
      !near.some(o => inWay(o, 0) && Math.abs(o.s) < half + o.long + 3)
    )
      this.shift = 0;
    else if (lead)
      want =
        Math.max(0, lead.along) +
        (gapTo(lead) - 3.5 - Math.max(0, lead.along) * 0.5) * 0.7;
    this.rude -= dt;
    if (crossing < Infinity && this.rude <= 0) {
      want = Math.min(want, (crossing - 7) * 0.8);
      if (sp < 1.5 && (this.wait += dt) > 2.2) {
        this.wait = 0;
        this.rude = 3;
      }
    } else if (crossing === Infinity) this.wait = damp(this.wait, 0, 1, dt);
    return Math.max(0, want);
  }
}
