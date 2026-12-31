import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {WEAPONS} from '../../src/combat/weapons.ts';
import {FIRST, REGIONS, STORY} from '../../src/config.ts';
import {
  GIFTS,
  NOTHING,
  givenAt,
  outfit,
  perks,
  received,
} from '../../src/story/gifts.ts';

const lines = JSON.parse(
    readFileSync('src/story/lines.json', 'utf8'),
  ) as Record<string, [string, string]>,
  greek = JSON.parse(readFileSync('src/i18n/el.json', 'utf8')) as Record<
    string,
    string
  >;

test('every free city from Athens to Cairo gives one thing, and says something to it in the right voice', () => {
  const cities = REGIONS.slice(
    REGIONS.indexOf('athens'),
    REGIONS.indexOf('cairo') + 1,
  );
  assert.deepEqual(
    GIFTS.slice(0, 21).map(g => g.from),
    cities,
  );
  for (const g of GIFTS) {
    for (const s of [g.name, g.text, g.who])
      assert.ok(greek[s], `no Greek for ${s}`);
    if (!g.line) {
      assert.ok(['xanthi', 'capital'].includes(g.from));
      continue;
    }
    assert.ok(g.who.toLowerCase().endsWith(lines[g.line]![0]), g.line);
    assert.ok(g.guns || g.perks, g.name);
  }
  assert.equal(new Set(GIFTS.map(g => g.name)).size, GIFTS.length);
});
test('the translator comes with the last mission of Xanthi, before anybody abroad says a word', () => {
  const ears = GIFTS.find(g => g.from === 'xanthi')!;
  assert.ok(!received(FIRST.istanbul - 1).includes(ears));
  assert.deepEqual(givenAt(FIRST.istanbul), [ears]);
  assert.ok(received(FIRST.istanbul).includes(ears));
});
test('gifts add up, never pile up, and can be taken back', () => {
  const plain = structuredClone(WEAPONS);
  outfit(FIRST.athens);
  assert.deepEqual(perks, NOTHING);
  assert.deepEqual(WEAPONS, plain);
  assert.equal(received(FIRST.athens).length, 0);
  outfit(STORY);
  const full = structuredClone(WEAPONS),
    all = {...perks};
  outfit(STORY);
  assert.deepEqual(WEAPONS, full);
  assert.deepEqual(perks, all);
  assert.equal(received(STORY).length, GIFTS.length);
  assert.equal(full.launcher.mag, 8);
  assert.equal(full.arc.mag, 32);
  assert.ok(
    full.rifle.damage > plain.rifle.damage &&
      full.rifle.spread < plain.rifle.spread &&
      full.pistol.reload < plain.pistol.reload,
  );
  assert.deepEqual(
    [all.health, all.pockets, all.bumps, all.bond],
    [30, 10, 0.5, 0.5],
  );
  assert.ok(all.plating < 0.5);
  for (const w of Object.values(full))
    assert.ok(
      Number.isInteger(w.mag) &&
        Number.isInteger(w.maxAmmo) &&
        w.damage <= plain[w.id].damage * 1.5,
      w.id,
    );
  outfit(0);
  assert.deepEqual(WEAPONS, plain);
});
