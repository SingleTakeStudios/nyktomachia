import { clamp, damp, wrapAngle } from '../core/math.ts';
import type { CollisionWorld } from '../world/collision.ts';

export interface VehicleSpec {
  id: string; name: string; model: string; scale: number; bike: boolean;
  length: number; width: number; height: number; wheelbase: number; wheelRadius: number; seatY: number; seatX: number; seatZ: number;
  power: number; top: number; grip: number; health: number; mass: number; /** Flies: see flight.ts. */ air?: boolean;
}
export interface DriveInput { throttle: number; steer: number; handbrake: boolean; /** Asks for nitro; `stepNitro` decides whether there is any. */ nitro?: boolean; /** The jet's second nitro. */ hyper?: boolean; /** Where a pilot is looking, in world angles. */ look?: { yaw: number; pitch: number } }
export interface VehicleState { x: number; y: number; z: number; yaw: number; vx: number; vy: number; vz: number; pitch: number; roll: number; steer: number; grounded: boolean; air: number; slip: number; spin: number }
export const newVehicleState = (x: number, y: number, z: number, yaw: number): VehicleState => ({ x, y, z, yaw, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, steer: 0, grounded: true, air: 0, slip: 0, spin: 0 });

/** Super speed: 500 km/h in anything, how much stronger the engine gets, and how many seconds a full tank lasts and takes to refill. */
export const NITRO = { speed: 500 / 3.6, power: 3.6, burn: 4.5, refill: 9, /** For now the tank never empties. Set to false to bring the limit back. */ endless: true };
export interface NitroState { tank: number; on: boolean; spent: boolean }
/** Burns or refills the tank. Once it runs dry the key has to be let go before it fires again. */
export function stepNitro(n: NitroState, wants: boolean, dt: number, endless = NITRO.endless) {
  if (endless) { n.on = wants; n.tank = 1; n.spent = false; return; }
  if (!wants) n.spent = false; n.on = wants && !n.spent && (n.on || n.tank > 0.08);
  n.tank = clamp(n.tank + (n.on ? -dt / NITRO.burn : dt / NITRO.refill), 0, 1); if (n.on && n.tank === 0) { n.on = false; n.spent = true; }
}

/** How hard the pedal and the handbrake bite, in m/s². The pedal bites harder the faster you go, so 500 km/h can still be stopped. */
const BRAKE = { pedal: 44, perSpeed: 0.35, hand: 18 };
const G = 15; // heavier than real gravity: jumps stay snappy
export interface StepResult { impact: number; nx: number; nz: number; landed: number; water: number }

