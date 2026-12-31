// Real keyboard and mouse events against the production build (run `npm run build` first). Also reports frame rate.
import {chromium} from 'playwright-core';
import {preview} from 'vite';
import {pretendLock} from './browser.mjs';
const out = process.argv[2],
  server = await preview({preview: {port: 0}, logLevel: 'silent'}),
  base = server.resolvedUrls.local[0];
const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--use-angle=metal',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--mute-audio',
    ],
  }),
  page = await b.newPage({viewport: {width: 1600, height: 900}}),
  errors = [];
let bad = 0;
await page.addInitScript(pretendLock);
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('response', r => {
  if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
});
const check = (n, ok, x = '') => {
    if (!ok) bad++;
    console.log(ok ? 'PASS' : 'FAIL', n, x);
  },
  G = f => page.evaluate(f),
  shot = async n => {
    if (out) await page.screenshot({path: `${out}/c_${n}.png`});
  };
const fps = () =>
  G(
    () =>
      new Promise(r => {
        const d = [];
        let l = performance.now(),
          t0 = l;
        const f = t => {
          d.push(t - l);
          l = t;
          if (t - t0 < 3000) requestAnimationFrame(f);
          else {
            d.sort((a, b) => a - b);
            r(
              `${Math.round(1000 / (d.reduce((a, b) => a + b) / d.length))} fps, 95th percentile frame ${d[Math.floor(d.length * 0.95)].toFixed(1)} ms`,
            );
          }
        };
        requestAnimationFrame(f);
      }),
  );
const t = Date.now();
await page.goto(base + '?test');
await page.waitForSelector('#s-main.on', {timeout: 45000});
console.log('menu after', Date.now() - t, 'ms');
await page.waitForTimeout(1300);
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
check('keyboard opens New game', await page.isVisible('#s-hero'));
await page.click('[data-hero=danae]');
await page.waitForTimeout(1500);
check(
  'a new game opens with the intro',
  await G(() => window.__game.scenes.inSpace),
);
await page.keyboard.press('KeyE');
await page.waitForTimeout(600);
check('E skips it', await G(() => !window.__game.cinematic));
const pos = () =>
  G(() => {
    const p = window.__game.player.pos;
    return [p.x, p.z];
  });
let a = await pos();
await page.keyboard.down('KeyW');
await page.keyboard.down('ShiftLeft');
await page.waitForTimeout(1200);
await page.keyboard.up('KeyW');
await page.keyboard.up('ShiftLeft');
let c = await pos();
check('W + Shift runs', Math.hypot(c[0] - a[0], c[1] - a[1]) > 4);
await G(() => {
  const g = window.__game,
    v = g.vehicles.byTag('van');
  g.player.teleport(v.s.x + 2.2, v.s.z);
});
await page.waitForTimeout(150);
await page.keyboard.press('KeyE');
await page.waitForTimeout(400);
check('E enters the van', await G(() => !!window.__game.player.vehicle));
await page.keyboard.down('KeyW');
await page.waitForTimeout(1500);
check('W drives', await G(() => window.__game.player.vehicle?.speed > 5));
await page.keyboard.down('ShiftLeft');
await page.waitForTimeout(700);
check(
  'Shift burns nitro',
  await G(() => {
    const n = window.__game.player.vehicle.nitro;
    return n.on;
  }),
  await G(() => Math.round(window.__game.player.vehicle.speed * 3.6) + ' km/h'),
);
await page.keyboard.up('ShiftLeft');
await page.keyboard.up('KeyW');
const seat = () =>
  G(() => {
    const g = window.__game,
      v = g.player.vehicle;
    return [g.cam.firstPerson, g.camera.position.distanceTo(v.root.position)];
  });
