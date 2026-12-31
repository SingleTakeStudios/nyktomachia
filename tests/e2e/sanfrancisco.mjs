// San Francisco: some streets never end, others touch that lie miles apart.
// Usage: node tests/e2e/sanfrancisco.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=sanfrancisco', {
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
  async reach() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const L = await import('/src/world/sanfrancisco/layout.ts'),
        run = await window.begin(81),
        g = window.__game,
        i = window.__input,
        q = g.reach,
        out = {};
      g.missions.update = () => {};
      await run(1);
      const v = g.vehicles.byTag('van') ?? g.callVehicle('van');
      g.player.enter(v, 'driver');
      g.partner.enter(v, 'passenger');
      const put = (x, z, yaw) => {
          Object.assign(v.s, {
            x,
            z,
            yaw,
            vx: 0,
            vz: 0,
            y: g.world.height(x, z),
          });
          g.missions.index = 0;
        },
        dash = async (x, z, s) => {
          const n = g.world.roads.nearestPoint(x, z);
          put(n.x, n.z, n.yaw);
          await run(4);
          const a = [v.s.x, v.s.z];
          let km = 0,
            last = 0;
          await run(s, dt => {
            i.throttle = v.speed < 14 ? 1 : 0;
            km += Math.abs(v.speed) / 60;
            return false;
          });
          i.throttle = 0;
          return [
            Math.round(Math.hypot(v.s.x - a[0], v.s.z - a[1])),
            +q.long.toFixed(2),
            +q.far.toFixed(1),
          ];
        };
      out.long = await dash(L.LONG[0][0] - 60, L.LONG[0][1], 5);
      out.short = await dash(620, -130, 5);
      put(-2320, -1500, Math.atan2(-98, -1055));
      await run(4);
      const z = v.s.z;
      await run(5, () => {
        i.throttle = 1;
        return false;
      });
      i.throttle = 0;
      out.bridge = Math.round(Math.abs(v.s.z - z));
      out.height = Math.round(v.s.y);
      const p = L.RINGS[0],
        n = g.world.roads.nearestPoint(...p[1]),
        m = g.world.roads.nearestPoint(...p[2]),
        S = Math.sin(n.yaw),
        C = Math.cos(n.yaw);
      put(n.x - S * 13, n.z - C * 13, n.yaw);
      v.s.vx = S * 12;
      v.s.vz = C * 12;
      await run(1.6, () => {
        i.throttle = 0.6;
        return Math.hypot(v.s.x - m.x, v.s.z - m.z) < 40;
      });
      i.throttle = 0;
      out.ring = [
        Math.round(Math.hypot(v.s.x - m.x, v.s.z - m.z)),
        Math.round(v.speed),
        +Math.abs(v.s.y - g.world.height(v.s.x, v.s.z)).toFixed(1),
      ];
      g.missions.index = 3;
      await run(3);
      out.free = [q.on, q.long];
      return out;
    });
    check(
      'a long street keeps more than half of every metre',
      r.long[0] < r.short[0] * 0.65 && r.long[1] > 0.8 && r.long[2] > 5,
      JSON.stringify(r),
    );
    check(
      'the bridge has no end while the spires stand',
      r.bridge < 12 && r.height > 60,
    );
    check(
      'a ring leads to its twin at the same speed',
      r.ring[0] < 40 && r.ring[1] > 8 && r.ring[2] < 1.5,
    );
    check(
      'everything is as long as it is once the ship is gone',
      !r.free[0] && r.free[1] === 0,
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(84),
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
      a.tour(500, 1500, 0, 500);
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
