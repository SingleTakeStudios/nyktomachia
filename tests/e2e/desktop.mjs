// The packaged desktop app: starts without the internet, plays, flies to another city, and still has the save after a restart.  Usage: node desktop.mjs, after `npm run desktop`. Set SHOTS to a folder for pictures.
import {_electron} from 'playwright-core';
import {existsSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pretendLock} from './browser.mjs';

const out = fileURLToPath(
    new URL(
      `../../desktop/out/Nyktomachia-${process.platform}-${process.arch}/`,
      import.meta.url,
    ),
  ),
  executablePath = join(
    out,
    {
      darwin: 'Nyktomachia.app/Contents/MacOS/Nyktomachia',
      win32: 'Nyktomachia.exe',
      linux: 'Nyktomachia',
    }[process.platform],
  );
if (!existsSync(executablePath)) {
  console.log('No app yet: npm run desktop');
  process.exit(1);
}
const data = mkdtempSync(join(tmpdir(), 'nykto-test-')),
  errors = [];
let bad = 0;
const check = (name, ok, more = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${more}`);
  if (!ok) bad++;
};
/** Starts the app with an empty profile of its own and waits for the menu. */
async function open() {
  const app = await _electron.launch({
      executablePath,
      args: [`--user-data-dir=${data}`, '--mute-audio'],
      timeout: 30000,
    }),
    page = await app.firstWindow();
  await app.context().addInitScript(pretendLock);
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => {
    if (m.type() === 'error' || /unavailable/.test(m.text()))
      errors.push(m.text());
  });
  await page.goto('game://nyktomachia/index.html?test');
  return {app, page};
}
const menu = page => page.waitForSelector('#s-main.on', {timeout: 60000}),
  playing = page =>
    page.waitForFunction(
      () =>
        window.__game &&
        !document.querySelector('.screen.on') &&
        window.__game.time > 1,
      null,
      {timeout: 60000},
    ),
  shot = (page, n) =>
    process.env.SHOTS &&
    page.screenshot({path: join(process.env.SHOTS, `desktop-${n}.png`)});
try {
  let {app, page} = await open();
  await menu(page);
  await shot(page, 'menu');
  check('the menu appears', true);
  check(
    'the internet is out of reach',
    await page.evaluate(() =>
      fetch('https://example.com', {mode: 'no-cors'}).then(
        () => false,
        () => true,
      ),
    ),
  );
  check(
    'a voice, a map and a model come from the app',
    await page.evaluate(
      async () =>
        (
          await Promise.all(
            [
              'audio/voice/a1_irini.irini.mp3',
              'audio/music/menu.mp3',
              'maps/athens.map',
            ].map(f =>
              fetch(f).then(
                async r => r.ok && (await r.arrayBuffer()).byteLength > 1000,
              ),
            ),
          )
        ).filter(Boolean).length === 3,
    ),
  );
  check(
    'nothing outside the game can be read',
    await page.evaluate(async () =>
      (
        await Promise.all(
          ['../package.json', '%2e%2e/package.json', '..%2f..%2fmain.mjs'].map(
            f =>
              fetch(f).then(
                r => r.ok,
                () => false,
              ),
          ),
        )
      ).every(ok => !ok),
    ),
  );
  errors.length = 0; // the two checks above are refused on purpose
  await page.evaluate(() => {
    window.__start('nikos', null);
    window.__game.scenes.skip?.();
  });
  await page.waitForFunction(() => window.__game.time > 2, null, {
    timeout: 30000,
  });
  check('a game runs', true);
  await page.evaluate(() => {
    window.__game.story = 20;
    window.__game.cash = 777;
    window.__game.save();
  });
  const keep = () =>
    page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('nyktomachia.save'));
      return [s.hero, s.cash];
    });
  check('it is saved', String(await keep()) === 'nikos,777');
  await app.close();
  ({app, page} = await open());
  await menu(page);
  check(
    'the save is there after a restart',
    String(await keep()) === 'nikos,777',
    String(await keep()),
  );
  await page.goto('game://nyktomachia/index.html?test&region=cairo');
  await menu(page);
  check(
    'another city loads',
    await page.evaluate(() => window.__game.world.roads.edges.length > 500),
  );
  await shot(page, 'cairo');
  check(
    'no errors',
    !errors.length,
    [...new Set(errors)].slice(0, 3).join('\n'),
  );
  await app.close();
} catch (e) {
  check(
    'the app works',
    false,
    String(e).slice(0, 600) + '\n' + errors.slice(0, 3).join('\n'),
  );
}
rmSync(data, {recursive: true, force: true});
process.exit(bad ? 1 : 0);
