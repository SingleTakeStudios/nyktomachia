import {clamp, damp, wrapAngle} from '../core/math.ts';
import {STRIP, type Strip} from '../world/strip.ts';
import {FLIGHT, type FlightState} from './flight.ts';
import type {VehicleState} from './vehiclePhysics.ts';

/** The jet on its own: `home` to the start of the approach, down the `final`, `roll` along the runway, `turn` round at the end, and wait. */
export interface Homing {
  leg: 'home' | 'final' | 'roll' | 'turn' | 'parked';
  /** Slope of the approach, steep enough to clear the roofs in front of the runway. Measured once. */ slope: number;
  turned: number;
  tries: number;
}
export const newHoming = (): Homing => ({
  leg: 'home',
  slope: 0,
  turned: 0,
  tries: 0,
});
/** A mothership in the way: nobody descends through its hull. */
export interface Roofed {
  x: number;
  z: number;
  r: number;
  /** Height of its underside. */ under: number;
}
type Height = (x: number, z: number) => number;

/** How far out the approach begins, and how gently it is flown. */
const OUT = FLIGHT.idle > 60 ? 2600 : 1050,
  FLARE = 90;
/** Height above the runway, `d` metres before the wheels touch: a straight slope that flattens out at the end. */
const glide = (d: number, slope: number) =>
  slope * (Math.hypot(Math.max(d, 0), FLARE) - FLARE);

