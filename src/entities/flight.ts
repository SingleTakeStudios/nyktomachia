import jet from '../config/jet.json' with {type: 'json'};
import {CITY} from '../config.ts';
import {clamp, damp, wrapAngle} from '../core/math.ts';
import type {VehicleSpec, VehicleState} from './vehiclePhysics.ts';

/** The fighter shares the vehicle interface (seats, damage, HUD) but flies with `stepFlight` instead of driving. */
export const JET: VehicleSpec = {id: 'jet', ...jet.jet};
/** What flies on their world, once somebody there has given it to them. */
export const FLYER: VehicleSpec = {...JET, ...jet.flyer};
/** `ceiling` is only for battles: how far above the mothership they go. `edge` lies behind the plasma wall, for the time before there is one. Speeds in m/s, heights in metres above the sea. Over the cities the jet is for sightseeing: slow enough to find a street. */
export const FLIGHT = CITY ? jet.speeds.city : jet.speeds.island;
/** Where the pilot is looking, in world angles, and the levers. */
export interface FlightInput {
  yaw: number;
  pitch: number;
  throttle: number;
  steer: number;
  boost: boolean;
  /** The second nitro: many times the speed of sound. */ hyper?: boolean;
  /** In battle: no higher than this, where the enemy is. */ low?: number;
  /** In space there is no ground, but nobody goes lower than this either. */ floor?: number;
}
export interface FlightState {
  speed: number;
  turn: number;
  lift: number;
  /** 0 to 1, for the exhaust flame and the engine sound. */ thrust: number;
}
/** Nobody flies higher than this, in metres above the sea. */
export const TOP = jet.top;
/** The speed of sound, in m/s. */
export const MACH = jet.mach;
export const newFlight = (speed = 0): FlightState => ({
  speed,
  turn: 0,
  lift: 0,
  thrust: 0,
});
export interface FlightResult {
  /** Speed into the ground, when it touched harder than a landing. */ crash: number;
  landed: boolean;
  tookOff: boolean;
}

