// The map of the world: what is locked, why, and quick travel in both directions with everything the couple own.
// Usage: node tests/e2e/world.mjs [folder for pictures]
import {launch} from './browser.mjs';
const out = process.argv[2],
  b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const {page, errors} = await b.player('/?region=xanthi', {
    viewport: {width: 1280, height: 800},
    settings: {quality: 'low', language: 'en'},
  }),
  shot = async n => {
    if (out)
      await page.screenshot({
        path: `${out}/world-${n}.jpg`,
        type: 'jpeg',
        quality: 88,
      });
  };
const ready = () =>
    page.waitForSelector('#s-main.on', {timeout: 60000, state: 'attached'}),
  pick = async id => {
    await page.click(`#stops [data-id=${id}]`);
    return page.evaluate(() => [
      document.querySelector('#stop-go').disabled,
      document.querySelector('#stop-why').textContent,
    ]);
  };
const open = async () => {
  await page.keyboard.press('KeyM');
  await page.waitForSelector('#s-map.on');
  await page.click('[data-act=world]');
  await page.waitForSelector('#s-world.on');
  await page.waitForTimeout(500);
};
await ready();
await page.evaluate(async () => {
  const M = await import('/src/story/missions.ts');
  window.__start('nikos', {...M.practice(38, 'nikos'), cash: 5555});
  const g = window.__game;
  g.aliens.patrols = false;
  g.encounters.next = Infinity;
  if (g.air.flying) {
    g.player.leaveSeat();
    g.partner.leaveSeat();
    g.vehicles.remove(g.vehicles.byTag('jet'));
    g.missions.hold = false;
    g.placeCouple(107, -265, 0);
  }
});
await page.waitForTimeout(700);
await open();
await shot('1');
check(
  'it lists the whole route, and the seventeen other fronts',
  (await page.locator('#stops button').count()) === 25 + 17,
);
const lock = await pick('istanbul');
check(
  'Istanbul is locked while its door ship flies',
  lock[0] && /still shut/.test(lock[1]),
  lock.join(),
);
const later = await pick('tbilisi');
check(
  'Tbilisi is locked too',
  later[0] && /still shut/.test(later[1]),
  later.join(),
);
for (const id of ['antarctica', 'cairo', 'harbour', 'athens']) {
  await pick(id);
  await page.waitForTimeout(200);
  await shot(id);
}
await page.evaluate(() => {
  const c = document.querySelector('#worldmap');
  for (let i = 0; i < 12; i++)
    c.dispatchEvent(
      new WheelEvent('wheel', {deltaY: 160, clientX: 300, clientY: 350}),
    );
});
await page.waitForTimeout(300);
await shot('whole');
const here = await pick('xanthi');
check(
  'nobody flies to where they are',
  here[0] && /You are here/.test(here[1]),
  here.join(),
);
await page.evaluate(() => {
  window.__game.stats.down_xanthi_east = 1;
});
const free = await pick('istanbul');
check('it opens once the ship is down', !free[0] && !free[1], free.join());
await page.evaluate(() => {
  window.__game.missions.active = true;
});
const busy = await pick('istanbul');
check('not in the middle of a mission', busy[0] && !!busy[1], busy.join());
await page.evaluate(() => {
  window.__game.missions.active = false;
});
const go = async (id, name) => {
  const r = await pick(id);
  check(`${name} can be picked`, !r[0], r.join());
  await Promise.all([
    page.waitForEvent('load', {timeout: 60000}),
    page.click('#stop-go'),
  ]);
  await page.waitForSelector('#s-journey.on', {timeout: 60000});
  await page.waitForTimeout(500);
  const way = await page.evaluate(() =>
    ['#jr-from', '#jr-to', '#jr-far', '#jr-tip', '#jr-craft'].map(q =>
      q === '#jr-craft'
        ? document.querySelector(q).getAnimations().length +
          Number(!document.querySelector('#jr-trail').children.length)
        : document.querySelector(q).textContent,
    ),
  );
  check(
    `the way to ${name} is shown, with a tip`,
    way[1] === name &&
      way[0] &&
      / km by air/.test(way[2]) &&
      way[3].length > 20 &&
      way[4] === 1,
    way.join(' | '),
  );
  await page.waitForFunction(() => window.__game?.air?.flying, null, {
    timeout: 60000,
  });
  await page.waitForTimeout(600);
  return page.evaluate(async () => {
    const {REGION} = await import('/src/config.ts'),
      g = window.__game;
    return {
      region: REGION,
      cash: g.cash,
      story: g.story,
      trial: g.trial,
      both: g.player.vehicle === g.partner.vehicle,
      hero: g.player.id,
    };
  });
};
const a = await go('istanbul', 'Istanbul');
check(
  'one flight to Istanbul',
  a.region === 'istanbul' &&
    a.cash >= 5555 &&
    a.both &&
    a.hero === 'nikos' &&
    a.story === 38,
  JSON.stringify(a),
);
await page.evaluate(() => {
  const g = window.__game;
  g.input.locked = true;
});
await open();
await shot('2');
const c = await go('athens', 'Athens');
check(
  'and back over three cities to Athens',
  c.region === 'athens' && c.cash === a.cash && c.story === 38 && c.both,
  JSON.stringify(c),
);
await open();
await shot('3');
const again = await pick('istanbul');
check('Istanbul stays open', !again[0], again.join());
if (errors.filter(e => !/voice\//.test(e)).length) {
  bad++;
  console.log([...new Set(errors)].slice(0, 4).join('\n'));
}
await b.close();
process.exit(bad ? 1 : 0);
