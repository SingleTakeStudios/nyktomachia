import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
Object.assign(globalThis, {name: 'shanghai'}); // the region is chosen when config.ts loads, so everything is imported after this
const {openCityMap} = await import('../../src/world/realcity/map.ts'),
  raw = gunzipSync(
    readFileSync(new URL('../../public/maps/shanghai.map', import.meta.url)),
  ),
  map = openCityMap(
    raw.buffer.slice(
      raw.byteOffset,
      raw.byteOffset + raw.byteLength,
    ) as ArrayBuffer,
  );
const {SHANGHAI} = await import('../../src/config.ts'),
  {RoadNetwork} = await import('../../src/world/roads.ts'),
  {CollisionWorld} = await import('../../src/world/collision.ts'),
  {TOWNS, SITES} = await import('../../src/world/layout.ts'),
  {SHANGHAI_LAYOUT, ROOFS, RAMP, rampHeight} =
    await import('../../src/world/shanghai/layout.ts'),
  {MISSIONS} = await import('../../src/story/missions.ts'),
  {measured} = await import('../../src/world/realcity/ground.ts'),
  {FLEET, HERE, EDGE} = await import('../../src/world/links.ts'),
  {SHIP} = await import('../../src/world/mothership.ts'),
  {generateWorld, sampleHeight} = await import('../../src/world/worldgen.ts'),
  {raiseShanghai} = await import('../../src/world/shanghai/landmarks.ts'),
  {MeshBasicMaterial} = await import('three');
const roads = new RoadNetwork(),
  data = generateWorld(roads),
  land = (x: number, z: number) => sampleHeight(data.height, x, z),
  ground = land,
  walls = new CollisionWorld(ground, land),
  places = JSON.parse(
    readFileSync(
      new URL('../../src/world/shanghai/places.json', import.meta.url),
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
raiseShanghai(walls, new MeshBasicMaterial(), []); // the landmarks stand in the way too
const free = (x: number, z: number, r = 0.9) =>
  !walls.resolve({x, y: ground(x, z) + 0.5, z}, r, 1);

test('Shanghai: the streets form one network on both sides of the river', () => {
  assert.ok(SHANGHAI && map.shore && !map.ice && map.rim?.length === 1440);
  assert.ok(
    TOWNS.length >= 14 &&
      SHANGHAI_LAYOUT.towns === TOWNS &&
      SHANGHAI_LAYOUT.boxes.length > 10,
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
test('Shanghai: the river runs under the bridges, the streets have no steps, and the airfield is flat', () => {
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
  assert.ok(steps.length < 12, `${steps.length}: ` + steps.join(' '));
  let low = 1e9,
    high = -1e9;
  for (let a = -195; a <= 195; a += 15) {
    const h = ground(1931 + Math.sin(1.963) * a, -1956 + Math.cos(1.963) * a);
    low = Math.min(low, h);
    high = Math.max(high, h);
    assert.ok(
      free(1931 + Math.sin(1.963) * a, -1956 + Math.cos(1.963) * a, 4),
      `something stands on the runway at ${a}`,
    );
  }
  assert.ok(high - low < 4, `the runway climbs ${high - low}`);
});
test('Shanghai: cars fit through the streets, round the monuments and through the gates of the wall', () => {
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
test('Shanghai: customers, sites and mission places are on open ground', () => {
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
        !/^h6$/.test(m.id)
          ? [[`${m.id} ${s.do}`, s.at[0] as number, s.at[1] as number] as const]
          : []),
        ...(s.do === 'pickup' && m.id !== 'h6'
          ? s.items.map(([k, x, z]) => [`${m.id} ${k}`, x, z] as const)
          : []),
        ...(s.do === 'goto' && s.raid && m.id !== 'h6'
          ? s.raid.map(r => [`${m.id} raid`, r.at[0], r.at[1]] as const)
          : []),
      ]),
    ]),
  ];
  assert.ok(spots.length > 15);
  assert.deepEqual(
    spots.filter(
      ([, x, z]) =>
        !ROOFS.some(r => Math.hypot(r[0] - x, r[1] - z) < 7) &&
        (walls.indoors(x, z) || !free(x, z, 0.5) || ground(x, z) < 2),
    ),
    [],
    'inside something or in the sea',
  );
});
test('Shanghai: the ships keep clear of each other, of the wall and of the towers', () => {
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
    ['mumbai', 'tokyo'],
  );
});
test('Shanghai: every roof of the line is one jump from the last, and the half bridge has room', () => {
  for (const [x, z] of ROOFS) assert.ok(walls.indoors(x, z), `${x}, ${z}`);
  ROOFS.slice(1).forEach(([x, z], i) =>
    assert.ok(Math.hypot(x - ROOFS[i]![0], z - ROOFS[i]![1]) < 95),
  );
  walls.roofs = true;
  const [x, z] = ROOFS[0];
  assert.ok(
    walls.perch(x, z) > ground(x, z) + 9 &&
      walls.floor(x, z, ground(x, z)) === ground(x, z),
    'a roof carries only those who are on it',
  );
  walls.light = 1;
  const v = 5.6 + 7;
  assert.ok(
    (v * v) / (2 * 15 * walls.weight) > 16.5,
    'a jump reaches the first roof',
  );
  walls.light = 0;
  walls.roofs = false;
  assert.equal(walls.weight, 1);
  for (let a = 1; a < RAMP.l; a += 4)
    for (const b of [-5, 0, 5]) {
      const px = RAMP.x + RAMP.dx * a - RAMP.dz * b,
        pz = RAMP.z + RAMP.dz * a + RAMP.dx * b;
      assert.ok(
        rampHeight(px, pz) >= RAMP.y &&
          !walls.indoors(px, pz) &&
          roads.nearestPoint(px, pz).dist > 6,
        `${a}`,
      );
    }
});
test('Shanghai: a street that something stands in is closed to cars', () => {
  const at = {x: 0, z: 0, dx: 0, dz: 0},
    n = roads.shut((x, z) => !free(x, z));
  assert.ok(n > 0 && n < 6, `${n} closed`); // the Clock House stands in Fuzhou Road
  for (const e of roads.edges)
    if (!e.walk)
      for (let d = 1; d < e.len; d += 1.5) {
        roads.sample(e, e.a, d, at);
        assert.ok(
          Math.max(Math.abs(at.x), Math.abs(at.z)) >= EDGE - 10 ||
            free(at.x, at.z),
          `${at.x.toFixed()}, ${at.z.toFixed()}`,
        );
      }
});