/** Arcade car model: bicycle steering, lateral grip with handbrake drift, slope gravity and ballistic jumps. Pure and deterministic. */
export function stepVehicle(s: VehicleState, spec: VehicleSpec, input: DriveInput, dt: number, world: CollisionWorld, boost = 1): StepResult {
  const out: StepResult = { impact: 0, nx: 0, nz: 0, landed: 0, water: 0 };
  const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
  let f = s.vx * sin + s.vz * cos, l = s.vx * cos - s.vz * sin; // forward and left speed
  const speed = Math.abs(f), limit = 0.62 / (1 + speed * (spec.bike ? 0.045 : 0.055));
  s.steer = damp(s.steer, -input.steer * limit, input.steer ? 7 : 11, dt);

  const n = input.nitro ? NITRO : null, grip = spec.grip * (n ? 1.25 + speed / 70 : 1); // extra grip, or it could not follow a road at all
  if (s.grounded) {
    const top = n ? n.speed * 1.08 : spec.top * boost, power = spec.power * boost * (n ? n.power : 1), h = spec.wheelbase / 2;
    const slope = (world.height(s.x + sin * h, s.z + cos * h) - world.height(s.x - sin * h, s.z - cos * h)) / spec.wheelbase;
    if (input.throttle * f < -0.4) f -= Math.sign(f) * Math.min(speed, (BRAKE.pedal + speed * BRAKE.perSpeed) * Math.abs(input.throttle) * dt); // braking
    else if (input.throttle > 0) f += input.throttle * power * Math.max(0, 1 - (speed / top) ** 2) * dt;
    else if (input.throttle < 0) f += input.throttle * spec.power * 0.6 * Math.max(0, 1 - speed / 11) * dt;
    f -= (slope * G * 0.55 + Math.sign(f) * Math.min(speed / dt, input.throttle ? 0.25 : 2.2) + f * 0.012) * dt;
    if (speed > top * 1.05) f -= Math.sign(f) * (speed - top) * 0.6 * dt; // settles back once the nitro is gone
    if (n) f = Math.min(f, n.speed);
    if (input.handbrake) f -= Math.sign(f) * Math.min(speed, BRAKE.hand * dt);
    const maxTurn = (grip * (input.handbrake ? 1.5 : 1.15)) / Math.max(speed, 1);
    let turn = clamp((f / spec.wheelbase) * Math.tan(s.steer), -maxTurn, maxTurn);
    if (input.handbrake && speed > 6) turn *= 1.35;
    s.yaw = wrapAngle(s.yaw + turn * dt);
    const before = l;
    l = damp(l, 0, input.handbrake ? 1.5 : spec.grip * 0.36, dt);
    s.slip = damp(s.slip, clamp(Math.abs(before) / 7 + (input.handbrake && speed > 6 ? 0.4 : 0), 0, 1), 9, dt);
    s.roll = damp(s.roll, spec.bike ? clamp(-turn * f * 0.055, -0.75, 0.75) : clamp(turn * f * 0.0065, -0.12, 0.12), 6, dt);
    // Velocity keeps its world direction while the body rotates, which is what produces drift.
    const vx = f * sin + l * cos, vz = f * cos - l * sin, k = 1 - Math.exp(-(input.handbrake ? 2 : spec.grip * 0.5) * dt), v = Math.hypot(vx, vz), sg = Math.sign(f) || 1;
    s.vx = vx + (Math.sin(s.yaw) * v * sg - vx) * k * (speed > 1 ? 1 : 0); s.vz = vz + (Math.cos(s.yaw) * v * sg - vz) * k * (speed > 1 ? 1 : 0);
  } else { s.slip = damp(s.slip, 0, 5, dt); s.yaw = wrapAngle(s.yaw - input.steer * 0.5 * dt); }

  s.x += s.vx * dt; s.z += s.vz * dt; s.spin += (f / spec.wheelRadius) * dt;

  // Body collision: three circles along the length.
  const r = spec.width / 2 + 0.05, reach = spec.length / 2 - r;
  for (const o of spec.bike ? [0] : [-reach, 0, reach]) {
    const p = { x: s.x + Math.sin(s.yaw) * o, y: s.y + 0.4, z: s.z + Math.cos(s.yaw) * o }, ox = p.x, oz = p.z, hit = world.resolve(p, r, spec.height - 0.4);
    if (!hit) continue;
    s.x += p.x - ox; s.z += p.z - oz;
    const vn = s.vx * hit.nx + s.vz * hit.nz;
    if (vn < 0) {
      s.vx -= hit.nx * vn * 1.25; s.vz -= hit.nz * vn * 1.25;
      if (o) s.yaw = wrapAngle(s.yaw + Math.sign(o) * (hit.nx * Math.cos(s.yaw) - hit.nz * Math.sin(s.yaw)) * Math.min(-vn, 14) * 0.012);
      if (-vn > out.impact) { out.impact = -vn; out.nx = hit.nx; out.nz = hit.nz; }
    }
  }

  // Suspension-free ride height from wheel contact points.
  const S = Math.sin(s.yaw), C = Math.cos(s.yaw), hb = spec.wheelbase / 2, hw = spec.width * 0.4;
  const front = world.height(s.x + S * hb, s.z + C * hb), back = world.height(s.x - S * hb, s.z - C * hb), left = world.height(s.x + C * hw, s.z - S * hw), right = world.height(s.x - C * hw, s.z + S * hw);
  const ground = Math.max((front + back) / 2, world.height(s.x, s.z) - 0.05), prev = s.y;
  s.vy -= G * dt; s.y += s.vy * dt;
  if (s.y <= ground + (s.grounded ? 0.14 : 0)) {
    if (!s.grounded) { out.landed = s.air; out.impact = Math.max(out.impact, Math.max(0, -s.vy - 9) * 0.8); }
    s.y = ground; s.vy = clamp((ground - prev) / dt, -14, 11); s.grounded = true; s.air = 0;
    s.pitch = damp(s.pitch, -Math.atan2(front - back, spec.wheelbase), 12, dt);
    if (!spec.bike) s.roll = damp(s.roll, s.roll * 0.4 - Math.atan2(right - left, spec.width * 0.8), 9, dt);
  } else { s.grounded = false; s.air += dt; s.pitch = damp(s.pitch, clamp(-s.vy * 0.035, -0.35, 0.4), 1.6, dt); }
  out.water = Math.max(0, -ground);
  if (out.water > 0.5) { const drag = Math.exp(-2.6 * dt); s.vx *= drag; s.vz *= drag; }
  return out;
}

