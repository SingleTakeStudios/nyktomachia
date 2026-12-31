Object.assign(globalThis, {name: 'xanthi'});
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import type {Strip} from '../../src/world/strip.ts';
const {BRANDS} = await import('../../src/config.ts'),
  {STRIPS, onStrip} = await import('../../src/world/strip.ts'),
  {openCityMap} = await import('../../src/world/realcity/map.ts');

test('every city has a level airfield, clear of houses, trees and streets', () => {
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
    const s: Strip = STRIPS[id],
      raw = gunzipSync(readFileSync(`public/maps/${id}.map`)),
      m = openCityMap(
        raw.buffer.slice(
          raw.byteOffset,
          raw.byteOffset + raw.byteLength,
        ) as ArrayBuffer,
      ),
      S = Math.sin(s.yaw),
      C = Math.cos(s.yaw);
    const height = (x: number, z: number) => {
      const k = (m.heights - 1) / m.size;
      return m.height[
        Math.round((z + m.size / 2) * k) * m.heights +
          Math.round((x + m.size / 2) * k)
      ]!;
    };
    // where the scene happens: the runway, and the apron with the hangar
    const on = (x: number, z: number, slack = 0) => {
      const a = (x - s.x) * S + (z - s.z) * C,
        b = (x - s.x) * C - (z - s.z) * S;
      return (
        (Math.abs(a) < s.half + slack && Math.abs(b) < s.width + slack) ||
        (b > -57 - slack &&
          b < 0 &&
          a > s.jet - 12 - slack &&
          a < s.jet + 132 + slack)
      );
    };
    for (let i = 0; i < m.corner.length; i += 2)
      assert.ok(
        !on(m.corner[i]! / 10, m.corner[i + 1]! / 10, 1),
        `${id}: a house at ${m.corner[i]! / 10}, ${m.corner[i + 1]! / 10}`,
      );
    for (let i = 0; i < m.tree.length; i += 2)
      assert.ok(
        !on(m.tree[i]! / 10, m.tree[i + 1]! / 10, 0.5),
        `${id}: a tree at ${m.tree[i]! / 10}, ${m.tree[i + 1]! / 10}`,
      );
    for (let i = 0; i < m.line.length; i += 2)
      assert.ok(
        !on(m.line[i]! / 10, m.line[i + 1]! / 10, 1),
        `${id}: a street at ${m.line[i]! / 10}, ${m.line[i + 1]! / 10}`,
      );
    let last = NaN;
    for (let a = -s.half; a <= s.half; a += 10) {
      const h = height(...onStrip(a, 0, s));
      assert.ok(h > 0.8 || id === 'antarctica', `${id}: under water`);
      if (a > -s.half)
        assert.ok(
          Math.abs(h - last) < 0.7,
          `${id}: a bump of ${(h - last).toFixed(2)} m at ${a}`,
        );
      last = h;
    }
  }
});
test('every city has a courier of its own', () => {
  const b = Object.values(BRANDS);
  for (const k of ['name', 'sign', 'main', 'emblem'] as const)
    assert.equal(new Set(b.map(v => v[k])).size, b.length, k);
  assert.ok(b.every(v => !/pelek|πελεκ/i.test(v.name + v.sign)));
});
