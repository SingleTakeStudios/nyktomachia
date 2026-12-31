import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
Object.assign(globalThis, {name: 'xanthi'}); // the region is chosen when config.ts loads, so everything is imported after this
const {openCityMap} = await import('../../src/world/realcity/map.ts'),
  raw = gunzipSync(
    readFileSync(new URL('../../public/maps/xanthi.map', import.meta.url)),
  ),
  map = openCityMap(
    raw.buffer.slice(
      raw.byteOffset,
      raw.byteOffset + raw.byteLength,
    ) as ArrayBuffer,
  );
const {XANTHI} = await import('../../src/config.ts'),
  {RoadNetwork} = await import('../../src/world/roads.ts'),
  {CollisionWorld} = await import('../../src/world/collision.ts'),
  {TOWNS, SITES} = await import('../../src/world/layout.ts'),
  {BOULDERS, FLAGS, PYRE, XANTHI_LAYOUT} =
    await import('../../src/world/xanthi/layout.ts'),
  {MISSIONS} = await import('../../src/story/missions.ts'),
  {measured} = await import('../../src/world/realcity/ground.ts'),
  {FLEET, HERE, EDGE} = await import('../../src/world/links.ts'),
  {SHIP} = await import('../../src/world/mothership.ts');
const roads = new RoadNetwork(),
  walls = new CollisionWorld(() => 0),
  places = JSON.parse(
    readFileSync(
      new URL('../../src/world/xanthi/places.json', import.meta.url),
      'utf8',
    ),
  ) as {towns: {id: string; doors: [number, number][]}[]};
for (let i = 0, at = 0; i < map.bld.length / 3; i++) {
  const n = map.bld[i * 3]!,
    p = new Float32Array(n * 2);
  for (let k = 0; k < n * 2; k++) p[k] = map.corner[at * 2 + k]! / 10;
  walls.addPrism(p, -5, 20);
  at += n;
}

