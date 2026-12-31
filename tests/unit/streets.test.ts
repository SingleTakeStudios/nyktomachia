import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {RURAL_ROADS} from '../../src/world/layout.ts';
import {RoadNetwork} from '../../src/world/roads.ts';
import {streetAt, streetsOf, type StreetFile} from '../../src/world/streets.ts';

test('every road of the island has a name, where the road really is', () => {
  const roads = new RoadNetwork(),
    all = streetsOf(roads);
  assert.ok(all.length > RURAL_ROADS.length);
  for (const e of roads.edges) {
    const k = Math.floor(e.pts.length / 4) * 2,
      x = (e.pts[k]! + e.pts[k ? k - 2 : k + 2]!) / 2,
      z = (e.pts[k + 1]! + e.pts[k ? k - 1 : k + 3]!) / 2;
    assert.ok(streetAt(all, x, z), `no name at ${x}, ${z}`);
  }
  assert.equal(streetAt(all, 0, 9000), null);
});
test('the street names of the cities are complete and in both alphabets', () => {
  for (const [city, some] of [
    ['athens', 'Ermou'],
    ['thessaloniki', 'Egnatia'],
    ['serres', 'Ermou'],
    ['xanthi', 'Orfeos'],
    ['istanbul', 'İstiklal Caddesi'],
    ['moscow', 'Tverskaya ulitsa'],
    ['tbilisi', 'Shota Rustaveli Avenue'],
    ['dubai', 'Al Wasl Road'],
    ['mumbai', 'Mahatma Gandhi Road'],
    ['shanghai', 'Century Avenue'],
    ['tokyo', 'Meiji-dori Avenue'],
    ['sydney', 'Macquarie Street'],
    ['antarctica', 'Hut Point Road'],
    ['rio', 'Avenida Atlântica'],
    ['sanfrancisco', 'Lombard Street'],
    ['newyork', 'West 23rd Street'],
    ['london', 'Victoria Embankment'],
    ['paris', 'Boulevard Saint-Germain'],
    ['capetown', 'Long Street'],
    ['nairobi', 'Kenyatta Avenue'],
    ['cairo', 'Al Ahram Street'],
    ['harbour', 'Quay of the First Boat'],
    ['factory', 'Belt One'],
    ['capital', 'Way of the Two Suns'],
  ] as const) {
    const f = JSON.parse(
      gunzipSync(readFileSync(`public/maps/${city}.streets`)).toString(),
    ) as StreetFile;
    assert.ok(
      f.names.some(n => n[1] === some),
      `${city}: ${some}`,
    );
    for (const [el, en] of f.names)
      assert.ok(
        el && en && !/[\u0370-\u03ff\u1f00-\u1fff]/.test(en),
        `${city}: ${el} = ${en}`,
      );
    for (const l of f.lines)
      assert.ok(
        f.names[l[0]!] &&
          l.length >= 6 &&
          l.length % 2 === 0 &&
          l.slice(2).every(v => Math.abs(v) <= 2560),
        `${city}: ${l.slice(0, 6).join()}`,
      );
  }
});
