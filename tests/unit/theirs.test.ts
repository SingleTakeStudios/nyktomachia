import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const place = process.env.THEIRS;
if (!place)
  for (const p of ['harbour', 'factory', 'capital'])
    test(`their ${p}: streets, places and ships`, () => {
      const r = spawnSync(
        process.execPath,
        ['--import', './tests/loader.mjs', fileURLToPath(import.meta.url)],
        {
          env: {...process.env, THEIRS: p, NODE_TEST_CONTEXT: ''},
          encoding: 'utf8',
        },
      );
      assert.equal(r.status, 0, (r.stdout + r.stderr).slice(-2500));
    }); // the region is chosen when config.ts loads, so each place needs a process of its own
else {
  Object.assign(globalThis, {name: place});
  const {openCityMap} = await import('../../src/world/realcity/map.ts'),
    raw = gunzipSync(
      readFileSync(new URL(`../../public/maps/${place}.map`, import.meta.url)),
    ),
    map = openCityMap(
      raw.buffer.slice(
        raw.byteOffset,
        raw.byteOffset + raw.byteLength,
      ) as ArrayBuffer,
    );
  const {RoadNetwork} = await import('../../src/world/roads.ts'),
    {CollisionWorld} = await import('../../src/world/collision.ts'),
    {SITES} = await import('../../src/world/layout.ts'),
    {MISSIONS} = await import('../../src/story/missions.ts'),
    {STRIP, onStrip} = await import('../../src/world/strip.ts'),
    {EDGE} = await import('../../src/world/links.ts'),
    {SHIP} = await import('../../src/world/mothership.ts'),
    {measured} = await import('../../src/world/realcity/ground.ts'),
    {generateWorld, sampleHeight} = await import('../../src/world/worldgen.ts'),
    raise = await import('../../src/world/theirs/landmarks.ts'),
    {MeshBasicMaterial} = await import('three');
  const roads = new RoadNetwork(),
    data = generateWorld(roads),
    ground = (x: number, z: number) => sampleHeight(data.height, x, z),
    walls = new CollisionWorld(ground, ground),
    places = JSON.parse(
      readFileSync(
        new URL(`../../src/world/theirs/${place}.json`, import.meta.url),
        'utf8',
      ),
    ) as {towns: {id: string; doors: [number, number][]}[]};
  for (let i = 0, at = 0; i < map.bld.length / 3; i++) {
    const n = map.bld[i * 3]!,
      p = new Float32Array(n * 2);
    let y = 1e9;
    for (let k = 0; k < n * 2; k++) p[k] = map.corner[at * 2 + k]! / 10;
    for (let k = 0; k < n; k++)
      y = Math.min(y, ground(p[k * 2]!, p[k * 2 + 1]!));
    walls.addPrism(p, y - 5, y + 20);
    at += n;
  }
  ({
    harbour: raise.raiseHarbour,
    factory: raise.raiseFactory,
    capital: raise.raiseCapital,
  })[place as 'harbour']!(walls, new MeshBasicMaterial(), []);
  const free = (x: number, z: number, r = 0.9) =>
      !walls.resolve({x, y: ground(x, z) + 0.5, z}, r, 1),
    at = {x: 0, z: 0, dx: 0, dz: 0};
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
  assert.equal(seen.size, roads.nodes.length, 'the streets form one network');
  const bad: string[] = [],
    steps: string[] = [];
  let cars = 0;
  for (const e of roads.edges) {
    if (e.walk) continue;
    cars++;
    let last = NaN;
    for (let s = 0; s <= e.len; s += 3) {
      roads.sample(e, e.a, s, at);
      if (Math.max(Math.abs(at.x), Math.abs(at.z)) > EDGE - 20) {
        last = NaN;
        continue;
      }
      if (!free(at.x, at.z)) {
        bad.push(`${at.x.toFixed()},${at.z.toFixed()}`);
        break;
      }
      const h = ground(at.x, at.z);
      if (Math.abs(h - last) > 1.6)
        steps.push(`${at.x.toFixed()},${at.z.toFixed()}`);
      last = h;
    }
  }
  assert.ok(
    bad.length < cars * 0.004,
    `${bad.length} of ${cars} streets are blocked: ${bad.slice(0, 20).join(' ')}`,
  );
  assert.ok(
    steps.length < 12,
    `${steps.length} steps: ${steps.slice(0, 20).join(' ')}`,
  );
  let low = 1e9,
    high = -1e9;
  for (let a = -STRIP.half; a <= STRIP.half; a += 15) {
    const [x, z] = onStrip(a),
      h = ground(x, z);
    low = Math.min(low, h);
    high = Math.max(high, h);
    assert.ok(free(x, z, 4), `something stands on the runway at ${a}`);
  }
  assert.ok(high - low < 6, `the runway climbs ${high - low}`);
  for (const t of places.towns)
    for (const [x, z] of t.doors)
      assert.ok(!walls.indoors(x, z), `${t.id} ${x}, ${z}`);
  const spots = [
    ...SITES.filter(s => /^(depot|landing|spire)/.test(s.id)).map(
      s => [s.id, s.x, s.z] as const,
    ),
    ...MISSIONS.flatMap(m =>
      m.steps.flatMap(s => [
        ...('at' in s &&
        s.at &&
        !Array.isArray(s.at[0]) &&
        Math.abs(s.at[0] as number) < 2560 &&
        s.do !== 'pickup'
          ? [[`${m.id} ${s.do}`, s.at[0] as number, s.at[1] as number] as const]
          : []),
        ...(s.do === 'pickup'
          ? s.items
              .filter(i => Math.abs(i[1]) < 2560)
              .map(([k, x, z]) => [`${m.id} ${k}`, x, z] as const)
          : []),
      ]),
    ),
  ];
  assert.ok(spots.length > 12);
  assert.deepEqual(
    spots.filter(
      ([, x, z]) => walls.indoors(x, z) || !free(x, z, 0.5) || ground(x, z) < 1,
    ),
    [],
    'inside something or in the sea',
  );
  for (let a = 0; a < 6.28; a += 0.2)
    for (let d = 0; d <= SHIP.r; d += 50)
      assert.ok(
        measured(SHIP.x + Math.sin(a) * d, SHIP.z + Math.cos(a) * d) + 90 <
          SHIP.y - SHIP.r * 0.3 - 60,
        'a tower reaches the ship',
      );
}
