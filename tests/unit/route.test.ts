import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIRST, REGIONS, STORY } from '../../src/config.ts';
import { FLEETS } from '../../src/world/links.ts';
import { ROUTE, standing, unlocked } from '../../src/world/route.ts';

test('the map of the world: every region is a stop, in the order of the story', () => { assert.deepEqual(ROUTE.flatMap(s => s.region ?? []), [...REGIONS]); assert.ok(ROUTE.every(s => s.region)); });
test('quick travel: a place opens when its door has fallen, and stays open', () => {
  const none = () => false, all = () => true, open = (story: number, down: (s: string) => boolean, here: (typeof REGIONS)[number]) => REGIONS.filter(r => unlocked(r, story, down, here));
  assert.deepEqual(open(0, none, 'island'), ['island']); assert.deepEqual(open(13, all, 'island'), ['island']); assert.deepEqual(open(14, none, 'island'), ['island', 'athens']);
  for (const [i, r] of REGIONS.entries()) { const next = REGIONS[i + 1]; if (!i || !next || FIRST[r] >= FIRST.athens2 /* from there on the story does the travelling */) continue; assert.ok(FLEETS[r].some(s => s.door), r); assert.ok(!unlocked(next, FIRST[next], none, r)); assert.ok(unlocked(next, FIRST[next], all, r)); assert.ok(unlocked(next, FIRST[next] + 1, none, 'island')); assert.ok(!unlocked(next, FIRST[next] - 1, all, r)); }
  assert.deepEqual(open(STORY, none, 'island'), [...REGIONS]); assert.deepEqual(standing('island', 0), { free: false, next: 1, of: 14 }); assert.equal(standing('istanbul', STORY).free, true); assert.deepEqual(standing('athens', 16), { free: false, next: 3, of: 6 });
});
