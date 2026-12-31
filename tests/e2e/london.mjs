// London: the radio lies in the voices of friends, and only the rude ones are real.
// Usage: node tests/e2e/london.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=london', {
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
  async calls() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(90),
        g = window.__game,
        c = g.calls,
        out = {},
        home = g.missions.update;
      g.missions.update = () => {};
      await run(2);
      g.aliens.clear();
      out.on = c.on;
      out.rang = c.ring(false);
      const f = {...c.now};
      out.far = Math.round(
        Math.hypot(f.x - g.player.pos.x, f.z - g.player.pos.z),
      );
      out.seen = [c.box.visible, c.markers.length];
      const before = g.aliens.list.filter(a => a.alive).length;
      g.player.teleport(f.x + 3, f.z, 0);
      await run(1.5);
      out.trap = [
        g.aliens.list.filter(a => a.alive).length - before,
        c.now === null,
        c.box.visible,
      ];
      g.aliens.clear();
      g.player.health = 100;
      const cash = g.cash,
        n = g.pickups.list?.length ?? -1;
      c.ring(true);
      const e = {...c.now};
      g.player.teleport(e.x + 3, e.z, 0);
      await run(1.5);
      out.friend = [
        g.cash - cash,
        g.aliens.list.filter(a => a.alive).length,
        c.now === null,
        n,
      ];
      c.ring(false);
      c.now.left = 0.5;
      await run(1.5);
      out.late = c.now === null;
      g.aliens.clear();
      g.missions.index = 3;
      await run(1);
      out.free = c.on;
      return out;
    });
    check(
      'the telephone rings within reach',
      r.on &&
        r.rang &&
        r.far > 60 &&
        r.far < 280 &&
        r.seen[0] &&
        r.seen[1] === 1,
      JSON.stringify(r),
    );
    check(
      'a polite voice is a trap',
      r.trap[0] >= 3 && r.trap[1] && !r.trap[2],
    );
    check(
      'a rude one is a friend with a box',
      r.friend[0] >= 180 && r.friend[1] === 0 && r.friend[2],
    );
    check('it stops ringing by itself', r.late);
    check('nobody calls once the ship is gone', !r.free);
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(93),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [-300, 400, -1.3],
        [600, -100, -0.6],
        [1900, 300, 0.9],
        [-1700, 200, 1.5],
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
      a.tour(-985, 100, 0, 500);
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
