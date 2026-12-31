// Dubai: the storm comes, goes and ends with the story, the platform holds and starts again, the train can be lost and tried again, the jet clears the towers.
// Usage: node tests/e2e/dubai.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=dubai', {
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
  async storm() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const out = {};
      let run = await window.begin(54),
        g = window.__game,
        s = g.heights.storm;
      g.player.maxHealth = 1e6;
      g.player.health = 1e6;
      await run(1);
      out.first = [s.on, s.sight];
      await run(60, () => !s.on);
      out.calm = [s.on, s.sight];
      await run(60, () => s.on);
      out.back = s.on;
      run = await window.begin(58);
      g = window.__game;
      await run(2);
      out.beam = [g.heights.storm.sight, g.heights.storm.thick];
      run = await window.begin(59);
      g = window.__game;
      await run(8);
      out.free = [g.heights.storm.sight, g.world.mist.want];
      return out;
    });
    check(
      'the storm comes and goes, and blinds the aliens too',
      r.first[0] &&
        r.first[1] === 30 &&
        !r.calm[0] &&
        r.calm[1] === 110 &&
        r.back,
      JSON.stringify(r),
    );
    check(
      'it ends with the beam',
      r.beam[0] === 110 && r.beam[1] < 0.002 && r.free[1] < 0.001,
    );
    return errors;
  },
  async climb() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(55),
        g = window.__game,
        M = g.missions,
        l = g.heights.lift,
        p = g.player,
        out = {};
      window.jump(s => s.do === 'climb');
      await run(30, () => !l.moving && l.y > 50);
      out.up = [
        Math.round(p.pos.y - l.y),
        Math.round(g.partner.pos.y - l.y),
        Math.round(l.y),
      ];
      p.maxHealth = 1e6;
      p.health = 1e6;
      let off = 0,
        x0 = 1e9,
        x1 = -1e9;
      for (let k = 0; k < 8; k++)
        await run(4, () => {
          g.cam.yaw = k * 0.785;
          window.__input.moveY = 1;
          off = Math.max(off, Math.abs(p.pos.y - l.y));
          x0 = Math.min(x0, p.pos.x);
          x1 = Math.max(x1, p.pos.x);
          return false;
        });
      window.__input.moveY = 0;
      out.walked = Math.round(x1 - x0);
      out.off = +off.toFixed(1);
      await run(3);
      out.crew = Math.abs(g.partner.pos.y - l.y) < 2;
      M.retry();
      await run(0.5);
      out.again = [
        M.current?.do,
        l.on,
        Math.round(p.pos.y - g.world.height(p.pos.x, p.pos.z)),
      ];
      window.jump(s => s.do === 'climb');
      await run(1);
      out.low = l.on && l.y < 40;
      g.missions.next();
      await run(1);
      return out;
    });
    check(
      'the platform carries both',
      Math.abs(r.up[0]) < 2 && Math.abs(r.up[1]) < 2 && r.up[2] > 50,
      JSON.stringify(r),
    );
    check(
      'nobody walks off its edge',
      r.off < 3 && r.crew && r.walked > 8,
      `${r.walked} m`,
    );
    check(
      'a retry begins on the ground, and the ride from below',
      r.again[2] < 3 && r.low,
    );
    return errors;
  },
  async train() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(56),
        g = window.__game,
        M = g.missions,
        t = g.heights.train,
        out = {};
      const go = () => {
        window.jump(s => s.do === 'train');
        g.player.maxHealth = 1e6;
        g.player.health = 1e6;
      };
      let failed = '';
      g.ui.failed = w => {
        failed = w;
      };
      go();
      await run(1);
      out.left = t.left.length;
      out.time = Math.round((await run(300, () => failed)) ?? -1);
      out.failed = failed;
      out.d = Math.round(t.d);
      g.retry();
      failed = '';
      await run(0.5);
      go();
      await run(1);
      out.again = [t.left.length, Math.round(t.d), t.running];
      for (const s of t.left) g.aliens.damageStructure?.(s, 1e5, 'player');
      for (const s of t.left)
        g.combat.explode(s.pos.clone(), 6, 9000, 'player');
      await run(12, () => M.current?.do !== 'train');
      out.done = M.current?.do;
      out.stopped = t.stopped;
      return out;
    });
    check(
      'left alone, the train runs out of rails',
      r.left === 3 && /./.test(r.failed),
      JSON.stringify(r),
    );
    check(
      'and can be tried again from the start',
      r.again[0] === 3 && r.again[1] < 40 && r.again[2],
    );
    check('without its clamps it brakes', r.done !== 'train' && r.stopped);
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(59),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [-590, 900, 0],
        [202, -1500, 0],
        [-1700, 690, 1.6],
        [1400, 1800, -2.4],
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
      a.tour(-300, 900, 0, 500);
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
