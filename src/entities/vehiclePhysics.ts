import driving from '../config/driving.json' with {type: 'json'};
import vehicles from '../config/vehicles.json' with {type: 'json'};
import {BRAND} from '../config.ts';
import {clamp, damp, wrapAngle} from '../core/math.ts';
import type {CollisionWorld} from '../world/collision.ts';

export interface VehicleSpec {
  id: string;
  name: string;
  model: string;
  scale: number;
  bike: boolean;
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  wheelRadius: number;
  seatY: number;
  seatX: number;
  seatZ: number;
  power: number;
  top: number;
  grip: number;
  health: number;
  mass: number;
  /** Flies: see flight.ts. */ air?: boolean;
}
export interface DriveInput {
  throttle: number;
  steer: number;
  handbrake: boolean;
  /** Asks for nitro; `stepNitro` decides whether there is any. */ nitro?: boolean;
  /** The jet's second nitro. */ hyper?: boolean;
  /** Where a pilot is looking, in world angles. */ look?: {
    yaw: number;
    pitch: number;
  };
}
export interface VehicleState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  pitch: number;
  roll: number;
  steer: number;
  grounded: boolean;
  air: number;
  slip: number;
  spin: number;
}
/** Where the circles that stand for a vehicle are, along its length: three for a car, more for a bus, so that there is no gap between them. */
export function circles(spec: VehicleSpec, r: number): number[] {
  if (spec.bike) return [0];
  const reach = spec.length / 2 - r,
    n = Math.max(3, Math.ceil(reach / r) + 1);
  return Array.from({length: n}, (_, i) => -reach + (2 * reach * i) / (n - 1));
}
export const newVehicleState = (
  x: number,
  y: number,
  z: number,
  yaw: number,
): VehicleState => ({
  x,
  y,
  z,
  yaw,
  vx: 0,
  vy: 0,
  vz: 0,
  pitch: 0,
  roll: 0,
  steer: 0,
  grounded: true,
  air: 0,
  slip: 0,
  spin: 0,
});

/** Super speed: the same in anything, how much stronger the engine gets, and how many seconds a full tank lasts and takes to refill. */
export const NITRO = {...driving.nitro, speed: driving.nitro.speedKmh / 3.6};
export interface NitroState {
  tank: number;
  on: boolean;
  spent: boolean;
}
/** Burns or refills the tank. Once it runs dry the key has to be let go before it fires again. */
export function stepNitro(
  n: NitroState,
  wants: boolean,
  dt: number,
  /** Seconds a full tank lasts, and takes to fill again. Null for one that never runs dry. */
  tank: {burn: number; refill: number} | null = NITRO.endless ? null : NITRO,
) {
  if (!tank) {
    n.on = wants;
    n.tank = 1;
    n.spent = false;
    return;
  }
  if (!wants) n.spent = false;
  n.on = wants && !n.spent && (n.on || n.tank > 0.08);
  n.tank = clamp(n.tank + (n.on ? -dt / tank.burn : dt / tank.refill), 0, 1);
  if (n.on && n.tank === 0) {
    n.on = false;
    n.spent = true;
  }
}

/** How hard the pedal and the handbrake bite, in m/s². The pedal bites harder the faster you go, so that super speed can still be stopped. */
const BRAKE = driving.brake;
const G = driving.gravity; // heavier than real gravity: jumps stay snappy
export interface StepResult {
  impact: number;
  nx: number;
  nz: number;
  landed: number;
  water: number;
}

