// Cairo: starlight led from mirror to mirror lights the way, burns the aliens, and in the end cuts the beam.
// Usage: node tests/e2e/cairo.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=cairo', {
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
  async stars() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(105),
        g = window.__game,
        l = g.stars,
        out = {},
        {MIRRORS} = await import('/src/world/cairo/layout.ts'),
        {SHIP} = await import('/src/world/mothership.ts'),
        C = g.world.collision;
      g.missions.update = () => {};
      await run(4);
      g.aliens.clear();
      const top = i => ({
        x: MIRRORS[i][0],
        y: g.world.height(...MIRRORS[i]) + 2.7,
        z: MIRRORS[i][1],
      });
      out.sky = +g.world.sky.stars.toFixed(3);
      out.clear = MIRRORS.slice(1).map((_, i) => {
        const a = top(i),
          b = top(i + 1);
        return C.clear(a.x, a.y, a.z, b.x, b.y, b.z);
      });
      {
        const a = top(4);
        out.up = C.clear(a.x, a.y, a.z, SHIP.x, SHIP.y - 60, SHIP.z);
      }
      const aim = q => {
        const e = g.camera.position;
        g.cam.yaw = Math.atan2(q.x - e.x, q.z - e.z);
        g.cam.pitch = Math.atan2(q.y - e.y, Math.hypot(q.x - e.x, q.z - e.z));
      };
      out.times = [];
      for (let i = 0; i < 5; i++) {
        l.begin(i, i + 1);
        g.placeCouple(MIRRORS[i][0] + 1, MIRRORS[i][1] + 1, 0);
        g.partner.teleport(MIRRORS[i][0] + 9, MIRRORS[i][1] + 9, 0);
        await run(0.4);
        const took = l.take(),
          goal = l.target;
        out.times.push([
          took,
          Math.round(
            (await run(8, () => {
              aim(goal);
              return l.done;
            })) * 10,
          ) / 10,
          l.done,
        ]);
      }
      l.begin(0, 1);
      g.placeCouple(MIRRORS[0][0] + 1, MIRRORS[0][1] + 1, 0);
      await run(0.4);
      l.take();
      const a = g.aliens.spawn('grunt', MIRRORS[0][0] + 30, MIRRORS[0][1] - 18);
      await run(6, () => {
        aim({x: a.pos.x, y: a.pos.y + 1.2, z: a.pos.z});
        return !a.alive;
      });
      out.burnt = !a.alive;
      out.kept = l.held === 0 && !l.done;
      g.missions.index = 5;
      await run(3);
      out.off = !l.on;
      out.back = +g.world.sky.stars.toFixed(2);
      return out;
    });
    check(
      'the sky is empty, and fills again',
      r.sky < 0.1 && r.back > 0.3 && r.off,
      JSON.stringify(r),
    );
    check(
      'every mirror sees the next one, and the last one the ship',
      r.clear.every(Boolean) && r.up,
    );
    check(
      'the light goes from mirror to mirror',
      r.times.every(t => t[0] && t[2]),
    );
    check('aliens cannot bear it', r.burnt && r.kept);
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(111),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [-640, -900, 0.8],
        [900, 900, 3.0],
        [1500, -300, -1.3],
        [-1000, 1900, 1.9],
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
      a.tour(-560, -20, 0, 500);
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