/** Arcade flight: the nose follows the pilot's eyes as fast as the airframe allows. Pure and deterministic. With no `input` the jet is a brick. */
export function stepFlight(
  s: VehicleState,
  f: FlightState,
  input: FlightInput | null,
  dt: number,
  ground: (x: number, z: number) => number,
  /** How high the houses within `pad` metres reach. */ roof?: (
    x: number,
    z: number,
    pad: number,
  ) => number,
): FlightResult {
  const out: FlightResult = {crash: 0, landed: false, tookOff: false},
    here = Math.max(ground(s.x, s.z), 0),
    th = input?.throttle ?? 0,
    hyper = input?.hyper ?? false,
    boost = hyper || (input?.boost ?? false),
    fast = f.speed > FLIGHT.boost * 1.05;
  f.thrust = damp(f.thrust, !input ? 0 : boost ? 1 : 0.45 + 0.3 * th, 4, dt);
  if (s.grounded) {
    f.speed +=
      (th > 0 || boost
        ? JET.power * (boost ? 1.7 : 1)
        : th < 0 && input
          ? -34
          : input
            ? -5
            : -14) * dt;
    f.speed = clamp(f.speed, 0, FLIGHT.boost);
    if (th <= 0 && !boost && f.speed < 0.6) f.speed = 0;
    f.turn = damp(
      f.turn,
      input
        ? (-input.steer * clamp(f.speed / 8, 0, 1) * 0.8) /
            (1 + f.speed * 0.045)
        : 0,
      6,
      dt,
    );
    s.yaw = wrapAngle(s.yaw + f.turn * dt);
    const S = Math.sin(s.yaw),
      C = Math.cos(s.yaw),
      b = JET.wheelbase / 2,
      slope = Math.atan2(
        ground(s.x + S * b, s.z + C * b) - ground(s.x - S * b, s.z - C * b),
        JET.wheelbase,
      );
    s.x += S * f.speed * dt;
    s.z += C * f.speed * dt;
    const y = ground(s.x, s.z);
    s.vx = S * f.speed;
    s.vz = C * f.speed;
    s.vy = (y - s.y) / Math.max(dt, 1e-4);
    s.y = y;
    s.pitch = damp(s.pitch, -slope, 8, dt);
    s.roll = damp(s.roll, 0, 8, dt);
    s.spin += (f.speed / JET.wheelRadius) * dt;
    if (
      input &&
      th >= 0 &&
      f.speed > FLIGHT.liftOff &&
      (input.pitch > 0.04 || f.speed > FLIGHT.liftOff * 1.35)
    ) {
      s.grounded = false;
      s.y += 0.4;
      f.lift = 0.22;
      out.tookOff = true;
    }
    if (y < -0.4) out.crash = 60; // rolled into the sea
    return out;
  }
  s.air += dt;
  const climb = -s.pitch,
    speedK = clamp(1.25 - f.speed / 620, 0.55, 1.1);
  if (input) {
    let aimYaw = input.yaw,
      aimPitch = clamp(input.pitch, -1.2, 1.2);
    if (Math.hypot(s.x, s.z) > FLIGHT.edge) aimYaw = Math.atan2(-s.x, -s.z); // nothing out there: come round for home
    const top = Math.min(input.low ?? TOP, TOP);
    aimPitch = Math.min(
      aimPitch,
      Math.max(Math.atan2(top - s.y, f.speed * 1.2), -0.15),
    ); // levels off at the top, and sinks back gently from above it
    if (input.floor !== undefined)
      aimPitch = Math.max(
        aimPitch,
        Math.atan2(input.floor - s.y, f.speed * 1.2),
      );
    if (fast && input.floor === undefined) {
      // far too fast to look out for hills: stays high, and only dives as steeply as it can pull out of
      let top = Math.max(ground(s.x, s.z), 0);
      for (let d = 80; d < f.speed * 2.6; d += 80) {
        const x = s.x + Math.sin(s.yaw) * d,
          z = s.z + Math.cos(s.yaw) * d;
        top = Math.max(top, ground(x, z), roof ? roof(x, z, 9) : 0);
      }
      aimPitch = Math.max(
        aimPitch,
        Math.min(1.1, Math.atan2(top + 90 - s.y, f.speed * 1.5)),
      );
    }
    if (th >= 0) {
      // pulls up by itself before the ground, unless the pilot is slowing down to land
      for (const t of [0.6, 1.3, 2.1]) {
        const d = f.speed * t,
          x = s.x + (s.vx / f.speed || 0) * d,
          z = s.z + (s.vz / f.speed || 0) * d,
          need = Math.atan2(Math.max(ground(x, z), 0) + 26 - s.y, d);
        if (climb < need)
          aimPitch = Math.max(aimPitch, Math.min(need + 0.12, 1.1));
      }
    }
    if (roof)
      for (const t of [0.4, 0.8, 1.3, 2.1, 3]) {
        // and over the roofs, even when it is slowing down
        const d = f.speed * t,
          top =
            roof(
              s.x + (s.vx / f.speed || 0) * d,
              s.z + (s.vz / f.speed || 0) * d,
              th >= 0 ? 9 : 3,
            ) + 14;
        const need = Math.atan2(top - s.y, d);
        if (climb < need)
          aimPitch = Math.max(aimPitch, Math.min(need + 0.12, 1.1));
      }
    const want = hyper
      ? FLIGHT.hyper
      : boost
        ? FLIGHT.boost
        : th > 0
          ? FLIGHT.cruise + (FLIGHT.fast - FLIGHT.cruise) * th
          : th < 0
            ? FLIGHT.cruise + (FLIGHT.idle - FLIGHT.cruise) * -th
            : FLIGHT.cruise;
    f.speed = damp(
      f.speed,
      want - Math.sin(climb) * 35,
      hyper ? 0.55 : boost ? 0.9 : fast ? 1.3 : 0.6,
      dt,
    );
    f.turn = damp(
      f.turn,
      clamp(wrapAngle(aimYaw - s.yaw) * 2.4, -1.15, 1.15) * speedK,
      5,
      dt,
    );
    f.lift = damp(
      f.lift,
      clamp((aimPitch - climb) * 2.6, -1, 1.1) * speedK,
      5.5,
      dt,
    );
    s.pitch = clamp(s.pitch - f.lift * dt, -1.3, 1.3);
    s.yaw = wrapAngle(s.yaw + f.turn * dt);
    s.roll = damp(s.roll, clamp(-f.turn * 1.35, -1.35, 1.35), 5, dt);
  } else {
    f.speed = damp(f.speed, 130, 0.3, dt);
    s.pitch = Math.min(1.2, s.pitch + 0.45 * dt);
    s.roll += 1.6 * dt;
  }
  const c = Math.cos(s.pitch);
  s.vx = Math.sin(s.yaw) * c * f.speed;
  s.vz = Math.cos(s.yaw) * c * f.speed;
  s.vy = -Math.sin(s.pitch) * f.speed;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.z += s.vz * dt;
  s.y = Math.min(s.y, TOP);
  const floor = Math.max(ground(s.x, s.z), 0),
    sea = ground(s.x, s.z) < 0;
  if (s.y > floor) return out;
  const into = (floor - here) / Math.max(dt, 1e-4) - s.vy;
  s.y = floor;
  s.air = 0; // how fast the ground and the jet came together
  if (input && !sea && into < 16 && f.speed < 150) {
    s.grounded = true;
    f.lift = 0;
    s.roll = 0;
    out.landed = true;
    return out;
  }
  out.crash = into + (sea ? 25 : 0);
  s.pitch = -0.2;
  s.y = floor + 2;
  f.lift = 0.6;
  return out;
}