await page.mouse.move(800, 450);
await page.mouse.down({button: 'right'});
await page.waitForTimeout(500);
let e = await seat();
check(
  'right mouse in a vehicle is first person',
  e[0] && e[1] < 3.5,
  e[1].toFixed(1) + ' m',
);
await page.mouse.up({button: 'right'});
await page.waitForTimeout(900);
e = await seat();
check(
  'letting go returns to the chase view',
  !e[0] && e[1] > 4,
  e[1].toFixed(1) + ' m',
);
await page.keyboard.press('KeyM');
await page.waitForTimeout(250);
check('M opens the map', await page.isVisible('#s-map'));
await page.keyboard.press('Escape');
await page.waitForTimeout(250);
const playing = async () => {
  const t0 = await G(() => window.__game.time);
  await page.waitForTimeout(400);
  return (
    !(await G(() => window.__ui.open)) &&
    (await G(() => window.__game.time)) > t0
  );
};
check('Escape closes it and the game goes on', await playing());
for (const k of ['Escape', 'KeyP'])
  for (const j of ['Escape', 'KeyP']) {
    await page.keyboard.press(k);
    await page.waitForTimeout(250);
    const on = await page.isVisible('#s-pause');
    await page.keyboard.press(j);
    check(`${k} pauses, ${j} continues`, on && (await playing()));
  }
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
await page.click('#s-pause [data-act=map]');
await page.keyboard.press('Escape');
check('map opened from pause: Escape continues', await playing());
await page.keyboard.press('KeyM');
await page.waitForTimeout(200);
await page.keyboard.press('KeyM');
check('M closes the map', await playing());
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
await page.click('#s-pause [data-act=settings]');
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
check(
  'Escape in settings goes back to pause',
  await page.isVisible('#s-pause'),
);
await page.keyboard.press('Escape');
check('and once more continues', await playing());
await page.waitForTimeout(1500);
check('the mouse is caught again', await G(() => window.__input.locked));
await G(() => {
  window.pad = Array.from({length: 17}, () => ({pressed: false, value: 0}));
  navigator.getGamepads = () => [
    {
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: window.pad,
    },
  ];
});
const tap = async i => {
  await G(`window.pad[${i}] = { pressed: true, value: 1 }`);
  await page.waitForTimeout(500);
  await G(`window.pad[${i}] = { pressed: false, value: 0 }`);
  await page.waitForTimeout(100);
};
await tap(9);
check('gamepad Start pauses', await page.isVisible('#s-pause'));
await tap(9);
check('and continues', await playing());
await tap(8);
check('gamepad map opens', await page.isVisible('#s-map'));
await tap(8);
check('and closes', await playing());
await G(() => {
  navigator.getGamepads = () => [];
});
await G(() => {
  window.__start('danae', {
    v: 2,
    hero: 'danae',
    mission: 4,
    x: 320,
    z: 2461,
    hour: 13,
    cash: 9,
    health: 100,
    armor: 60,
    ammo: {rifle: 200},
    weapons: ['pistol', 'rifle'],
    grenades: 4,
    upgrades: {},
    visited: ['hq'],
    stats: {},
    savedAt: 1,
  });
  const g = window.__game;
  g.cam.yaw = 0;
  g.cam.pitch = -0.03;
  g.aliens.spawn('brute', 320, 2490);
});
await page.waitForTimeout(400);
await shot('idle');
await page.mouse.move(800, 450);
await page.mouse.down({button: 'right'});
await page.waitForTimeout(500);
const y0 = await G(() => window.__game.cam.yaw);
await page.mouse.down();
await page.waitForTimeout(350);
await shot('aim');
await page.waitForTimeout(500);
await page.mouse.up();
await page.mouse.move(900, 450, {steps: 5});
await page.waitForTimeout(100);
check('right mouse aims', await G(() => window.__game.player.aiming));
check(
  'left mouse fires',
  await G(() => window.__game.arsenal.loaded.rifle < 36),
  await G(() => window.__game.arsenal.loaded.rifle),
);
check(
  'mouse looks',
  Math.abs((await G(() => window.__game.cam.yaw)) - y0) > 0.03,
);
await page.mouse.up({button: 'right'});
await page.keyboard.press('KeyR');
await page.waitForTimeout(100);
check('R reloads', await G(() => window.__game.arsenal.reloading > 0));
await page.keyboard.press('KeyG');
await page.waitForTimeout(100);
check(
  'G throws a grenade',
  await G(() => window.__game.arsenal.grenades === 3),
);
await page.keyboard.press('Tab');
await page.waitForTimeout(100);
check('Tab swaps heroes', await G(() => window.__game.player.id === 'nikos'));
await G(() => {
  const g = window.__game;
  for (const [k, x] of [
    ['grunt', 305],
    ['grunt', 312],
    ['drone', 318],
    ['walker', 326],
    ['grunt', 334],
    ['brute', 340],
  ])
    g.aliens.spawn(k, x, 2500);
  g.player.health = 1e4;
});
console.log('city fight, high quality, 1600x900:', await fps());
check(
  'no page errors',
  !errors.length,
  [...new Set(errors)].slice(0, 4).join(' | '),
);
await b.close();
await server.close();
process.exit(bad ? 1 : 0);
