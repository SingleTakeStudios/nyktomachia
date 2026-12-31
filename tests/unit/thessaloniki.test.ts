import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
Object.assign(globalThis, {name: 'thessaloniki'}); // the region is chosen when config.ts loads, so everything is imported after this
const {openCityMap} = await import('../../src/world/realcity/map.ts'),
  raw = gunzipSync(
    readFileSync(
      new URL('../../public/maps/thessaloniki.map', import.meta.url),
    ),
  ),
  map = openCityMap(
    raw.buffer.slice(
      raw.byteOffset,
      raw.byteOffset + raw.byteLength,
    ) as ArrayBuffer,
  );
const {THESSALONIKI} = await import('../../src/config.ts'),
  {RoadNetwork} = await import('../../src/world/roads.ts'),
  {CollisionWorld} = await import('../../src/world/collision.ts'),
  {TOWNS, SITES} = await import('../../src/world/layout.ts'),
  {THESSALONIKI_LAYOUT} =
    await import('../../src/world/thessaloniki/layout.ts'),
  places = JSON.parse(
    readFileSync(
      new URL('../../src/world/thessaloniki/places.json', import.meta.url),
      'utf8',
    ),
  ) as {towns: {id: string; doors: [number, number][]}[]};
const roads = new RoadNetwork(),
  walls = new CollisionWorld(() => 0);
for (let i = 0, at = 0; i < map.bld.length / 3; i++) {
  const n = map.bld[i * 3]!,
    p = new Float32Array(n * 2);
  for (let k = 0; k < n * 2; k++) p[k] = map.corner[at * 2 + k]! / 10;
  walls.addPrism(p, -5, 20);
  at += n;
}

test('Thessaloniki: the streets form one network', () => {
  assert.ok(THESSALONIKI);
  assert.ok(
    TOWNS.length >= 10 &&
      THESSALONIKI_LAYOUT.towns === TOWNS &&
      THESSALONIKI_LAYOUT.boxes.length > 5 &&
      Object.keys(SITES).length > 0,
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
test('Thessaloniki: cars fit through the streets, and nothing grows in them', () => {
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
test('Thessaloniki: customers wait in the street, not inside a house', () => {
  for (const t of places.towns) {
    assert.ok(t.doors.length >= 5, t.id);
    for (const [x, z] of t.doors)
      assert.ok(!walls.indoors(x, z), `${t.id} ${x}, ${z}`);
  }
});
test('Thessaloniki: the route prefers real streets to footpaths', () => {
  for (const [a, b] of [
    [
      [93, 748],
      [-1100, -833],
    ],
    [
      [93, 748],
      [400, -855],
    ],
    [
      [-575, 56],
      [2157, 1888],
    ],
  ] as const) {
    const r = roads.route(a[0], a[1], b[0], b[1]);
    let walk = 0;
    assert.ok(r.length > 20);
    for (let i = 2; i < r.length - 1; i++) {
      const q = roads.nearestPoint(
        (r[i]![0] + r[i - 1]![0]) / 2,
        (r[i]![1] + r[i - 1]![1]) / 2,
      );
      if (
        q.edge.walk &&
        [a, b].every(o => Math.hypot(q.x - o[0], q.z - o[1]) > 90)
      )
        walk++;
    }
    assert.ok(walk < 3, `${walk} stretches on foot`);
  }
});
test('Thessaloniki: the streets, doors and drop boxes stand on dry land, and the gulf is deep enough', async () => {
  const {shore} = await import('../../src/world/realcity/ground.ts'),
    {measured} = await import('../../src/world/realcity/ground.ts'),
    N = 2049,
    at = (x: number, z: number) => {
      const i = Math.round((x + 2560) / 2.5),
        j = Math.round((z + 2560) / 2.5);
      return shore(measured(x, z), i, j, N);
    };
  let wet = 0,
    n = 0;
  for (const e of roads.edges)
    for (let i = 0; i < e.pts.length; i += 2) {
      n++;
      if (at(e.pts[i]!, e.pts[i + 1]!) < 2) wet++;
    }
  assert.equal(wet, 0, `${wet} of ${n} points of the streets are in the sea`);
  for (const [x, z] of [
    ...places.towns.flatMap(t => t.doors),
    ...THESSALONIKI_LAYOUT.boxes.map(b => [b.x, b.z] as const),
    ...Object.values(SITES)
      .filter(s => s.id !== 'landing' /* the ship hangs over the gulf */)
      .map(s => [s.x, s.z] as const),
  ])
    assert.ok(at(x, z) >= 2, `${x}, ${z} is in the sea`);
  assert.ok(at(-1000, 1200) < -20);
  assert.ok(map.rim && map.rim.length === 1440);
});
