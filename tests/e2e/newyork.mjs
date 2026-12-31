// New York: the sky comes down floor by floor and sags into the streets.
// Usage: node tests/e2e/newyork.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=newyork', {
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
  async ceiling() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(84),
        g = window.__game,
        c = g.ceiling,
        out = {},
        home = g.missions.update;
      g.missions.update = () => {};
      await run(2);
      out.floor = c.floor;
      out.y = Math.round(c.y);
      g.aliens.clear();
      g.placeCouple(156, -409, 0);
      g.player.health = 100;
      c.call();
      let low = 1e9,
        shadow = 0;
      const wait = await run(9, () => {
        g.aliens.clear();
        if (c.shade.visible) {
          shadow = 1;
          g.player.pos.set(
            c.shade.position.x,
            g.player.pos.y,
            c.shade.position.z,
          );
        }
        if (c.drop.visible) low = Math.min(low, c.drop.position.y - c.down);
        return shadow && !c.shade.visible;
      });
      out.sag = [
        shadow,
        +low.toFixed(1),
        Math.round(g.player.health),
        +wait.toFixed(1),
      ];
      g.player.health = 100;
      c.call();
      await run(9, () => {
        g.aliens.clear();
        const s = c.shade;
        if (s.visible && !out.ran) {
          out.ran = 1;
        }
        if (s.visible) {
          g.player.pos.x = s.position.x + 14;
        }
        return out.ran && !s.visible;
      });
      out.ran = Math.round(g.player.health);
      g.missions.index = 1;
      await run(12);
      out.lower = c.floor;
      g.missions.index = 2;
      const M = g.missions;
      M.index = 6;
      await run(12);
      out.free = [c.on, Math.round(c.y), c.lid.visible];
      return out;
    });
    check(
      'the sky hangs over the towers',
      r.floor > 57 && r.floor < 62 && r.y > 200 && r.y < 280,
      JSON.stringify(r),
    );
    check(
      'it sags to the ground and hurts whoever stands there',
      r.sag[0] === 1 && r.sag[1] < 0.5 && r.sag[2] < 90 && r.sag[2] > 5,
    );
    check('whoever leaves the shadow is safe', r.ran > 95);
    check('a mission later it is lower', r.lower === 50);
    check(
      'it is gone with the ship',
      !r.free[0] && r.free[1] > 1000 && !r.free[2],
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(90),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [600, 1500, 3.14],
        [-300, -300, 3.0],
        [-1700, -1200, 1.6],
        [900, -1800, -0.4],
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
      a.tour(-300, 300, 0, 500);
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
