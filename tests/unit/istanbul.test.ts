import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
Object.assign(globalThis, {name: 'istanbul'}); // the region is chosen when config.ts loads, so everything is imported after this
const {openCityMap} = await import('../../src/world/realcity/map.ts'),
  raw = gunzipSync(
    readFileSync(new URL('../../public/maps/istanbul.map', import.meta.url)),
  ),
  map = openCityMap(
    raw.buffer.slice(
      raw.byteOffset,
      raw.byteOffset + raw.byteLength,
    ) as ArrayBuffer,
  );
const {ISTANBUL} = await import('../../src/config.ts'),
  {RoadNetwork} = await import('../../src/world/roads.ts'),
  {CollisionWorld} = await import('../../src/world/collision.ts'),
  {TOWNS, SITES} = await import('../../src/world/layout.ts'),
  {ISTANBUL_LAYOUT, LAMPS} = await import('../../src/world/istanbul/layout.ts'),
  {BRIDGES, bridgeHeight, deckAt} =
    await import('../../src/world/istanbul/bridges.ts'),
  {MISSIONS} = await import('../../src/story/missions.ts'),
  {measured} = await import('../../src/world/realcity/ground.ts'),
  {FLEET, HERE, EDGE} = await import('../../src/world/links.ts'),
  {SHIP} = await import('../../src/world/mothership.ts'),
  {generateWorld, sampleHeight} = await import('../../src/world/worldgen.ts'),
  {raiseIstanbul} = await import('../../src/world/istanbul/landmarks.ts'),
  {MeshBasicMaterial} = await import('three');
const roads = new RoadNetwork(),
  data = generateWorld(roads),
  land = (x: number, z: number) => sampleHeight(data.height, x, z),
  ground = (x: number, z: number) => Math.max(land(x, z), bridgeHeight(x, z)),
  walls = new CollisionWorld(ground, land),
  places = JSON.parse(
    readFileSync(
      new URL('../../src/world/istanbul/places.json', import.meta.url),
      'utf8',
    ),
  ) as {towns: {id: string; doors: [number, number][]}[]};
for (let i = 0, at = 0; i < map.bld.length / 3; i++) {
  const n = map.bld[i * 3]!,
    p = new Float32Array(n * 2);
  let y = 1e9;
  for (let k = 0; k < n * 2; k++) p[k] = map.corner[at * 2 + k]! / 10;
  for (let k = 0; k < n; k++) y = Math.min(y, land(p[k * 2]!, p[k * 2 + 1]!));
  walls.addPrism(p, y - 5, y + 20);
  at += n;
}
raiseIstanbul(walls, new MeshBasicMaterial(), []); // the monuments and bridges stand in the way too
const free = (x: number, z: number, r = 0.9) =>
  !walls.resolve({x, y: ground(x, z) + 0.5, z}, r, 1);

