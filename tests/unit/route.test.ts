import assert from 'node:assert/strict';
import {test} from 'node:test';
import {FIRST, REGIONS, STORY} from '../../src/config.ts';
import {FLEETS} from '../../src/world/links.ts';
import {
  LEGS,
  ROUTE,
  kilometres,
  latest,
  standing,
  stopAt,
  unlocked,
  way,
} from '../../src/world/route.ts';
import {Region} from '../../src/core/region.ts';
type RegionId = (typeof REGIONS)[number];
const THEIRS = new Set(Region.all.filter(r => r.spec.theirs).map(r => r.id));

test('the map of the world: every region is a stop, in the order of the story', () => {
  assert.deepEqual(
    ROUTE.map(s => s.region),
    REGIONS.filter(r => r !== 'athens2' && r !== 'home'),
  );
  // Athens is one place, whichever visit it is
  for (const r of ['athens', 'athens2', 'home'] as const)
    assert.equal(stopAt(r).id, 'athens');
  const all = () => true,
    at = (story: number) => latest('athens', story, all, 'island').id;
  assert.deepEqual([at(20), at(111), at(121)], ['athens', 'athens2', 'home']);
  assert.equal(latest('athens', 111, () => false, 'cairo').id, 'athens');
});
test('quick travel: a place opens when its door has fallen, and stays open', () => {
  const none = () => false,
    all = () => true,
    open = (
      story: number,
      down: (s: string) => boolean,
      here: (typeof REGIONS)[number],
    ) => REGIONS.filter(r => unlocked(r, story, down, here));
  assert.deepEqual(open(0, none, 'island'), ['island']);
  assert.deepEqual(open(13, all, 'island'), ['island']);
  assert.deepEqual(open(14, none, 'island'), ['island', 'athens']);
  for (const [i, r] of REGIONS.entries()) {
    const next = REGIONS[i + 1];
    if (
      !i ||
      !next ||
      FIRST[r] >=
        FIRST.athens2 /* from there on the story does the travelling */
    )
      continue;
    assert.ok(
      FLEETS[r].some(s => s.door),
      r,
    );
    assert.ok(!unlocked(next, FIRST[next], none, r));
    assert.ok(unlocked(next, FIRST[next], all, r));
    assert.ok(unlocked(next, FIRST[next] + 1, none, 'island'));
    assert.ok(!unlocked(next, FIRST[next] - 1, all, r));
  }
  assert.deepEqual(open(STORY, none, 'island'), [...REGIONS]);
  assert.deepEqual(standing('island', 0), {free: false, next: 1, of: 14});
  assert.equal(standing('istanbul', STORY).free, true);
  assert.deepEqual(standing('athens', 16), {free: false, next: 3, of: 6});
});

test('a journey goes from stop to stop, the shortest way that is open', () => {
  const none = () => false,
    go = (...[a, b, story]: [RegionId, RegionId, number]) =>
      way(a, b, story, none).stops.map(s => s.id);
  assert.deepEqual(go('athens', 'xanthi', 40), [
    'athens',
    'thessaloniki',
    'serres',
    'xanthi',
  ]);
  // before Cairo is free the way there from Athens leads round the world, afterwards it is one flight
  assert.equal(go('athens', 'cairo', FIRST.cairo + 1).length, 21);
  assert.deepEqual(go('home', 'cairo', STORY), ['athens', 'cairo']);
  assert.deepEqual(go('capetown', 'home', STORY), [
    'capetown',
    'nairobi',
    'cairo',
    'athens',
  ]);
  for (const a of REGIONS)
    for (const b of REGIONS) {
      if (THEIRS.has(a) || THEIRS.has(b)) continue;
      const {stops, km} = way(a, b, STORY, none);
      assert.equal(stops[0], stopAt(a));
      assert.equal(stops.at(-1), stopAt(b));
      assert.ok(km >= kilometres(a, b) - stops.length, `${a} ${b}`);
      for (const [i, s] of stops.slice(1).entries())
        assert.ok(
          LEGS.some(
            l =>
              (l.a === stops[i] && l.b === s) ||
              (l.b === stops[i] && l.a === s),
          ),
          `${a} ${b}: ${stops[i]!.id} and ${s.id} are neighbours`,
        );
    }
});
