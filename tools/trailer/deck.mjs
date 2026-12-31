// Makes the presentation from frames of the recorded clips.  Usage: node tools/trailer/deck.mjs <clips dir> <out.pdf> [folder for page previews]
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {launch} from '../../tests/e2e/browser.mjs';
const [clips, out, pages] = process.argv.slice(2),
  dir = mkdtempSync(join(tmpdir(), 'deck-'));
const STILLS = {
  menu: ['menu', 6],
  handover: ['handover', 2.3],
  arr2: ['arr2', 4.5],
  bike: ['bike', 0.5],
  arr3: ['arr3', 2],
  parking: ['parking', 2],
  jet: ['jet_laser', 1.2],
  danae: ['danae', 2],
  nikos: ['nikos', 3.4],
  isle: ['isle', 5],
  chora: ['chora', 2.2],
  titan: ['titan_low', 2.6],
  hall: ['hall', 0.8],
  jetside: ['jet_side', 1.6],
  town: ['van_town', 0.6],
  crate: ['crate', 4],
  coupe: ['coupe', 1.4],
  spire: ['spire', 3.4],
  wheel: ['wheel_beam', 2],
};
for (const [n, [c, t]] of Object.entries(STILLS))
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-ss',
    String(t),
    '-i',
    `${clips}/${c}.mp4`,
    '-frames:v',
    '1',
    '-q:v',
    '2',
    '-update',
    '1',
    `${dir}/${n}.jpg`,
  ]);
const b = await launch(),
  {page} = await b.player('/licenses.txt', {
    viewport: {width: 1920, height: 1080},
  }),
  base = new URL(page.url()).origin;
await page.route('**/tools/trailer/s/*', r =>
  r.fulfill({
    body: readFileSync(join(dir, r.request().url().split('/').pop())),
    contentType: 'image/jpeg',
  }),
);
await page.goto(`${base}/tools/trailer/deck.html`);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
const over = await page.evaluate(() =>
  [...document.querySelectorAll('section')].flatMap((s, i) => {
    const r = s.getBoundingClientRect();
    return [...s.querySelectorAll('h1,h2,h3,p,li,td,img:not(.bg)')]
      .filter(e => {
        const q = e.getBoundingClientRect();
        return (
          q.bottom > r.bottom - 30 ||
          q.right > r.right - 30 ||
          q.top < r.top + 20
        );
      })
      .map(e => `page ${i + 1}: ${e.tagName} ${e.textContent.slice(0, 40)}`);
  }),
);
console.log(over.join('\n') || 'nothing runs off a page');
await page.pdf({
  path: out,
  width: '1920px',
  height: '1080px',
  printBackground: true,
  preferCSSPageSize: true,
  tagged: true,
});
if (pages)
  for (const [i, s] of (await page.$$('section')).entries())
    await s.screenshot({
      path: `${pages}/p${String(i + 1).padStart(2, '0')}.jpg`,
      type: 'jpeg',
      quality: 80,
    });
await b.close();
process.exit(0);