/** Arcade car model: bicycle steering, lateral grip with handbrake drift, slope gravity and ballistic jumps. Pure and deterministic. */
export function stepVehicle(
  s: VehicleState,
  spec: VehicleSpec,
  input: DriveInput,
  dt: number,
  world: CollisionWorld,
  boost = 1,
): StepResult {
  const out: StepResult = {impact: 0, nx: 0, nz: 0, landed: 0, water: 0};
  const sin = Math.sin(s.yaw),
    cos = Math.cos(s.yaw);
  let f = s.vx * sin + s.vz * cos,
    l = s.vx * cos - s.vz * sin; // forward and left speed
  const speed = Math.abs(f),
    limit = 0.62 / (1 + speed * (spec.bike ? 0.045 : 0.055));
  s.steer = damp(s.steer, -input.steer * limit, input.steer ? 7 : 11, dt);

  const n = input.nitro ? NITRO : null,
    grip = spec.grip * (n ? 1.25 + speed / 70 : 1); // extra grip, or it could not follow a road at all
  if (s.grounded) {
    const top = n ? n.speed * 1.08 : spec.top * boost,
      power = spec.power * boost * (n ? n.power : 1),
      h = spec.wheelbase / 2;
    const slope =
      (world.bed(s.x + sin * h, s.z + cos * h) -
        world.bed(s.x - sin * h, s.z - cos * h)) /
      spec.wheelbase;
    if (input.throttle * f < -0.4)
      f -=
        Math.sign(f) *
        Math.min(
          speed,
          (BRAKE.pedal + speed * BRAKE.perSpeed) *
            Math.abs(input.throttle) *
            dt,
        ); // braking
    else if (input.throttle > 0)
      f += input.throttle * power * Math.max(0, 1 - (speed / top) ** 2) * dt;
    else if (input.throttle < 0)
      f += input.throttle * spec.power * 0.6 * Math.max(0, 1 - speed / 11) * dt;
    f -=
      (slope * G * 0.55 +
        Math.sign(f) * Math.min(speed / dt, input.throttle ? 0.25 : 2.2) +
        f * 0.012) *
      dt;
    if (speed > top * 1.05) f -= Math.sign(f) * (speed - top) * 0.6 * dt; // settles back once the nitro is gone
    if (n) f = Math.min(f, n.speed);
    if (input.handbrake) f -= Math.sign(f) * Math.min(speed, BRAKE.hand * dt);
    const maxTurn =
      (grip * (input.handbrake ? 1.5 : 1.15)) / Math.max(speed, 1);
    let turn = clamp(
      (f / spec.wheelbase) * Math.tan(s.steer),
      -maxTurn,
      maxTurn,
    );
    if (input.handbrake && speed > 6) turn *= 1.35;
    s.yaw = wrapAngle(s.yaw + turn * dt);
    const before = l;
    l = damp(l, 0, input.handbrake ? 1.5 : spec.grip * 0.36, dt);
    s.slip = damp(
      s.slip,
      clamp(
        Math.abs(before) / 7 + (input.handbrake && speed > 6 ? 0.4 : 0),
        0,
        1,
      ),
      9,
      dt,
    );
    s.roll = damp(
      s.roll,
      spec.bike
        ? clamp(-turn * f * 0.055, -0.75, 0.75)
        : clamp(turn * f * 0.0065, -0.12, 0.12),
      6,
      dt,
    );
    // Velocity keeps its world direction while the body rotates, which is what produces drift.
    const vx = f * sin + l * cos,
      vz = f * cos - l * sin,
      k = 1 - Math.exp(-(input.handbrake ? 2 : spec.grip * 0.5) * dt),
      v = Math.hypot(vx, vz),
      sg = Math.sign(f) || 1;
    s.vx = vx + (Math.sin(s.yaw) * v * sg - vx) * k * (speed > 1 ? 1 : 0);
    s.vz = vz + (Math.cos(s.yaw) * v * sg - vz) * k * (speed > 1 ? 1 : 0);
  } else {
    s.slip = damp(s.slip, 0, 5, dt);
    s.yaw = wrapAngle(s.yaw - input.steer * 0.5 * dt);
  }

  s.x += s.vx * dt;
  s.z += s.vz * dt;
  s.spin += (f / spec.wheelRadius) * dt;

  // Body collision: circles along the length.
  const r = spec.width / 2 + 0.05;
  for (const o of circles(spec, r)) {
    const p = {
        x: s.x + Math.sin(s.yaw) * o,
        y: s.y + 0.4,
        z: s.z + Math.cos(s.yaw) * o,
      },
      up = world.height(p.x, p.z) - s.y;
    if (up > 0 && up < 1.2) p.y += up;
    /* the nose of a long one is higher up the slope */ const ox = p.x,
      oz = p.z,
      hit = world.resolve(p, r, spec.height - 0.4);
    if (!hit) continue;
    s.x += p.x - ox;
    s.z += p.z - oz;
    const vn = s.vx * hit.nx + s.vz * hit.nz;
    if (vn < 0) {
      s.vx -= hit.nx * vn * 1.25;
      s.vz -= hit.nz * vn * 1.25;
      if (o)
        s.yaw = wrapAngle(
          s.yaw +
            Math.sign(o) *
              (hit.nx * Math.cos(s.yaw) - hit.nz * Math.sin(s.yaw)) *
              Math.min(-vn, 14) *
              0.012,
        );
      if (-vn > out.impact) {
        out.impact = -vn;
        out.nx = hit.nx;
        out.nz = hit.nz;
      }
    }
  }

  // Suspension-free ride height from wheel contact points.
  const S = Math.sin(s.yaw),
    C = Math.cos(s.yaw),
    hb = spec.wheelbase / 2,
    hw = spec.width * 0.4;
  const front = world.bed(s.x + S * hb, s.z + C * hb),
    back = world.bed(s.x - S * hb, s.z - C * hb),
    left = world.bed(s.x + C * hw, s.z - S * hw),
    right = world.bed(s.x - C * hw, s.z + S * hw);
  const ground = Math.max((front + back) / 2, world.bed(s.x, s.z) - 0.05),
    prev = s.y;
  s.vy -= G * world.weight * dt;
  s.y += s.vy * dt;
  if (s.y <= ground + (s.grounded ? 0.14 : 0)) {
    if (!s.grounded) {
      out.landed = s.air;
      out.impact = Math.max(out.impact, Math.max(0, -s.vy - 9) * 0.8);
    }
    s.y = ground;
    s.vy = clamp((ground - prev) / dt, -14, 11);
    s.grounded = true;
    s.air = 0;
    s.pitch = damp(s.pitch, -Math.atan2(front - back, spec.wheelbase), 12, dt);
    if (!spec.bike)
      s.roll = damp(
        s.roll,
        s.roll * 0.4 - Math.atan2(right - left, spec.width * 0.8),
        9,
        dt,
      );
  } else {
    s.grounded = false;
    s.air += dt;
    s.pitch = damp(s.pitch, clamp(-s.vy * 0.035, -0.35, 0.4), 1.6, dt);
  }
  out.water = s.grounded
    ? Math.max(0, -ground)
    : 0; /* not while it flies over it */
  if (world.sea > 0 && s.grounded && world.depth(s.x, s.z) > 0.45) {
    const drag = Math.exp(-0.32 * dt);
    s.vx *= drag;
    s.vz *= drag;
  } // afloat
  if (out.water > 0.5) {
    const drag = Math.exp(-2.6 * dt);
    s.vx *= drag;
    s.vz *= drag;
  }
  return out;
}

export const VEHICLES = Object.fromEntries(
  Object.entries(vehicles).map(([id, v]) => [id, {id, ...v}]),
) as Record<string, VehicleSpec>;
if (BRAND) VEHICLES.van!.name = BRAND.van;
