// Shanghai: a jump reaches a roof, the partner follows, falls do not hurt, the van flies over the river, everything lands when the ship is down, the jet clears the towers.
// Usage: node tests/e2e/shanghai.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=shanghai', {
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
  async jump() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const L = await import('/src/world/shanghai/layout.ts'),
        high = async story => {
          const run = await window.begin(story),
            g = window.__game;
          g.placeCouple(-839, 1, 0);
          await run(1.5);
          const y = g.player.pos.y;
          let up = 0;
          window.__input.hit.add('jump');
          await run(0.05);
          window.__input.hit.clear();
          await run(9, () => {
            up = Math.max(up, g.player.pos.y - y);
            return false;
          });
          return [
            +up.toFixed(1),
            Math.round(g.player.health),
            +g.world.collision.light.toFixed(2),
          ];
        },
        out = {};
      out.free = await high(68);
      out.light = await high(62);
      const run = await window.begin(62),
        g = window.__game,
        C = g.world.collision,
        p = g.player,
        [x, z] = L.ROOFS[1],
        y = C.perch(x, z);
      await run(2);
      g.placeCouple(x, z, 0);
      await run(1);
      out.stand = [
        +(p.pos.y - y).toFixed(2),
        +(g.partner.pos.y - y).toFixed(2),
      ];
      g.partner.teleport(-839, 1);
      await run(
        9,
        () => Math.abs(g.partner.pos.y - y) < 0.3 && !g.partner.leaping,
      );
      out.partner = [
        +(g.partner.pos.y - y).toFixed(2),
        Math.round(g.partner.pos.distanceTo(p.pos)),
      ];
      p.teleport(x, z);
      p.pos.y += 40;
      p.health = 100;
      await run(9, () => p.grounded && p.pos.y < y + 0.1);
      out.fall = [Math.round(p.health), +(p.pos.y - y).toFixed(2)];
      return out;
    });
    check(
      'a jump reaches a roof, and only while the ship is there',
      r.light[0] > 16 && r.light[0] < 24 && r.free[0] < 1.6 && r.free[2] === 0,
      JSON.stringify(r),
    );
    check(
      'people stand on roofs',
      r.stand.every(v => Math.abs(v) < 0.2),
    );
    check(
      'the partner leaps after you',
      Math.abs(r.partner[0]) < 0.4 && r.partner[1] < 8,
    );
    check(
      'a fall from 40 metres does not hurt',
      r.fall[0] === 100 && Math.abs(r.fall[1]) < 0.2,
    );
    return errors;
  },
  async leap() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(65),
        g = window.__game,
        M = g.missions,
        i = window.__input,
        out = {};
      window.jump(s => s.do === 'leap');
      const go = async nitro => {
        const v = g.vehicles.byTag('van') ?? g.callVehicle('van');
        Object.assign(v.s, {
          x: -940,
          z: -316.8,
          yaw: Math.atan2(0.949, -0.316),
          vx: 0,
          vz: 0,
          vy: 0,
          y: g.world.height(-940, -316.8),
        });
        g.player.enter(v, 'driver');
        g.partner.enter(v, 'passenger');
        let up = 0;
        const time = await run(30, () => {
          if (nitro) i.held.add('nitro');
          i.throttle =
            v.s.grounded && !g.drift.flight && !g.drift.across
              ? nitro
                ? 1
                : 0.55
              : 0;
          up = Math.max(up, v.s.y);
          if (!nitro && v.speed > 16) i.throttle = 0;
          return M.current?.do !== 'leap' || (!nitro && v.s.x < -960);
        });
        i.held.clear();
        i.throttle = 0;
        return [
          Math.round(time),
          Math.round(up),
          Math.round(v.s.x),
          Math.round(v.s.z),
          Math.round(v.health),
          M.current?.do,
        ];
      };
      out.slow = await go(false);
      out.fast = await go(true);
      out.both = !!g.partner.vehicle && !!g.player.vehicle;
      return out;
    });
    check('too slow falls short', r.slow[5] === 'leap', JSON.stringify(r));
    check(
      'with nitro the van flies across the river',
      r.fast[5] !== 'leap' &&
        r.fast[1] > 50 &&
        r.fast[2] > -260 &&
        r.fast[4] > 60 &&
        r.both,
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(68),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [600, 1500, 3.14],
        [-300, -500, 1.6],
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
      a.tour(-1300, 300, 0, 500);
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