/** Flies the empty jet back to the airfield and lands it. It comes in over the far end of the runway and stops where it takes off from. Pure, like `stepFlight`. */
export function stepHoming(
  s: VehicleState,
  f: FlightState,
  h: Homing,
  dt: number,
  ground: Height,
  roof?: (x: number, z: number, pad: number) => number,
  hull?: Roofed | null,
  strip: Strip = STRIP,
): {landed: boolean} {
  const S = Math.sin(strip.yaw),
    C = Math.cos(strip.yaw),
    touch = strip.half * 0.6,
    to = strip.yaw + Math.PI,
    out = {landed: false};
  const at = (a: number): [number, number] => [
      strip.x + S * a,
      strip.z + C * a,
    ],
    dx = s.x - strip.x,
    dz = s.z - strip.z,
    a = dx * S + dz * C,
    b = dx * C - dz * S,
    base = ground(...at(touch));
  const top = (x: number, z: number, pad: number) =>
    Math.max(ground(x, z), 0, roof ? roof(x, z, pad) : 0);
  if (h.leg === 'parked') {
    f.speed = f.thrust = 0;
    s.vx = s.vy = s.vz = 0;
    return out;
  }
  if (h.leg === 'roll' || h.leg === 'turn') {
    f.thrust = damp(f.thrust, 0.12, 2, dt);
    f.lift = 0;
    s.grounded = true;
    if (h.leg === 'roll') {
      const left = a - strip.jet,
        k = FLIGHT.idle ** 2 / (touch - strip.jet);
      f.speed = Math.min(
        f.speed,
        Math.max(3, Math.sqrt(Math.max(0, left) * k)),
      );
      f.turn = 0;
      s.yaw = wrapAngle(
        s.yaw +
          wrapAngle(to + clamp(b / 60, -0.12, 0.12) - s.yaw) *
            Math.min(1, 2 * dt),
      );
      if (left <= 0.5) h.leg = 'turn';
    } else {
      f.speed = damp(f.speed, 1.6, 3, dt);
      f.turn = Math.min(0.5, (Math.PI - h.turned) * 1.5 + 0.03);
      h.turned += f.turn * dt;
      s.yaw = wrapAngle(s.yaw + f.turn * dt);
      if (h.turned >= Math.PI - 0.01) {
        h.leg = 'parked';
        s.yaw = wrapAngle(strip.yaw);
      }
    }
    s.vx = Math.sin(s.yaw) * f.speed;
    s.vz = Math.cos(s.yaw) * f.speed;
    s.vy = 0;
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    s.y = ground(s.x, s.z);
    s.spin += (f.speed / 0.33) * dt;
    s.air = 0;
    const slope = Math.atan2(
      ground(s.x + Math.sin(s.yaw) * 3, s.z + Math.cos(s.yaw) * 3) -
        ground(s.x - Math.sin(s.yaw) * 3, s.z - Math.cos(s.yaw) * 3),
      6,
    );
    s.pitch = damp(s.pitch, -slope, 3, dt);
    s.roll = damp(s.roll, 0, 6, dt);
    return out;
  }
  s.grounded = false;
  s.air += dt;
  if (!h.slope) {
    h.slope = 0.07;
    for (let d = 40; d < OUT + 200; d += 20)
      h.slope = Math.max(
        h.slope,
        (top(...at(touch + d), 7) + 7 - base) / (Math.hypot(d, FLARE) - FLARE),
      );
    h.slope = Math.min(h.slope, 0.32);
  }
  const d = a - touch,
    gate = Math.max(glide(OUT, h.slope), 130),
    [fx, fz] = at(touch + OUT),
    far = Math.hypot(fx - s.x, fz - s.z);
  let aim: number,
    want: number,
    y: number,
    steep = 0.4;
  if (h.leg === 'home') {
    aim = Math.atan2(fx - s.x, fz - s.z);
    want =
      far > 2600
        ? FLIGHT.fast
        : far > 700
          ? FLIGHT.cruise
          : (FLIGHT.cruise + FLIGHT.idle) / 2;
    y = base + gate;
    if (s.y - y > 500) steep = s.y - y > 2500 ? 1.15 : 0.8;
    const under = hull ? Math.hypot(s.x - hull.x, s.z - hull.z) : 0,
      above = hull && s.y > hull.under - 40 && under < hull.r + 350; // out from over the mothership first, and down beside it
    if (above) {
      aim = Math.atan2(s.x - hull.x, s.z - hull.z);
      if (under < hull.r + 60)
        y = Math.max(s.y, hull.under + 50); /* never sinks into its rim */
    } else if (far < (OUT > 2000 ? 450 : 260) && s.y < base + gate + 90)
      h.leg = 'final';
    else if (far < 900 && s.y > base + gate + 90)
      aim += clamp((s.y - base - gate) / 400, 0, 1.45); // too high: circles until it is low enough
  } else {
    want = FLIGHT.idle;
    aim = to + clamp(Math.atan(b / (OUT * 0.09)), -0.95, 0.95);
    y = base + glide(d, h.slope);
    steep = 0.5;
    if (d < OUT * 0.32) {
      const k = 1 - Math.exp(-1.6 * dt);
      if (Math.abs(b) < 45 || h.tries > 3) {
        s.x -= C * b * k;
        s.z += S * b * k;
      }
    }
    if (
      d > 0 &&
      d < OUT * 0.3 &&
      h.tries < 4 &&
      (Math.abs(b) > 45 || s.y > y + 45)
    ) {
      h.leg = 'home';
      h.tries++;
    } // not lined up: round again
  }
  f.speed = damp(f.speed, want, f.speed > want * 2 ? 1.6 : 0.8, dt);
  f.thrust = damp(
    f.thrust,
    want > FLIGHT.cruise ? 0.8 : h.leg === 'final' ? 0.3 : 0.5,
    2,
    dt,
  );
  const agile = h.leg === 'final' ? 0.75 : clamp(70 / f.speed, 0.3, 0.7);
  f.turn = damp(
    f.turn,
    clamp(wrapAngle(aim - s.yaw) * 1.8, -agile, agile),
    3.5,
    dt,
  );
  const X = Math.sin(s.yaw),
    Z = Math.cos(s.yaw);
  const astray = h.leg === 'final' && Math.abs(b) > 10;
  if (h.leg === 'home' || d > OUT * 0.6 || astray)
    for (const t of [0, 0.7, 1.5, 2.5, 4])
      y = Math.max(
        y,
        top(s.x + X * f.speed * t, s.z + Z * f.speed * t, 9) +
          (astray ? 14 : 45),
      );
  const climb =
      h.leg === 'final' && d < OUT * 0.6 && !astray
        ? Math.atan2(
            (base + glide(d - f.speed * 0.5, h.slope) - s.y) / 0.5,
            f.speed,
          )
        : Math.atan2(y - s.y, f.speed * 2.2),
    now = damp(
      -s.pitch,
      clamp(climb, -steep, 0.75),
      h.leg === 'final' ? 6 : 2.2,
      dt,
    );
  s.pitch = -now;
  s.yaw = wrapAngle(s.yaw + f.turn * dt);
  s.roll = damp(s.roll, clamp(-f.turn * 1.5, -1.1, 1.1), 3, dt);
  f.lift = 0;
  const c = Math.cos(s.pitch);
  s.vx = Math.sin(s.yaw) * c * f.speed;
  s.vz = Math.cos(s.yaw) * c * f.speed;
  s.vy = Math.sin(now) * f.speed;
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  s.y += s.vy * dt;
  const floor = ground(s.x, s.z);
  if (h.leg === 'home' || a > strip.half + 10)
    s.y = Math.max(s.y, top(s.x, s.z, 6) + (h.leg === 'home' ? 9 : 5));
  if (
    h.leg === 'final' &&
    d < f.speed * dt + 25 &&
    (s.y <= floor + 0.15 || d < -20)
  ) {
    s.y = floor;
    s.grounded = true;
    s.roll = 0;
    f.turn = 0;
    h.leg = 'roll';
    out.landed = true;
  } else if (s.y < floor + 0.1) s.y = floor + 0.1;
  return out;
}
