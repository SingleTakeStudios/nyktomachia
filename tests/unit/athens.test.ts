import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
Object.assign(globalThis, {name: 'athens'}); // the region is chosen when config.ts loads, so everything is imported after this
const {openCityMap} = await import('../../src/world/realcity/map.ts'),
  raw = gunzipSync(
    readFileSync(new URL('../../public/maps/athens.map', import.meta.url)),
  ),
  map = openCityMap(
    raw.buffer.slice(
      raw.byteOffset,
      raw.byteOffset + raw.byteLength,
    ) as ArrayBuffer,
  );
const {ATHENS} = await import('../../src/config.ts'),
  {RoadNetwork} = await import('../../src/world/roads.ts'),
  {CollisionWorld} = await import('../../src/world/collision.ts'),
  {TOWNS, SITES} = await import('../../src/world/layout.ts'),
  {ATHENS_LAYOUT} = await import('../../src/world/athens/layout.ts'),
  places = JSON.parse(
    readFileSync(
      new URL('../../src/world/athens/places.json', import.meta.url),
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

test('Athens: the streets form one network', () => {
  assert.ok(ATHENS);
  assert.ok(
    TOWNS.length >= 10 &&
      ATHENS_LAYOUT.towns === TOWNS &&
      ATHENS_LAYOUT.boxes.length > 5 &&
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
test('Athens: cars fit through the streets, and nothing grows in them', () => {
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
test('Athens: customers wait in the street, not inside a house', () => {
  for (const t of places.towns) {
    assert.ok(t.doors.length >= 5, t.id);
    for (const [x, z] of t.doors)
      assert.ok(!walls.indoors(x, z), `${t.id} ${x}, ${z}`);
  }
});
test('Athens: the route prefers real streets to footpaths', () => {
  for (const [a, b] of [
    [
      [143, 113],
      [200, -1200],
    ],
    [
      [-767, 1478],
      [123, 58],
    ],
    [
      [-450, -930],
      [1300, 900],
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
      if (q.edge.walk) walk++;
    }
    assert.ok(walk < 3, `${walk} stretches on foot`);
  }
});
test("Athens: Heleny's parcel can be fetched and delivered, and has a voice in both languages", async () => {
  const {ERRANDS} = await import('../../src/story/errands.ts'),
    lines = JSON.parse(
      readFileSync(
        new URL('../../src/story/lines.json', import.meta.url),
        'utf8',
      ),
    ) as Record<string, [string, string]>,
    e = ERRANDS.find(q => q.id === 'heleny')!;
  for (const [x, z] of [e.from, e.to]) {
    assert.ok(!walls.indoors(x, z));
    assert.ok(
      roads.nearestPoint(x, z).dist < 30,
      `${x}, ${z} is far from a street`,
    );
  }
  assert.ok(roads.route(...e.from, ...e.to).length > 5);
  for (const l of [
    e.call,
    ...e.start,
    e.ambush.line,
    e.who.hello!,
    e.who.line,
    ...e.end,
  ])
    assert.ok(lines[l], l);
  assert.equal(lines[e.who.line]![1], 'Now I can stream in 4K!');
});
