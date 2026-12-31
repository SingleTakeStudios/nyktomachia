// Their world: down by parachute, no aircraft, no way to the Earth and nobody on the phone until the peace is signed. After that they own two aircraft.  Usage: node planet.mjs
import {launch} from './browser.mjs';

const b = await launch();
let bad = 0;
const check = (what, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', what, ok ? '' : more);
};
const open = async region => {
  const p = await b.player(`/?region=${region}`, {
    settings: {quality: 'low', language: 'en'},
  });
  await p.page.waitForSelector('#s-main.on', {timeout: 60000});
  return p;
};
const begin = (page, story) =>
  page.evaluate(async n => {
    const M = await import('/src/story/missions.ts');
    window.__start('nikos', M.practice(n, 'nikos'), true);
    await new Promise(r => setTimeout(r, 400));
  }, story);
const menu = page =>
  page.evaluate(() => {
    window.__ui.show('pause');
    const fly = document.querySelector('#pause-nav [data-act=fly]');
    window.__ui.show('world');
    const w = window.__ui.globe,
      why = id => {
        w.choose(id);
        return [
          w.barred(w.pick),
          document.getElementById('stop-go').textContent,
        ];
      },
      r = {
        fly: fly?.textContent ?? null,
        off: fly?.disabled ?? null,
        earth: why('athens'),
        near: why('factory'),
      };
    window.__ui.show(null);
    return r;
  });
const run = (page, s) =>
  page.evaluate(s => {
    const g = window.__game,
      up = Object.getPrototypeOf(g).update.bind(g);
    for (let i = 0; i < s * 30; i++) up(1 / 30);
  }, s);

const falling = async () => {
  const {page, close} = await open('harbour');
  await begin(page, 112);
  const a = await page.evaluate(() => {
    const g = window.__game,
      p = g.player;
    return {
      step: g.missions.current?.do,
      canopy: p.canopy && g.partner.canopy,
      up: p.pos.y - g.world.height(p.pos.x, p.pos.z),
      jet: !!g.vehicles.byTag('jet'),
    };
  });
  check(
    'they arrive in the air, without a jet',
    a.step === 'drop' && a.canopy && a.up > 600 && !a.jet,
    JSON.stringify(a),
  );
  const during = await menu(page);
  check(
    'no aircraft in the pause menu',
    during.fly === null,
    JSON.stringify(during),
  );
  let s = 0,
    c;
  do {
    await run(page, 4);
    s += 4;
    c = await page.evaluate(() => {
      const g = window.__game,
        p = g.player;
      return {
        step: g.missions.current?.do,
        scene: g.cinematic,
        canopy: p.canopy,
        high: p.pos.y - g.world.height(p.pos.x, p.pos.z),
      };
    });
  } while (c.step === 'drop' && s < 90);
  check(
    'they come down by parachute, and Ome is waiting',
    c.step === 'scene' && c.scene && !c.canopy,
    `${s} s ${JSON.stringify(c)}`,
  );
  const said = await page.evaluate(async () => {
    const M = await import('/src/story/missions.ts'),
      L = (await import('/src/story/lines.json')).default,
      home = new Set(['prof', 'dora', 'sgt', 'radio', 'envoy']),
      out = [];
    for (const m of M.ALL_MISSIONS.filter(m => /^[qzo]\d/.test(m.id)))
      for (const q of m.steps) {
        if (
          q.do === 'airstrike' ||
          (q.do === 'scene' &&
            ['departure', 'landing', 'lift', 'launch', 'shipfall'].includes(
              q.id,
            )) ||
          q.tag === 'jet'
        )
          out.push(`${m.id}: ${q.do}`);
        for (const l of Array.isArray(q.lines)
          ? q.lines
          : Object.values(q.lines ?? {}))
          if (home.has(L[l][0])) out.push(`${m.id}: ${l}`);
      }
    return out;
  });
  check(
    'no mission there flies a jet or hears from the team',
    !said.length,
    said.join(),
  );
  await close();
};
const between = async () => {
  const {page, close} = await open('harbour');
  await begin(page, 113);
  const r = await menu(page);
  check(
    'between missions there is still no aircraft',
    r.fly === null,
    JSON.stringify(r),
  );
  check(
    'nobody gets to the Earth',
    /no way off/.test(r.earth[0]),
    r.earth.join(),
  );
  await close();
};
const after = async () => {
  const {page, close} = await open('capital');
  await begin(page, 122);
  const r = await menu(page);
  check(
    'after the peace the flyer is there',
    r.fly === 'Take the flyer' && !r.off,
    JSON.stringify(r),
  );
  check(
    'and the Earth is one flight away',
    r.earth[0] === '' && /Fly to/.test(r.earth[1]),
    r.earth.join(),
  );
  await page.evaluate(() => window.__ui.show('pause'));
  await page.click('#pause-nav [data-act=fly]');
  await page.waitForTimeout(400);
  const scene = await page.evaluate(() => {
    const g = window.__game,
      c = g.cinematic;
    g.scenes.skip();
    return c;
  });
  await page.waitForTimeout(400);
  await run(page, 5);
  const f = await page.evaluate(() => {
    const g = window.__game,
      j = g.vehicles.byTag('jet');
    return {
      on: g.air.flying,
      model: j?.spec.model,
      up: j && j.s.y - g.world.height(j.s.x, j.s.z),
      speed: j?.flight.speed,
    };
  });
  check(
    'it takes off, and flies',
    scene && f.on && f.model === 'flyer' && f.up > 30 && f.speed > 40,
    JSON.stringify({scene, ...f}),
  );
  if (process.argv[2]) {
    await page.waitForTimeout(600);
    await page.screenshot({
      path: `${process.argv[2]}/flyer.jpg`,
      type: 'jpeg',
      quality: 80,
    });
  }
  await close();
};
for (const job of [falling, between, after]) {
  try {
    await job();
  } catch (e) {
    bad++;
    console.log('FAIL', job.name, String(e).slice(0, 400));
  }
}
await b.close();
process.exit(bad ? 1 : 0);
