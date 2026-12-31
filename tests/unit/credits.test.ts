import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
const file = (f: string) =>
    readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'),
  md = file('CREDITS.md'),
  page = file('src/ui/about.ts'),
  cut = page.indexOf('export const credits'),
  about = page.slice(0, cut),
  end = page.slice(cut);

test('Credits: every model file is named in CREDITS.md', () => {
  for (const dir of ['cc', 'own', 'vehicles', 'people'])
    for (const f of readdirSync(
      new URL(`../../public/models/${dir}`, import.meta.url),
    ))
      if (f.endsWith('.glb')) {
        const n = f.slice(0, -4).replace(/_far$/, '');
        assert.match(md, new RegExp(`(?<!\\w)${n}(?!\\w)`), `${dir}/${f}`);
      }
});
test('Credits: every author is on the About page and in the end credits', () => {
  let n = 0;
  for (const l of md.split('\n'))
    if (
      /^\|.*(sketchfab\.com\/3d-models|horrd\.com|opengameart\.org|freesound\.org)/.test(
        l,
      )
    ) {
      const c = l.split('|').map(s => s.trim()),
        sound = /freesound|100-cc0|boss-battle/.test(l),
        who = c[sound ? 2 : 3]!.replace(/\s*\(.*/, '');
      n++;
      if (!sound)
        assert.ok(about.includes(who), `${who} is missing on the About page`);
      assert.ok(end.includes(who), `${who} is missing in the end credits`);
    }
  assert.ok(n > 90, `${n} rows`);
});
test('Credits: the list that ships with the game matches CREDITS.md', async () => {
  // @ts-expect-error a plain script without types
  const {modelList} = await import('../../tools/credits.mjs');
  assert.equal(
    file('public/models/CREDITS.txt'),
    modelList(md),
    'run: node tools/credits.mjs',
  );
});
