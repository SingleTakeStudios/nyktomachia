import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
Object.assign(globalThis, {name: 'moscow'}); // the region is chosen when config.ts loads, so everything is imported after this
const {openCityMap} = await import('../../src/world/realcity/map.ts'),
  raw = gunzipSync(
    readFileSync(new URL('../../public/maps/moscow.map', import.meta.url)),
  ),
  map = openCityMap(
    raw.buffer.slice(
      raw.byteOffset,
      raw.byteOffset + raw.byteLength,
    ) as ArrayBuffer,
  );
const {MOSCOW} = await import('../../src/config.ts'),
  {RoadNetwork} = await import('../../src/world/roads.ts'),
  {CollisionWorld} = await import('../../src/world/collision.ts'),
  {TOWNS, SITES} = await import('../../src/world/layout.ts'),
  {MOSCOW_LAYOUT, CLOCK_TOWER, TRAM} =
    await import('../../src/world/moscow/layout.ts'),
  {MISSIONS} = await import('../../src/story/missions.ts'),
  {measured} = await import('../../src/world/realcity/ground.ts'),
  {FLEET, HERE, EDGE} = await import('../../src/world/links.ts'),
  {SHIP} = await import('../../src/world/mothership.ts'),
  {generateWorld, sampleHeight} = await import('../../src/world/worldgen.ts'),
  {raiseMoscow} = await import('../../src/world/moscow/landmarks.ts'),
  {MeshBasicMaterial} = await import('three');
const roads = new RoadNetwork(),
  data = generateWorld(roads),
  land = (x: number, z: number) => sampleHeight(data.height, x, z),
  ground = land,
  walls = new CollisionWorld(ground, land),
  places = JSON.parse(
    readFileSync(
      new URL('../../src/world/moscow/places.json', import.meta.url),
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
raiseMoscow(walls, new MeshBasicMaterial(), []); // the landmarks stand in the way too
const free = (x: number, z: number, r = 0.9) =>
  !walls.resolve({x, y: ground(x, z) + 0.5, z}, r, 1);

test('Moscow: the streets form one network on both sides of the river', () => {
  assert.ok(MOSCOW && map.ice && !map.shore && map.rim?.length === 1440);
  assert.ok(
    TOWNS.length >= 18 &&
      MOSCOW_LAYOUT.towns === TOWNS &&
      MOSCOW_LAYOUT.boxes.length > 10,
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
test('Moscow: the river is ice that carries, and the streets cross it without a step', () => {
  const at = {x: 0, z: 0, dx: 0, dz: 0},
    steps: string[] = [];
  for (const e of roads.edges) {
    let last = NaN;
    for (let s = 0; s <= e.len; s += 2) {
      roads.sample(e, e.a, s, at);
      if (Math.max(Math.abs(at.x), Math.abs(at.z)) > EDGE - 20) {
        last = NaN;
        continue;
      }
      const h = ground(at.x, at.z);
      if (!e.walk && Math.abs(h - last) > 1.1)
        steps.push(
          `${at.x.toFixed()},${at.z.toFixed()} ${(h - last).toFixed(1)}`,
        );
      last = h;
    }
  }
  assert.ok(steps.length < 6, `${steps.length}: ` + steps.join(' '));
  for (let a = -200; a <= 200; a += 20)
    assert.ok(
      Math.abs(
        ground(-1600 + Math.sin(2.758) * a, 2280 + Math.cos(2.758) * a) - 0.3,
      ) < 0.15,
      'the runway is flat ice',
    );
  let low = 1e9;
  for (let x = -2500; x <= 2500; x += 25)
    for (let z = -2500; z <= 2500; z += 25) low = Math.min(low, ground(x, z));
  assert.ok(low >= 0, `nothing is under water: ${low}`);
});
test('Moscow: cars fit through the streets, round the monuments and through the gates of the wall', () => {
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
test('Moscow: customers, sites and mission places are on open ground', () => {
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
        !/^k6$/.test(m.id)
          ? [[`${m.id} ${s.do}`, s.at[0] as number, s.at[1] as number] as const]
          : []),
        ...(s.do === 'pickup' && m.id !== 'k6'
          ? s.items.map(([k, x, z]) => [`${m.id} ${k}`, x, z] as const)
          : []),
        ...(s.do === 'goto' && s.raid && m.id !== 'k6'
          ? s.raid.map(r => [`${m.id} raid`, r.at[0], r.at[1]] as const)
          : []),
      ]),
    ]),
  ];
  assert.ok(spots.length > 40);
  assert.deepEqual(
    spots.filter(
      ([, x, z]) =>
        walls.indoors(x, z) || !free(x, z, 0.5) || ground(x, z) < 0.2,
    ),
    [],
    'inside something or in the sea',
  );
});
test('Moscow: the ships keep clear of each other, of the wall and of the towers', () => {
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
    ['istanbul', 'tbilisi'],
  );
  for (let d = -8; d <= TRAM.run + 8; d += 2)
    assert.ok(
      free(
        TRAM.x + Math.sin(TRAM.yaw) * d,
        TRAM.z + Math.cos(TRAM.yaw) * d,
        1.4,
      ),
      `the tram runs into something at ${d}`,
    );
  assert.ok(
    walls.indoors(CLOCK_TOWER.x, CLOCK_TOWER.z) ||
      !free(CLOCK_TOWER.x + 7, CLOCK_TOWER.z),
  );
});
