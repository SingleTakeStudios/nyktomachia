import {buildPath} from '../../src/entities/autoDriver.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RoadNetwork} from '../../src/world/roads.ts';
import {generateWorld, sampleHeight} from '../../src/world/worldgen.ts';
import {RUNWAY, CHAPELS, MILLS, SITES, TOWNS} from '../../src/world/layout.ts';

const net = new RoadNetwork();
const world = generateWorld(net);
const h = (x: number, z: number) => sampleHeight(world.height, x, z);

test('road graph is fully connected', () => {
  const seen = new Set([0]),
    stack = [0];
  while (stack.length)
    for (const e of net.nodes[stack.pop()!]!.edges)
      for (const n of [net.edges[e]!.a, net.edges[e]!.b])
        if (!seen.has(n)) {
          seen.add(n);
          stack.push(n);
        }
  assert.equal(seen.size, net.nodes.length);
});
test('every road is above sea level and drivable', () => {
  let worst = 0,
    at = '';
  for (const e of net.edges)
    for (let i = 0; i < e.pts.length - 2; i += 2) {
      const [ax, az, bx, bz] = [
        e.pts[i]!,
        e.pts[i + 1]!,
        e.pts[i + 2]!,
        e.pts[i + 3]!,
      ];
      assert.ok(
        h(ax, az) > 1.5,
        `road under water at ${ax | 0},${az | 0}: ${h(ax, az)}`,
      );
      const grade =
        Math.abs(h(bx, bz) - h(ax, az)) / Math.hypot(bx - ax, bz - az);
      if (grade > worst) {
        worst = grade;
        at = `${ax | 0},${az | 0}`;
      }
    }
  assert.ok(worst < 0.42, `steepest road grade ${worst.toFixed(2)} at ${at}`);
});
test('towns and sites are on dry, level ground', () => {
  for (const t of TOWNS)
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
      [0, 0],
    ] as const)
      assert.ok(
        h(
          t.x + (sx * t.cols * t.block) / 2,
          t.z + (sz * t.rows * t.block) / 2,
        ) > 2,
        `${t.name} corner is flooded`,
      );
  for (const s of SITES)
    assert.ok(
      h(s.x, s.z) > 2 && Math.abs(h(s.x + 15, s.z) - h(s.x, s.z)) < 4,
      `${s.name}: ${h(s.x, s.z)}`,
    );
});
test('the runway is dead level and clear of roads', () => {
  const y = h(RUNWAY.x, RUNWAY.z);
  assert.ok(y > 5);
  for (let a = -RUNWAY.half; a <= RUNWAY.half; a += 15)
    for (const b of [-RUNWAY.width, 0, RUNWAY.width]) {
      assert.ok(
        Math.abs(h(RUNWAY.x + a, RUNWAY.z + b) - y) < 0.05,
        `bump at ${a},${b}`,
      );
      const n = net.nearestPoint(RUNWAY.x + a, RUNWAY.z + b);
      assert.ok(n.dist > n.edge.half, `road on the runway at ${a}`);
    }
});
test('no town overlaps another town or a site', () => {
  const box = (t: (typeof TOWNS)[number]) =>
    [t.x, t.z, (t.cols * t.block) / 2, (t.rows * t.block) / 2] as const;
  for (const a of TOWNS) {
    const [x, z, w, d] = box(a);
    for (const b of TOWNS)
      if (a !== b) {
        const [X, Z, W, D] = box(b);
        assert.ok(
          Math.abs(x - X) > w + W + 40 || Math.abs(z - Z) > d + D + 40,
          `${a.name} and ${b.name}`,
        );
      }
    for (const s of SITES)
      if (s.id !== 'depot')
        assert.ok(
          Math.abs(s.x - x) > w + 20 || Math.abs(s.z - z) > d + 20,
          `${s.name} in ${a.name}`,
        );
  }
});
test('map edges are open sea', () => {
  for (const v of [-5000, 0, 5000]) {
    assert.ok(h(v, -5100) < -5);
    assert.ok(h(v, 5100) < -5);
    assert.ok(h(-5100, v) < -5);
    assert.ok(h(5100, v) < -5);
  }
});
test('GPS routes between every pair of sites', () => {
  for (const a of SITES)
    for (const b of SITES)
      if (a !== b) {
        const r = net.route(a.x, a.z, b.x, b.z);
        assert.deepEqual(
          [r[0]!.slice(0, 2), r.at(-1)!.slice(0, 2)],
          [
            [a.x, a.z],
            [b.x, b.z],
          ],
        );
        for (let i = 2; i < r.length - 1; i++)
          assert.ok(
            Math.hypot(r[i]![0] - r[i - 1]![0], r[i]![1] - r[i - 1]![1]) < 130,
            'route has a gap',
          );
        for (let i = 2; i < r.length - 1; i += 5)
          assert.ok(
            net.nearestPoint(
              (r[i]![0] + r[i - 1]![0]) / 2,
              (r[i]![1] + r[i - 1]![1]) / 2,
            ).dist < 1,
            'route leaves the road',
          );
      }
});

test("the partner's driving line keeps right, bends smoothly and stops at the end", () => {
  const p = buildPath(net.route(-250, 2450, 2650, 350).slice(1, -1));
  for (let i = 6; i < p.x.length - 6; i++) {
    const n = net.nearestPoint(p.x[i]!, p.z[i]!),
      turn = Math.abs(
        Math.atan2(
          p.dx[i]! * p.dz[i - 1]! - p.dz[i]! * p.dx[i - 1]!,
          p.dx[i]! * p.dx[i - 1]! + p.dz[i]! * p.dz[i - 1]!,
        ),
      );
    assert.ok(n.dist < n.edge.half, 'line leaves the road');
    assert.ok(turn < 0.35, 'line has a kink');
    const junction = net.nodes.some(
      q => q.edges.length > 2 && Math.hypot(q.x - p.x[i]!, q.z - p.z[i]!) < 6,
    ); // there the nearest road may be the one being crossed
    if (!junction && turn < 0.01 && Math.abs(p.v[i]!) > 16)
      assert.ok(
        (p.x[i]! - n.x) * p.dz[i]! - (p.z[i]! - n.z) * p.dx[i]! < 0.5,
        'line is in the oncoming lane',
      );
    assert.ok(p.v[i]! ** 2 - p.v[i + 1]! ** 2 < 21, 'cannot brake that fast');
  }
  assert.equal(p.v.at(-1), 0);
});
test('chapels and windmills stand on dry, fairly level ground, clear of every road', () => {
  for (const [x, z] of [...CHAPELS, ...MILLS]) {
    const n = net.nearestPoint(x, z),
      hs = [
        [0, 0],
        [6, 6],
        [-6, 6],
        [6, -6],
        [-6, -6],
      ].map(([a, b]) => h(x + a!, z + b!));
    assert.ok(
      n.dist > n.edge.half + 11,
      `${x},${z} is ${n.dist.toFixed(0)} m from a road`,
    );
    assert.ok(
      Math.min(...hs) > 2 && Math.max(...hs) - Math.min(...hs) < 5,
      `${x},${z} slopes ${hs.map(v => v.toFixed(0))}`,
    );
  }
});