test('Istanbul: the streets form one network on both sides of the water', () => {
  assert.ok(ISTANBUL && map.shore && map.rim?.length === 1440);
  assert.ok(
    TOWNS.length >= 18 &&
      ISTANBUL_LAYOUT.towns === TOWNS &&
      ISTANBUL_LAYOUT.boxes.length > 10,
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
test('Istanbul: no street runs through the sea, and the bridges carry theirs without a step', () => {
  const at = {x: 0, z: 0, dx: 0, dz: 0};
  let wet = 0,
    on = 0;
  for (const e of roads.edges) {
    let last = NaN;
    for (let s = 0; s <= e.len; s += 2) {
      roads.sample(e, e.a, s, at);
      if (Math.max(Math.abs(at.x), Math.abs(at.z)) > EDGE - 20) {
        last = NaN;
        continue;
      }
      const h = ground(at.x, at.z);
      if (bridgeHeight(at.x, at.z) > 0) {
        on++;
        assert.ok(
          !(Math.abs(h - last) > 0.6),
          `a step of ${(h - last).toFixed(2)} m at ${at.x.toFixed()}, ${at.z.toFixed()}`,
        );
      }
      if (h < 1 && !e.walk) wet++;
      last = h;
    }
  }
  assert.equal(wet, 0);
  assert.ok(on > 700);
  for (const b of BRIDGES) {
    assert.ok(b.len > 400 && deckAt(b, b.len / 2) > 6);
    for (const s of [0, b.len])
      assert.ok(
        land(b.x + b.ux * s, b.z + b.uz * s) > 1.5,
        `${b.id} ends in the water`,
      );
    for (const l of [-b.lane, b.lane])
      for (let s = 10; s < b.len - 10; s += 5)
        assert.ok(
          free(b.x + b.ux * s - b.uz * l, b.z + b.uz * s + b.ux * l, 1.6),
          `${b.id}: something on the bridge at ${s}`,
        );
  }
});
test('Istanbul: cars fit through the streets, round the monuments and under the aqueduct', () => {
  const at = {x: 0, z: 0, dx: 0, dz: 0},
    bad: string[] = [];
  let cars = 0;
  for (const e of roads.edges) {
    if (e.walk) continue;
    cars++;
    for (let s = 0; s <= e.len; s += 3) {
      roads.sample(e, e.a, s, at);
      if (
        Math.max(Math.abs(at.x), Math.abs(at.z)) < EDGE - 10 &&
        !free(at.x, at.z)
      ) {
        bad.push(`${at.x.toFixed()},${at.z.toFixed()}`);
        break;
      }
    }
  }
  assert.ok(
    bad.length < cars * 0.002,
    `${bad.length} of ${cars} streets are blocked: ${bad.slice(0, 20).join(' ')}`,
  );
});
test('Istanbul: customers, sites and mission places are on dry, open ground', () => {
  for (const t of places.towns) {
    assert.ok(t.doors.length >= 5, t.id);
    for (const [x, z] of t.doors)
      assert.ok(!walls.indoors(x, z), `${t.id} ${x}, ${z}`);
  }
  const spots = [
    ...SITES.filter(s => /^(depot|landing|spire)/.test(s.id)).map(
      s => [s.id, s.x, s.z] as const,
    ),
    ...MISSIONS.flatMap(m => [
      ...(m.start ? [[m.id, ...m.start.at] as const] : []),
      ...m.steps.flatMap(s => [
        ...('at' in s &&
        s.at &&
        !Array.isArray(s.at[0]) &&
        Math.abs(s.at[0] as number) < 2560 &&
        !/^i6$/.test(m.id)
          ? [[`${m.id} ${s.do}`, s.at[0] as number, s.at[1] as number] as const]
          : []),
        ...(s.do === 'pickup' && m.id !== 'i6'
          ? s.items.map(([k, x, z]) => [`${m.id} ${k}`, x, z] as const)
          : []),
        ...(s.do === 'goto' && s.raid && m.id !== 'i6'
          ? s.raid.map(r => [`${m.id} raid`, r.at[0], r.at[1]] as const)
          : []),
      ]),
    ]),
  ];
  assert.ok(spots.length > 40);
  assert.deepEqual(
    spots.filter(
      ([, x, z]) =>
        walls.indoors(x, z) || !free(x, z, 0.5) || ground(x, z) < 1.5,
    ),
    [],
    'inside something or in the sea',
  );
});
test('Istanbul: the ships keep clear of each other, of the wall and of the towers', () => {
  for (const q of [SHIP, ...FLEET])
    for (let a = 0; a < 6.28; a += 0.2)
      for (let d = 0; d <= q.r; d += 50)
        assert.ok(
          measured(q.x + Math.sin(a) * d, q.z + Math.cos(a) * d) + 90 <
            q.y - q.r * 0.3 - 60,
        );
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
    ['xanthi', 'moscow'],
  );
  assert.ok(LAMPS.every(l => l[3] <= 6));
});
