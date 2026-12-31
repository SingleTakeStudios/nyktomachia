// Rio de Janeiro: nobody has a face until somebody drums, and some of them are nobody.
// Usage: node tests/e2e/rio.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=rio', {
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
  async faces() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const L = await import('/src/world/rio/layout.ts'),
        run = await window.begin(78),
        g = window.__game,
        f = g.faces,
        out = {};
      g.missions.update = () => {};
      g.placeCouple(-300, -300, 0);
      await run(6);
      out.blank = +f.blank.toFixed(2);
      out.people = g.pedestrians.list.length;
      out.masked = [...f.masks.values()].filter(m => m.visible).length;
      f.next = 0.1;
      g.aliens.clear();
      await run(12, () => g.aliens.list.length > 0);
      out.nobody = g.aliens.list.length;
      g.aliens.clear();
      const d = L.DRUMS[2];
      g.placeCouple(d[0] + 3, d[1] + 2, 0);
      await run(4);
      out.drum = [
        +f.blank.toFixed(2),
        Math.round(f.known),
        [...f.masks.values()].filter(m => m.visible).length,
      ];
      g.placeCouple(-300, -300, 0);
      await run(56, () => f.known <= 0);
      f.next = 99;
      await run(4);
      out.again = +f.blank.toFixed(2);
      g.missions.index = 3;
      await run(4);
      out.free = [f.on, +f.blank.toFixed(2)];
      return out;
    });
    check(
      'nobody has a face',
      r.blank === 1 && r.people > 3 && r.masked >= r.people,
      JSON.stringify(r),
    );
    check('now and then somebody turns out to be nobody', r.nobody > 0);
    check(
      'a drum gives the faces back, for a while',
      r.drum[0] === 0 && r.drum[1] > 40 && r.drum[2] === 0 && r.again === 1,
    );
    check('once the ship is gone they stay', !r.free[0] && r.free[1] === 0);
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(81),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [600, 1500, 3.14],
        [-300, -300, 1.3],
        [1700, -300, 0.4],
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
      a.tour(-1000, -300, 0, 500);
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
