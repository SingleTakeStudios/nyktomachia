// The full map: zoom at the pointer, drag, waypoints when zoomed in, street names on the map and beside the radar. In every region.
// Usage: node tests/e2e/map.mjs [folder for pictures] [regions]
import {few, launch} from './browser.mjs';
const out = process.argv[2],
  b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const run = async (region, language) => {
  const {page, errors} = await b.player(`/?region=${region}`, {
      viewport: {width: 1400, height: 900},
      settings: {quality: 'low', language},
    }),
    say = (n, ok, more) => check(`${region}: ${n}`, ok, more),
    shot = async n => {
      if (out)
        await page.screenshot({
          path: `${out}/map-${region}-${n}.jpg`,
          type: 'jpeg',
          quality: 85,
        });
    };
  await page.waitForSelector('#s-main.on', {timeout: 60000});
  await page.evaluate(async () => {
    const M = await import('/src/story/missions.ts');
    window.__start(
      'danae',
      M.practice(
        {
          island: 5,
          athens: 15,
          thessaloniki: 21,
          serres: 27,
          xanthi: 33,
          istanbul: 39,
          moscow: 45,
          tbilisi: 53,
          dubai: 54,
          mumbai: 60,
          shanghai: 63,
          tokyo: 69,
          sydney: 75,
          antarctica: 78,
          rio: 79,
          sanfrancisco: 82,
          newyork: 85,
          london: 91,
          paris: 94,
          capetown: 100,
          nairobi: 103,
          cairo: 106,
          athens2: 111,
          harbour: 112,
          factory: 115,
          capital: 118,
          home: 121,
        }[new URLSearchParams(location.search).get('region')],
        'danae',
      ),
      true,
    );
  });
  await page.waitForTimeout(400);
  await page.evaluate(async () => {
    const g = window.__game;
    for (let i = 0; i < 10; i++) {
      if (g.cinematic) g.scenes.skip();
      await new Promise(r => setTimeout(r, 150));
    }
  }); // some places open with a scene
  const hud = await page.evaluate(async () => {
    const g = window.__game,
      all = g.hud.map.streets,
      s = all.find(q => q.pts.length >= 4),
      x = (s.pts[0] + s.pts[2]) / 2,
      z = (s.pts[1] + s.pts[3]) / 2;
    g.placeCouple(x, z, 0);
    for (
      let i = 0;
      i < 50 &&
      ![s.el, s.en].includes(document.querySelector('#street').textContent);
      i++
    )
      await new Promise(r => setTimeout(r, 200));
    return [
      document.querySelector('#street').textContent,
      s.el,
      s.en,
      all.length,
      new Set(all.map(q => q.el)).size,
    ];
  });
  say(
    'the street is named beside the radar',
    hud[language === 'el' ? 1 : 2] === hud[0],
    hud.join(', '),
  );
  await shot('hud');
  await page.keyboard.press('KeyM');
  await page.waitForSelector('#s-map.on');
  await page.waitForTimeout(200);
  await shot('1');
  const box = await page.locator('#bigmap').boundingBox(),
    view = () => page.evaluate(() => ({...window.__game.hud.map.view})),
    way = () => page.evaluate(() => window.__game.hud.map.waypoint),
    at = (u, w) => [box.x + box.width * u, box.y + box.height * w];
  const spot = async (u, w) => {
      const v = await view();
      return [v.x + ((u - 0.5) * 1024) / v.s, v.y + ((w - 0.5) * 1024) / v.s];
    },
    near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;
  await page.mouse.move(...at(0.6, 0.55));
  const p0 = await spot(0.6, 0.55);
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel(0, -100);
    await page.waitForTimeout(60);
  }
  const v1 = await view(),
    p1 = await spot(0.6, 0.55);
  say(
    'the wheel zooms in, and the place under the pointer stays',
    v1.s > 2.5 && near(p0, p1, 0.5),
    JSON.stringify(v1),
  );
  await shot('2');
  await page.mouse.down();
  await page.mouse.move(...at(0.5, 0.45), {steps: 6});
  await page.mouse.up();
  await page.waitForTimeout(80);
  const p2 = await spot(0.5, 0.45);
  say(
    'dragging moves the map and sets no waypoint',
    near(p0, p2, 1.5) && !(await way()),
    JSON.stringify([p0, p2]),
  );
  const want = await spot(0.4, 0.4);
  await page.mouse.click(...at(0.4, 0.4));
  const w = await way(),
    half = await page.evaluate(
      async () => (await import('/src/config.ts')).HALF_WORLD,
    ),
    px = w && w.map(q => ((q + half) / (half * 2)) * 1024);
  say(
    'a click sets the waypoint where it points',
    !!px && near(px, want, 0.6),
    JSON.stringify([px, want]),
  );
  await page.mouse.click(...at(0.4, 0.4));
  say('and a second click clears it', !(await way()));
  await page.click('[data-act=zoomin]');
  await page.click('[data-act=zoomin]');
  await page.keyboard.press('Equal');
  await page.waitForTimeout(150);
  const v3 = await view();
  say('buttons and keys zoom too', v3.s > v1.s * 3, v3.s.toFixed(1));
  await shot('3');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(80);
  say('the arrows move the map', (await view()).x > v3.x);
  const ms = await page.evaluate(() => {
    const m = window.__game.hud.map;
    let worst = 0;
    for (const s of [1.6, 2.7, 4.6, 9, 16]) {
      m.view.s = s;
      m.drawFull();
      const t = performance.now();
      for (let i = 0; i < 5; i++) m.drawFull();
      m.full.getImageData(0, 0, 1, 1);
      worst = Math.max(worst, (performance.now() - t) / 5);
    }
    return worst;
  });
  say('it draws quickly at every size', ms < 60, `${ms.toFixed(0)} ms`);
  await page.mouse.move(...at(0.2, 0.2));
  for (let i = 0; i < 25; i++) await page.mouse.wheel(0, 400);
  await page.waitForTimeout(150);
  const v4 = await view();
  say(
    'zooming all the way out shows the whole map again',
    v4.s === 1 && Math.abs(v4.x - 512) < 0.01 && Math.abs(v4.y - 512) < 0.01,
    JSON.stringify(v4),
  );
  await page.keyboard.press('KeyM');
  say('M closes it', !(await page.isVisible('#s-map')));
  if (errors.length) {
    bad++;
    console.log(region, [...new Set(errors)].slice(0, 4).join('\n'));
  }
};
const only = process.argv.slice(3);
await few(
  [
    ['island', 'en'],
    ['athens', 'el'],
    ['thessaloniki', 'en'],
    ['serres', 'el'],
    ['xanthi', 'en'],
    ['istanbul', 'el'],
    ['moscow', 'en'],
    ['tbilisi', 'el'],
    ['dubai', 'en'],
    ['mumbai', 'el'],
    ['shanghai', 'en'],
    ['tokyo', 'el'],
    ['sydney', 'en'],
    ['antarctica', 'el'],
    ['rio', 'en'],
    ['sanfrancisco', 'el'],
    ['newyork', 'en'],
    ['london', 'el'],
    ['paris', 'en'],
    ['capetown', 'el'],
    ['nairobi', 'en'],
    ['cairo', 'el'],
    ['athens2', 'en'],
    ['harbour', 'el'],
    ['factory', 'en'],
    ['capital', 'el'],
    ['home', 'en'],
  ]
    .filter(([r]) => !only.length || only.includes(r))
    .map(
      ([r, l]) =>
        () =>
          run(r, l).catch(e => {
            bad++;
            console.log('ERR', r, String(e).slice(0, 600));
          }),
    ),
);
await b.close();
process.exit(bad ? 1 : 0);
