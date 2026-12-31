import {clamp, lerp, noise2, smoothstep} from '../../core/math.ts';
import {frame, measured, outline} from '../realcity/ground.ts';
import places from './places.json' with {type: 'json'};

/** The top of the Acropolis, the way up to it, and the floor of the marble stadium, in metres above the sea. */
export const ROCK = {
  top: 152,
  gate: [-716, 474] as const,
  foot: [-850, 484] as const,
};
const track = frame(places.stadium);
let floor = 0;
/** Ground before the streets are cut in. Satellites cannot see a cliff, so the sides of the Acropolis and the bowl of the stadium are drawn from their outlines. */
export function relief(x: number, z: number): number {
  let h = measured(x, z);
  if (Math.abs(x + 600) < 330 && Math.abs(z - 480) < 220) {
    const d = outline(places.rock, x, z),
      top = ROCK.top + noise2(x / 17, z / 17, 4) * 0.7;
    if (d < 34) {
      const low = Math.min(h, 141) - 5 * smoothstep(34, 9, Math.max(d, 0));
      h = lerp(
        top,
        low,
        smoothstep(-1.5, 6.5, d + noise2(x / 6, z / 6, 9) * 2.4),
      );
    }
    const [gx, gz] = ROCK.gate,
      [fx, fz] = ROCK.foot,
      dx = fx - gx,
      dz = fz - gz,
      t = clamp(((x - gx) * dx + (z - gz) * dz) / (dx * dx + dz * dz), 0, 1),
      off = Math.hypot(gx + dx * t - x, gz + dz * t - z);
    if (off < 15)
      h = lerp(
        lerp(ROCK.top, measured(fx, fz), t),
        h,
        smoothstep(6.5, 15, off),
      );
  }
  const s = outlineNear(x, z);
  if (s < 20) {
    floor ||= measured(track.x, track.z) - 5;
    const ex = x - track.x,
      ez = z - track.z,
      along = ex * track.ux + ez * track.uz,
      r = Math.hypot(Math.max(0, along - 78), -ex * track.uz + ez * track.ux),
      bowl = floor + clamp((r - 18) / 30, 0, 1) * 13;
    h = lerp(bowl, h, smoothstep(0, 20, s));
  }
  return h;
}
const outlineNear = (x: number, z: number) =>
  Math.abs(x - track.x) < 180 && Math.abs(z - track.z) < 180
    ? outline(places.stadium, x, z)
    : Infinity;
export const TRACK = track;
