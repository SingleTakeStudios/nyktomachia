import test from 'node:test';
import assert from 'node:assert/strict';
import regions from '../../src/config/regions.json' with {type: 'json'};
import lines from '../../src/story/lines.json' with {type: 'json'};
import {FIRST} from '../../src/config.ts';
import {RegionId} from '../../src/core/enums.ts';
import {broadcast} from '../../src/story/driveTalk.ts';
import {CITIES, FRONTS, held, news} from '../../src/world/cities.ts';
import {onEarth, shipSize} from '../../src/story/space.ts';

test('seen from space, every place of the game has its ship in the right spot, Antarctica has none, and the rest are the other fronts', () => {
  const without = [
      'antarctica',
      'athens2',
      'harbour',
      'factory',
      'capital',
      'home',
    ],
    places = regions.filter(r => !without.includes(r.id));
  assert.equal(places.length, 21);
  for (const r of places)
    assert.ok(
      CITIES.some(([n, a, b]) => n === r.name && a === r.lat && b === r.lon),
      r.name,
    );
  assert.deepEqual(
    CITIES.map(c => c[0]).filter(n => !places.some(r => r.name === n)),
    FRONTS.map(f => f.name),
  );
});
test('other soldiers free one city while the couple are in each region from Istanbul to Cairo, and the news says so', () => {
  const abroad = regions
    .slice(
      regions.findIndex(r => r.id === 'istanbul'),
      regions.findIndex(r => r.id === 'cairo') + 1,
    )
    .map(r => r.id);
  assert.deepEqual(
    FRONTS.map(f => f.freed),
    abroad,
  );
  for (const f of FRONTS) {
    const said = news(f.freed)!;
    assert.ok(
      (lines as unknown as Record<string, string[]>)[said]?.[1]!.includes(
        `${f.name} is free`,
      ),
      said,
    );
    assert.ok(
      broadcast({
        region: f.freed,
        mission: 0,
        invaded: true,
        story: FIRST[f.freed],
      }).includes(said as never),
      f.name,
    );
  }
  assert.equal(news(RegionId.Xanthi), undefined);
  assert.equal(held(0).length, CITIES.length);
  assert.deepEqual(
    held(FIRST.cairo).map(c => c[0]),
    ['Cairo'],
  );
  assert.equal(held(FIRST.athens2).length, 0);
});
test('no two ships over the Earth lie on top of each other', () => {
  for (const [a, la, lo] of CITIES)
    for (const [b, lb, lp] of CITIES)
      if (a < b)
        assert.ok(
          onEarth(la, lo).distanceTo(onEarth(lb, lp)) * 100 >
            (shipSize(a) + shipSize(b)) * 45,
          `${a} and ${b}`,
        );
});