export const VEHICLES: Record<string, VehicleSpec> = Object.fromEntries(([
  { id: 'van', name: 'Pelekanos Van', model: 'van', scale: 1, bike: false, length: 5.4, width: 2.15, height: 2.5, wheelbase: 3.4, wheelRadius: 0.42, seatY: 0.62, seatX: 0.48, seatZ: 1.1, power: 11.5, top: 33, grip: 11, health: 260, mass: 2.4 },
  { id: 'coupe', name: 'Aetos GT', model: 'car_coupe', scale: 1.12, bike: false, length: 4.4, width: 2.05, height: 1.35, wheelbase: 2.8, wheelRadius: 0.3, seatY: 0.02, seatX: 0.4, seatZ: -0.2, power: 17, top: 52, grip: 15, health: 160, mass: 1.3 },
  { id: 'sport', name: 'Meltemi Roadster', model: 'car_sport', scale: 0.82, bike: false, length: 4.6, width: 2.15, height: 1.5, wheelbase: 2.75, wheelRadius: 0.36, seatY: 0.06, seatX: 0.42, seatZ: -0.25, power: 19, top: 57, grip: 15.5, health: 160, mass: 1.35 },
  { id: 'suv', name: 'Island Cruiser', model: 'car_suv', scale: 1.1, bike: false, length: 4.6, width: 2.25, height: 1.65, wheelbase: 2.85, wheelRadius: 0.34, seatY: 0.2, seatX: 0.44, seatZ: 0, power: 13, top: 41, grip: 12.5, health: 220, mass: 1.9 },
  { id: 'pickup', name: 'Eleonas Pickup', model: 'car_pickup', scale: 0.95, bike: false, length: 4.9, width: 2.15, height: 1.75, wheelbase: 2.95, wheelRadius: 0.41, seatY: 0.3, seatX: 0.42, seatZ: 0.15, power: 13.5, top: 40, grip: 12, health: 240, mass: 2 },
  { id: 'police', name: 'Island Patrol', model: 'car_police', scale: 1.18, bike: false, length: 4.4, width: 2.05, height: 1.45, wheelbase: 2.7, wheelRadius: 0.31, seatY: 0.02, seatX: 0.4, seatZ: -0.1, power: 17, top: 50, grip: 14.5, health: 200, mass: 1.5 },
  { id: 'bike', name: 'Aura 650', model: 'bike', scale: 0.0172, bike: true, length: 2.2, width: 0.75, height: 1.2, wheelbase: 1.5, wheelRadius: 0.33, seatY: 0.02, seatX: 0, seatZ: -0.1, power: 21, top: 55, grip: 16, health: 110, mass: 0.35 },
] satisfies VehicleSpec[]).map(v => [v.id, v]));
