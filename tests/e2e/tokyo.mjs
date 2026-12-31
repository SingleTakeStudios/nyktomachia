// Tokyo: the couple forget near a spire and remember at a booth, words fade, the walker is as tall as a house and can be beaten, the jet clears the towers.
// Usage: node tests/e2e/tokyo.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=tokyo', {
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
  async forget() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(69),
        g = window.__game,
        m = g.memory,
        s = g.aliens.structures.find(q => q.id === 'spire2'),
        out = {};
      g.missions.begin();
      const still = () => {
        for (const a of g.aliens.list) a.alive = false;
        g.player.health = 100;
        return false;
      };
      g.placeCouple(s.pos.x + 20, s.pos.z + 20, 0);
      await run(20, still);
      out.both = m.level;
      m.settle();
      const far = () => g.partner.teleport(s.pos.x + 38, s.pos.z + 20);
      far();
      await run(20, () => {
        far();
        return still();
      });
      out.alone = m.level;
      m.level = 0.2;
      out.text = m.fade('Destroy the spires');
      out.lost = m.lost;
      const b = m.booths[0];
      g.placeCouple(b.x + 2, b.z + 1, 0);
      await run(0.5, still);
      out.booth = m.level;
      out.back = m.fade('Destroy the spires');
      g.placeCouple(s.pos.x + 20, s.pos.z + 20, 0);
      m.level = 0.004;
      await run(3, () => {
        still();
        return m.level > 0.5;
      });
      out.away = Math.round(
        Math.hypot(g.player.pos.x - s.pos.x, g.player.pos.z - s.pos.z),
      );
      out.indoors = g.world.collision.indoors(g.player.pos.x, g.player.pos.z);
      return out;
    });
    check(
      'they forget near a spire, and more slowly together',
      r.alone < 0.86 && r.both > r.alone + 0.03,
      JSON.stringify(r),
    );
    check(
      'the words fade, and a booth brings them back',
      r.text.includes('·') &&
        r.lost &&
        r.booth === 1 &&
        r.back === 'Destroy the spires',
    );
    check(
      'whoever forgets everything wakes up elsewhere',
      r.away > 100 && !r.indoors,
    );
    const free = await page.evaluate(() => {
      const g = window.__game;
      g.missions.index = 74;
      const v = g.memory.pull(2052, 1055);
      return v;
    });
    check('nobody forgets once the ship is gone', free === 0, String(free));
    return errors;
  },
  async giant() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(71),
        g = window.__game;
      g.placeCouple(2027, 738, 0);
      await run(1);
      g.missions.spawnWave({kaiju: 1}, 2027, 738, 't', false);
      const k = g.aliens.list.find(a => a.kind === 'kaiju'),
        a = k.pos.clone(),
        d0 = k.pos.distanceTo(g.player.pos);
      let through = 0;
      k.pos.set(1700, 0, 900);
      await run(25, () => {
        g.player.health = 100;
        if (g.world.collision.indoors(k.pos.x, k.pos.z)) through++;
        return false;
      });
      const d1 = k.pos.distanceTo(g.player.pos),
        h = k.health;
      g.aliens.damage(k, 1e5, 'player');
      await run(0.2);
      return {
        d0: Math.round(d0),
        d1: Math.round(d1),
        through,
        dead: !k.alive,
        tall: k.spec.height,
      };
    });
    check(
      'the giant lands far off, walks through houses and can be beaten',
      r.d0 > 100 && r.through > 20 && r.dead,
      JSON.stringify(r),
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(74),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [600, 1500, 3.14],
        [1600, 900, 1.0],
        [-1900, 1200, 3.0],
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
      a.tour(1200, 900, 0, 500);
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
