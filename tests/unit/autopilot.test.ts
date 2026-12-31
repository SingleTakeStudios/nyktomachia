import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
/** Needs a city of its own: how fast the jet flies depends on the region. */
Object.assign(globalThis, {name: 'athens'});
const {STRIPS} = await import('../../src/world/strip.ts'),
  {openCityMap} = await import('../../src/world/realcity/map.ts'),
  {newHoming, stepHoming} = await import('../../src/entities/autopilot.ts'),
  {newFlight} = await import('../../src/entities/flight.ts'),
  {newVehicleState} = await import('../../src/entities/vehiclePhysics.ts');

test('the empty jet finds its way back to every airfield and lands on it, from anywhere', () => {
  for (const id of [
    'athens',
    'thessaloniki',
    'serres',
    'xanthi',
    'istanbul',
    'moscow',
    'tbilisi',
    'dubai',
    'mumbai',
    'shanghai',
    'tokyo',
    'sydney',
    'antarctica',
    'rio',
    'sanfrancisco',
    'newyork',
    'london',
    'paris',
    'capetown',
    'nairobi',
    'cairo',
    'harbour',
    'factory',
    'capital',
  ] as const) {
    const s = STRIPS[id],
      raw = gunzipSync(readFileSync(`public/maps/${id}.map`)),
      m = openCityMap(
        raw.buffer.slice(
          raw.byteOffset,
          raw.byteOffset + raw.byteLength,
        ) as ArrayBuffer,
      ),
      S = Math.sin(s.yaw),
      C = Math.cos(s.yaw),
      k = (m.heights - 1) / m.size;
    const height = (x: number, z: number) => {
      const c = (v: number) =>
          Math.min(m.heights - 1.001, Math.max(0, (v + m.size / 2) * k)),
        u = c(x),
        v = c(z),
        i = Math.floor(u),
        j = Math.floor(v),
        g = (a: number, b: number) => m.height[b * m.heights + a]!,
        p = u - i,
        q = v - j;
      return (
        (g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) +
        (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q
      );
    };
    for (const hull of [null, {x: 0, z: 0, r: 1500, under: 560}])
      for (let n = 0; n < 60; n++) {
        const a = n * 2.4,
          r = 2300 * Math.sqrt((n + 0.5) / 60),
          st = newVehicleState(Math.sin(a) * r, 0, Math.cos(a) * r, n * 1.7),
          f = newFlight([60, 150, 300, 850][n % 4]!),
          h = newHoming(),
          dt = 1 / 30;
        st.y =
          Math.max(height(st.x, st.z), 0) + [40, 260, 900, 4500][(n >> 2) % 4]!;
        st.grounded = false;
        let t = 0,
          touched = false,
          hard = 0;
        const who = `${id} ${n} ${hull ? 'under a ship' : ''}`;
        for (; t < 240 && h.leg !== 'parked'; t += dt) {
          const was = st.y,
            over =
              hull &&
              Math.hypot(st.x - hull.x, st.z - hull.z) < hull.r &&
              was > hull.under;
          if (stepHoming(st, f, h, dt, height, undefined, hull, s).landed) {
            touched = true;
            hard = (was - st.y) / dt;
          }
          assert.ok(Number.isFinite(st.x + st.y + st.z + st.yaw), who);
          if (h.leg === 'home' || h.leg === 'final')
            assert.ok(st.y >= height(st.x, st.z), `${who}: under the ground`);
          if (over && Math.hypot(st.x - hull.x, st.z - hull.z) < hull.r)
            assert.ok(st.y > hull.under, `${who}: through the hull`);
          if (h.leg === 'roll' || h.leg === 'turn') {
            const x = st.x - s.x,
              z = st.z - s.z,
              u = x * S + z * C,
              v = x * C - z * S;
            assert.ok(
              Math.abs(u) < s.half && Math.abs(v) < s.width,
              `${who}: off the runway at ${u.toFixed(0)}, ${v.toFixed(1)}`,
            );
          }
        }
        assert.ok(
          touched && h.leg === 'parked',
          `${who}: still ${h.leg} after ${t.toFixed(0)} s, ${st.x.toFixed(0)} ${st.y.toFixed(0)} ${st.z.toFixed(0)}`,
        );
        assert.ok(hard < 9, `${who}: hit the ground at ${hard.toFixed(1)} m/s`);
        if (process.env.SHOW)
          console.log(
            who,
            t.toFixed(0),
            h.tries,
            hard.toFixed(1),
            h.slope.toFixed(2),
          );
      }
  }
});
