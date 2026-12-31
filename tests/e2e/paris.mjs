// Paris: nobody can find the one they look for, and whoever searches comes a minute late.
// Usage: node tests/e2e/paris.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=paris', {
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
  async parted() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(94),
        g = window.__game,
        c = g.parted,
        out = {},
        home = g.missions.update;
      g.missions.update = () => {};
      await run(2);
      g.aliens.clear();
      const far = () =>
        Math.round(
          Math.hypot(
            g.player.pos.x - g.partner.pos.x,
            g.player.pos.z - g.partner.pos.z,
          ),
        );
      out.on = [c.on, c.apart, far()];
      const s = {...c.spot};
      g.player.teleport(s.x + 40, s.z, 0);
      await run(1.5);
      out.missed = [
        far(),
        Math.round(Math.hypot(c.spot.x - s.x, c.spot.z - s.z)),
      ];
      g.player.health = 30;
      g.swapHero();
      out.whistle = [Math.round(g.player.health)];
      g.swapHero();
      out.whistle.push(Math.round(g.player.health));
      const id = g.player.id,
        was = [g.player.pos.x, g.player.pos.z];
      c.turn(1645, -41, 0.6);
      await run(1.5);
      out.turn = [
        g.player.id !== id,
        Math.round(Math.hypot(g.player.pos.x - 1645, g.player.pos.z + 41)),
        Math.round(
          Math.hypot(g.partner.pos.x - was[0], g.partner.pos.z - was[1]),
        ),
        far(),
      ];
      g.aliens.clear();
      c.join();
      await run(3);
      out.joined = [c.on, c.apart];
      g.placeCouple(-1871, 189, 0);
      await run(2);
      out.near = far();
      g.flags.clear();
      g.missions.index = 5;
      await run(1);
      out.later = c.on;
      return out;
    });
    check(
      'the two are far apart',
      r.on[0] && r.on[1] && r.on[2] > 130,
      JSON.stringify(r),
    );
    check(
      'whoever goes looking has just missed them',
      r.missed[0] > 130 && r.missed[1] > 100,
    );
    check('a whistle helps, once', r.whistle[0] === 75 && r.whistle[1] === 75);
    check(
      'the story goes on with the other one',
      r.turn[0] && r.turn[1] < 5 && r.turn[3] > 130,
    );
    check(
      'they meet again and stay together',
      !r.joined[0] && r.near < 8 && !r.later,
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(99),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [-1500, 900, 2.4],
        [1700, 600, -0.5],
        [100, -300, 1.2],
        [-1800, -1200, 0.4],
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
      a.tour(1300, -600, 0, 500);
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