test('Xanthi: the streets form one network, and it has no sea', () => {
  assert.ok(XANTHI && !map.shore && map.rim?.length === 1440);
  assert.ok(
    TOWNS.length >= 10 &&
      XANTHI_LAYOUT.towns === TOWNS &&
      XANTHI_LAYOUT.boxes.length > 5,
  );
  const seen = new Set([0]),
    todo = [0];
  while (todo.length) {
    const n = todo.pop()!;
    for (const e of roads.nodes[n]!.edges) {
      const o = roads.other(roads.edges[e]!, n);
      if (!seen.has(o)) {
        seen.add(o);
        todo.push(o);
      }
    }
  }
  assert.equal(seen.size, roads.nodes.length);
});
test('Xanthi: cars fit through the streets, and nothing grows in them', () => {
  let tight = 0,
    cars = 0;
  const at = {x: 0, z: 0, dx: 0, dz: 0};
  for (const e of roads.edges) {
    if (e.walk) continue;
    cars++;
    for (let s = 0; s <= e.len; s += 3) {
      roads.sample(e, e.a, s, at);
      if (walls.resolve({x: at.x, y: 0.5, z: at.z}, 0.9, 1)) {
        tight++;
        break;
      }
    }
  }
  assert.ok(
    tight < cars * 0.002,
    `${tight} of ${cars} streets are blocked by a house`,
  );
  for (let i = 0; i < map.tree.length / 2; i += 7) {
    const x = map.tree[i * 2]! / 10,
      z = map.tree[i * 2 + 1]! / 10,
      q = roads.nearestPoint(x, z);
    assert.ok(
      q.dist > q.edge.half,
      `something stands in the road at ${x}, ${z}`,
    );
  }
});
test('Xanthi: customers, sites and mission places are outdoors', () => {
  for (const t of places.towns) {
    assert.ok(t.doors.length >= 5, t.id);
    for (const [x, z] of t.doors)
      assert.ok(!walls.indoors(x, z), `${t.id} ${x}, ${z}`);
  }
  const spots = [
    ...SITES.filter(s => /^(depot|landing|spire)/.test(s.id)).map(
      s => [s.x, s.z] as const,
    ),
    ...MISSIONS.flatMap(m => [
      ...(m.start ? [m.start.at] : []),
      ...m.steps.flatMap(s =>
        'at' in s && s.at && Math.abs(s.at[0]) < 2560
          ? [s.at]
          : s.do === 'escape'
            ? [s.from]
            : [],
      ),
    ]),
  ];
  assert.ok(spots.length > 30);
  for (const [x, z] of spots)
    assert.ok(!walls.indoors(x, z), `${x}, ${z} is inside a house`);
});
test('Xanthi: the ships keep clear of each other, of the wall and of the mountains', () => {
  for (const q of [SHIP, ...FLEET])
    for (let a = 0; a < 6.28; a += 0.2)
      for (let d = 0; d <= q.r; d += 50) {
        const x = q.x + Math.sin(a) * d,
          z = q.z + Math.cos(a) * d;
        assert.ok(
          measured(x, z) < q.y - q.r * 0.3 - 60,
          `a hill in the ship at ${x.toFixed()}, ${z.toFixed()}`,
        );
      }
  const all = [SHIP, ...FLEET];
  all.forEach((a, i) => {
    assert.ok(
      Math.max(Math.abs(a.x), Math.abs(a.z)) + a.r < EDGE || i > 0,
      'the mothership touches the wall',
    );
    for (const b of all.slice(i + 1))
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r + 100, `${i}`);
  });
  assert.deepEqual(
    HERE.map(g => g.to),
    ['serres', 'istanbul'],
  );
});
test('Xanthi: nobody has to fight or talk inside the straw king, and the listening stretches bring something', () => {
  for (const m of MISSIONS)
    for (const q of m.steps) {
      if ('at' in q && q.at)
        assert.ok(Math.hypot(q.at[0] - PYRE.x, q.at[1] - PYRE.z) > 6, m.id);
      if ('at' in q && q.at && !Array.isArray(q.at[0]))
        for (const [x, z, r] of BOULDERS)
          assert.ok(
            Math.hypot(q.at[0] - x, q.at[1] - z) > r + 1.5,
            `${m.id}: a boulder on ${q.at}`,
          );
      if (q.do === 'pickup')
        for (const [k, a, b] of q.items)
          for (const [x, z, r] of BOULDERS)
            assert.ok(
              Math.hypot(a - x, b - z) > r + 0.5,
              `${m.id}: ${k} in a boulder`,
            );
      if (q.do === 'goto' && q.hush)
        assert.ok(
          Object.values(q.hush).reduce((a, b) => a + b, 0) >= 3 && !q.din,
        );
    }
  assert.ok(
    MISSIONS.flatMap(m => m.steps).filter(q => q.do === 'goto' && q.hush)
      .length >= 4 &&
      MISSIONS.flatMap(m => m.steps).filter(q => q.do === 'goto' && q.din)
        .length === 3,
  );
});
test('Xanthi: no flagpole and no monument stands in a street or a house', () => {
  const at = {x: 0, z: 0, dx: 0, dz: 0},
    kerb = (x: number, z: number) => {
      let m = 1e9;
      for (const e of roads.edges) {
        if (e.walk) continue;
        for (let s = 0; s <= e.len; s += 1.5) {
          roads.sample(e, e.a, s, at);
          m = Math.min(m, Math.hypot(at.x - x, at.z - z) - e.half);
        }
      }
      return m;
    };
  for (const [ax, az, bx, bz] of FLAGS)
    for (const [x, z] of [
      [ax, az],
      [bx, bz],
    ] as const) {
      assert.ok(kerb(x, z) > 1.1, `a pole in the road at ${x}, ${z}`);
      assert.ok(
        !walls.resolve({x, y: 0.5, z}, 0.5, 1),
        `a pole in a wall at ${x}, ${z}`,
      );
    }
  const real = JSON.parse(
    readFileSync(
      new URL('../../src/world/xanthi/places.json', import.meta.url),
      'utf8',
    ),
  ) as Record<string, [number, number][]>;
  for (const k of [
    'clock',
    'prodromos',
    'mansion',
    'chinar',
    'achrian',
    'sofia',
  ])
    for (const [x, z] of real[k]!)
      assert.ok(kerb(x, z) > -0.5, `${k} stands in the road at ${x}, ${z}`);
});
