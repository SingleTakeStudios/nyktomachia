import assert from 'node:assert/strict';
import {test} from 'node:test';
import {WAR, type RegionId} from '../../src/config.ts';
import {
  TALKS,
  broadcast,
  fits,
  pickTalk,
  type Moment,
} from '../../src/story/driveTalk.ts';
import greek from '../../src/story/lines.el.json' with {type: 'json'};
import lines from '../../src/story/lines.json' with {type: 'json'};

const at = (region: RegionId, mission: number, invaded = true): Moment => ({
  region,
  mission,
  invaded,
});
const moments = [
  at('island', 0, false),
  at('island', 4),
  at('island', WAR.over, false),
  ...(
    [
      'athens',
      'thessaloniki',
      'serres',
      'xanthi',
      'istanbul',
      'moscow',
      'tbilisi',
      'dubai',
      'mumbai',
      'shanghai',
      'tokyo',
      'sydney',
      'antarctica',
      'rio',
      'sanfrancisco',
      'newyork',
      'london',
      'paris',
      'capetown',
      'nairobi',
      'cairo',
      'athens2',
      'harbour',
      'factory',
      'capital',
      'home',
    ] as const
  ).flatMap(r => [at(r, 0), at(r, 9)]),
];
test('every line of the road talks is used once and spoken in both languages', () => {
  const used = TALKS.flatMap(t => t.lines);
  assert.equal(new Set(used).size, used.length);
  for (const id of Object.keys(lines))
    if (id.startsWith('v_'))
      assert.ok(used.includes(id as never), `${id} is never spoken`);
  for (const id of [...used, ...moments.flatMap(broadcast)])
    assert.ok(lines[id] && greek[id], id);
});
test('there is enough to say everywhere, and nothing comes twice before all has been said', () => {
  for (const m of moments) {
    const all = TALKS.filter(t => fits(t.when, m)),
      heard: string[] = [];
    assert.ok(all.length >= 5, `${m.region} ${m.mission}: ${all.length}`);
    for (const _ of all) {
      const t = pickTalk(m, heard)!;
      assert.ok(!heard.includes(t[0]!));
      heard.push(t[0]!);
    }
    assert.equal(
      pickTalk(m, heard)![0],
      heard[0],
      'then the oldest comes round again',
    );
  }
});
test('talks know where they are', () => {
  const says = (id: string, m: Moment) =>
    TALKS.some(t => t.lines[0] === id && fits(t.when, m));
  assert.ok(
    says('v_silent1', at('xanthi', 0)) &&
      !says('v_silent1', at('xanthi', WAR.over)) &&
      !says('v_silent1', at('serres', 0)),
  );
  assert.ok(
    !says('v_cake1', at('island', 0, false)),
    'no soldiers before the war',
  );
});
