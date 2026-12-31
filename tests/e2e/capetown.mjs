// Cape Town: nothing with wings can use them, and only Thandi's kites still hold some wind.
// Usage: node tests/e2e/capetown.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=capetown', {
    viewport: {width: 320, height: 180},
    settings: {quality: 'low', language: 'el'},
  });
  await p.page.waitForSelector('#s-main.on', {timeout: 60000});
  await p.page.evaluate(() => {
    window.begin = async (story, trial = true) => {
      const M = await import('/src/story/missions.ts');
      window.__start('danae', M.practice(story, 'danae'), trial);
      const g = window.__game,
        step = Object.getPrototypeOf(g).update.bind(g);
      g.update = () => {};
      g.encounters.next = Infinity;
      return async (s, until = () => false) => {
        let n = 0;
        for (; n < s * 30; n++) {
          if (g.cinematic) g.scenes.skip();
          window.__input.enabled = true;
          step(1 / 30);
          if (until()) break;
          if (n % 60 === 0) await new Promise(r => setTimeout(r));
        }
        return n / 30;
      };
    };
    window.jump = f => {
      const m = window.__game.missions;
      if (!m.active) m.begin();
      m.step = m.mission.steps.findIndex(f) - 1;
      m.next();
    };
  });
  return p;
};
const parts = {
  async calm() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(99),
        g = window.__game,
        c = g.calm,
        out = {},
        home = g.missions.update;
      g.missions.update = () => {};
      await run(2);
      g.aliens.clear();
      out.on = c.on;
      const {KITES} = await import('/src/world/capetown/layout.ts'),
        k = KITES[0];
      const jet = g.vehicles.spawn(
        'jet',
        g.player.pos.x + 60,
        g.player.pos.z,
        0,
        'jet',
      );
      await run(0.5);
      g.player.teleport(jet.s.x + 4, jet.s.z, 0);
      g.input.press?.('use');
      out.jet = g.player.vehicle === null;
      g.vehicles.remove(jet);
      g.placeCouple(k[0], k[1], 0);
      await run(0.5);
      g.cam.yaw = 0.8;
      const y = g.player.pos.y,
        from = [g.player.pos.x, g.player.pos.z];
      out.took = c.launch();
      let top = 0;
      const wait = await run(60, () => {
        g.aliens.clear();
        g.cam.yaw = 0.8;
        top = Math.max(top, g.player.pos.y - y);
        return !c.aloft;
      });
      await run(1.5);
      out.flight = [
        Math.round(top),
        Math.round(
          Math.hypot(g.player.pos.x - from[0], g.player.pos.z - from[1]),
        ),
        +wait.toFixed(1),
        Math.round(g.player.health),
        g.player.grounded,
        Math.round(g.partner.pos.distanceTo(g.player.pos)),
        !g.world.collision.indoors(g.player.pos.x, g.player.pos.z),
      ];
      g.missions.index = 2;
      await run(1);
      out.back = c.on;
      return out;
    });
    check('the wind is gone', r.on && !r.back, JSON.stringify(r));
    check(
      'a kite throws them over the roofs',
      r.took && r.flight[0] > 60 && r.flight[0] < 140,
    );
    check(
      'they glide a long way and land well, together',
      r.flight[1] > 200 &&
        r.flight[3] >= 95 &&
        r.flight[4] &&
        r.flight[5] < 14 &&
        r.flight[6],
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(102),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [-300, -500, 0.8],
        [900, 900, 3.0],
        [1900, 100, -1.3],
        [-1900, -2000, 1.9],
      ]) {
        a.tour(x, z, yaw, 400);
        await run(9, () => {
          if (!a.jet) {
            lost++;
            return true;
          }
          g.cam.pitch = -1.1;
          g.cam.yaw = yaw;
          const j = g.player.vehicle;
          low = Math.min(low, j.s.y - g.world.height(j.s.x, j.s.z));
          return false;
        });
      }
      out.jet = [Math.round(low), lost];
      a.tour(150, -593, 0, 500);
      await run(0.5);
      i.hit.add('use');
      await run(0.1);
      i.hit.clear();
      await run(
        40,
        () =>
          !g.player.canopy &&
          !g.partner.canopy &&
          !g.air.flying &&
          g.player.pos.y - g.world.height(g.player.pos.x, g.player.pos.z) < 1,
      );
      const p = g.player.pos;
      out.land = [!g.world.collision.indoors(p.x, p.z), !g.player.down];
      return out;
    });
    check(
      'the jet clears the towers',
      r.jet[0] > 4 && !r.jet[1],
      JSON.stringify(r.jet),
    );
    check(
      'jumping out over the city ends well',
      r.land.every(Boolean),
      JSON.stringify(r.land),
    );
    return errors;
  },
};
const only = process.argv[2];
await few(
  Object.entries(parts)
    .filter(([n]) => !only || n === only)
    .map(([n, f]) => async () => {
      try {
        const e = (await f()).filter(
          x => !/voice\//.test(x) || process.env.VOICES,
        );
        if (e.length) {
          bad++;
          console.log(n, [...new Set(e)].slice(0, 4).join('\n'));
        }
      } catch (e) {
        bad++;
        console.log('ERR', n, String(e).slice(0, 700));
      }
    }),
);
await b.close();
process.exit(bad ? 1 : 0);
