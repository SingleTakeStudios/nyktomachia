import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
Object.assign(globalThis, {name: 'serres'}); // the region is chosen when config.ts loads, so everything is imported after this
const {openCityMap} = await import('../../src/world/realcity/map.ts'),
  raw = gunzipSync(
    readFileSync(new URL('../../public/maps/serres.map', import.meta.url)),
  ),
  map = openCityMap(
    raw.buffer.slice(
      raw.byteOffset,
      raw.byteOffset + raw.byteLength,
    ) as ArrayBuffer,
  );
const {SERRES} = await import('../../src/config.ts'),
  {RoadNetwork} = await import('../../src/world/roads.ts'),
  {CollisionWorld} = await import('../../src/world/collision.ts'),
  {TOWNS, SITES} = await import('../../src/world/layout.ts'),
  {LAP, SERRES_LAYOUT} = await import('../../src/world/serres/layout.ts'),
  {MISSIONS} = await import('../../src/story/missions.ts'),
  {measured} = await import('../../src/world/realcity/ground.ts'),
  {FLEET, HERE, EDGE} = await import('../../src/world/links.ts'),
  {SHIP} = await import('../../src/world/mothership.ts');
const roads = new RoadNetwork(),
  walls = new CollisionWorld(() => 0),
  places = JSON.parse(
    readFileSync(
      new URL('../../src/world/serres/places.json', import.meta.url),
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

test('Serres: the streets form one network, and it has no sea', () => {
  assert.ok(SERRES && !map.shore && map.rim?.length === 1440);
  assert.ok(
    TOWNS.length >= 10 &&
      SERRES_LAYOUT.towns === TOWNS &&
      SERRES_LAYOUT.boxes.length > 5,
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
test('Serres: cars fit through the streets, and nothing grows in them', () => {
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
test('Serres: customers, sites and mission places are outdoors', () => {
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
test('Serres: the race track is one level loop of road without a wall in the way', () => {
  let len = 0;
  for (let i = 0; i < LAP.length; i++) {
    const a = LAP[i]!,
      b = LAP[(i + 1) % LAP.length]!,
      d = Math.hypot(b[0] - a[0], b[1] - a[1]),
      q = roads.nearestPoint(a[0], a[1]);
    len += d;
    assert.ok(d < 45, `gap of ${d.toFixed(0)} m at ${a}`);
    assert.ok(
      q.dist < 2.5 && !q.edge.walk,
      `${a} is ${q.dist.toFixed(1)} m off the road`,
    );
    assert.ok(
      !walls.resolve({x: a[0], y: 0.5, z: a[1]}, 4, 1),
      `a wall at ${a}`,
    );
    assert.ok(
      Math.abs(measured(...a) - measured(...b)) < d * 0.12,
      `steep at ${a}`,
    );
  }
  assert.ok(len > 2900 && len < 3400, `${len.toFixed(0)} m`);
});
test('Serres: the ships keep clear of each other and of the wall', () => {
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
    ['thessaloniki', 'xanthi'],
  );
});
