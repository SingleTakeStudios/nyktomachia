import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';
import {
  AlienKind,
  DifficultyId,
  EncounterKind,
  Grasp,
  HandPlace,
  HeroId,
  RegionId,
  WeaponId,
} from '../../src/core/enums.ts';
import {Region} from '../../src/core/region.ts';

const read = (f: string) =>
    JSON.parse(readFileSync(`src/config/${f}.json`, 'utf8')),
  lines = JSON.parse(readFileSync('src/story/lines.json', 'utf8')) as Record<
    string,
    unknown
  >,
  same = (file: string, names: object) =>
    assert.deepEqual(
      Object.keys(read(file)).sort(),
      Object.values(names).sort(),
      file,
    );

test('the settings name exactly what the enums name', () => {
  same('aliens', AlienKind);
  same('weapons', WeaponId);
  same('reloads', WeaponId);
  same('difficulty', DifficultyId);
  same('encounters', EncounterKind);
  same('heroes', HeroId);
  assert.deepEqual(
    Region.all.map(r => r.id),
    Object.values(RegionId),
    'regions, in the order of the story',
  );
  const places = Object.values<string>(HandPlace),
    grasps = Object.values<string>(Grasp),
    kinds = Object.values<string>(AlienKind);
  for (const r of Object.values<any>(read('reloads'))) {
    assert.ok(grasps.includes(r.grasp));
    assert.ok(r.hand.every(([, p]: [number, string]) => places.includes(p)));
  }
  for (const e of Object.values<any>(read('encounters'))) {
    assert.ok(lines[e.line]);
    assert.ok(
      e.waves.flatMap(Object.keys).every((k: string) => kinds.includes(k)),
    );
  }
  for (const g of read('gifts')) {
    assert.ok(Region.parse(g.from));
    assert.ok(
      Object.keys(g.guns ?? {}).every(
        w => w === 'all' || Object.values<string>(WeaponId).includes(w),
      ),
    );
  }
});
test('every alien uses movements and materials that its model has', () => {
  const FALLS = [
    'grunt',
    'drone',
    'warden',
    'mite',
    'titan',
    'colossus',
    'kaiju',
  ]; // no death movement: `Rig.topple` tips them over, or they burst
  for (const [kind, a] of Object.entries<any>(read('aliens'))) {
    const b = readFileSync(`public/models/cc/${a.model}.glb`),
      doc = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()),
      clips = doc.animations.map((c: any) => c.name),
      materials = doc.materials.map((m: any) => m.name);
    for (const [use, clip] of Object.entries<string>(a.clips))
      assert.ok(
        clips.includes(clip) || (use === 'death' && FALLS.includes(kind)),
        `${kind}: ${clip}`,
      );
    for (const m of Object.keys(a.tint ?? {}))
      assert.ok(materials.includes(m), `${kind}: ${m}`);
    if (a.boss) assert.ok(clips.includes('Attack'), `${kind} strikes`);
  }
});
test('every region has settings that fit together', () => {
  for (const {id, spec, next, previous} of Region.all) {
    assert.equal(spec.xp.length, spec.missions, id);
    assert.equal(spec.fights.length, spec.missions, id);
    assert.ok(lines[spec.departure], id);
    for (const l of [
      ...(spec.radio?.during ?? []),
      ...(spec.radio?.after ?? []),
    ])
      assert.ok(lines[l], l);
    for (const g of spec.gates) {
      const other = Region.of(g.to);
      assert.ok(
        g.to === next?.id ||
          g.to === previous?.id ||
          (g.inward && other.next?.place === (spec.map ?? id)),
        `${id}: a gate leads to a neighbour`,
      );
      if (g.inward)
        assert.ok(
          other.spec.gates.some(q => Region.of(q.to).place === id),
          `${g.to} has the gate that opens`,
        );
      if (g.ship)
        assert.ok(
          spec.fleet.some(s => s.id === g.ship && s.door),
          g.ship,
        );
    }
    for (const p of [...spec.gates, ...(spec.holders ?? [])])
      if (p.side)
        assert.ok(
          ['north', 'east', 'south', 'west'].includes(p.side) &&
            Math.abs(p.at!) < 2560,
          `${id}: on the edge of the map`,
        );
    if (spec.gates.length && !spec.map && id !== RegionId.Island)
      assert.equal(
        spec.holders?.length,
        2,
        `${id}: two motherships hold the wall up`,
      );
    for (const c of [spec.brand?.main, spec.brand?.dark])
      if (c) assert.match(c, /^#[0-9a-f]{6}$/);
  }
});
test('Athens has three gates on every visit, and the one from the last city is a one-way street', () => {
  assert.deepEqual(
    Region.of(RegionId.Athens).spec.gates.map(g => [g.to, !!g.inward]),
    [
      ['island', false],
      ['thessaloniki', false],
      ['cairo', true],
    ],
  );
  for (const id of [RegionId.AthensAgain, RegionId.Home])
    assert.equal(Region.of(id).place, RegionId.Athens);
  const at = (story: number) =>
    Region.visit(RegionId.AthensAgain, r => r.first <= story).id;
  assert.deepEqual([at(20), at(111), at(121)], ['athens', 'athens2', 'home']);
  assert.equal(Region.visit(RegionId.Cairo, () => true).id, 'cairo');
});
test('motherships hover ten kilometres up over the cities of the Earth', () => {
  for (const {id, spec} of Region.all)
    if (!spec.map && !spec.theirs && spec.ship) {
      assert.equal(spec.ship.y, 10000, id);
      for (const s of spec.fleet) assert.ok(s.y > 3500 && s.y < 5000, s.id);
    }
});
test('every settings file is used and explained', () => {
  const code = (readdirSync('src', {recursive: true}) as string[])
      .filter(f => f.endsWith('.ts'))
      .map(f => readFileSync(`src/${f}`, 'utf8'))
      .join('\n'),
    guide = readFileSync('docs/CONFIG.md', 'utf8');
  for (const f of readdirSync('src/config')) {
    assert.ok(code.includes(`config/${f}'`), `${f} is not used`);
    assert.ok(guide.includes(`\`${f}\``), `${f} is not in docs/CONFIG.md`);
  }
});
