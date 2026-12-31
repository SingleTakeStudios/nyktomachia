// Antarctica: the cold bites on foot and lets go at a stove, the van drives over the sea, the old ship opens for a hand.
// Usage: node tests/e2e/antarctica.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=antarctica', {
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
  async cold() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const L = await import('/src/world/antarctica/layout.ts'),
        run = await window.begin(77),
        g = window.__game,
        c = g.cold,
        out = {};
      await run(1);
      g.placeCouple(-1200, 1500, 0);
      g.partner.teleport(-1150, 1500, 0);
      c.warm = 1;
      await run(20, () => {
        g.partner.teleport(-1150, 1500, 0);
        return false;
      });
      out.alone = +c.warm.toFixed(2);
      c.warm = 1;
      await run(20, () => {
        g.partner.teleport(g.player.pos.x + 1.5, g.player.pos.z, 0);
        return false;
      });
      out.close = +c.warm.toFixed(2);
      c.warm = 0;
      g.player.armor = 0;
      g.player.health = 40;
      await run(40, () => {
        g.partner.teleport(-1150, 1500, 0);
        return false;
      });
      out.frozen = [Math.round(g.player.health), g.player.down];
      const s = L.STOVES[2];
      g.placeCouple(s[0] + 3, s[1] + 3, 0);
      await run(8);
      out.stove = +c.warm.toFixed(2);
      c.warm = 0.2;
      g.placeCouple(111, 61, 0);
      await run(1);
      const v = g.callVehicle('van');
      g.player.enter(v, 'driver');
      await run(8);
      out.van = +c.warm.toFixed(2);
      out.ship = g.scenes.ship.visible;
      return out;
    });
    check(
      'the cold bites on foot, less when they stay together',
      r.alone < 0.85 && r.close > r.alone + 0.05,
      JSON.stringify(r),
    );
    check(
      'it wears one down but does not kill',
      r.frozen[0] >= 14 && r.frozen[0] <= 40 && !r.frozen[1],
    );
    check('a stove and the van are warm', r.stove > 0.9 && r.van > 0.9);
    check('no mothership hangs over the ice', !r.ship);
    return errors;
  },
  async ice() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(78),
        g = window.__game,
        i = window.__input,
        out = {};
      await run(1);
      const v = g.vehicles.byTag('van') ?? g.callVehicle('van');
      Object.assign(v.s, {
        x: -900,
        z: 1300,
        yaw: Math.PI,
        vx: 0,
        vz: 0,
        y: g.world.height(-900, 1300),
      });
      g.player.enter(v, 'driver');
      let low = 9;
      await run(10, () => {
        i.throttle = 1;
        low = Math.min(low, v.s.y);
        return false;
      });
      i.throttle = 0;
      out.drive = [
        Math.round(Math.hypot(v.s.x + 900, v.s.z - 1300)),
        +low.toFixed(1),
        Math.round(v.health),
        g.player.down,
      ];
      out.warm = g.cold.on;
      return out;
    });
    check(
      'the van drives over the sea',
      r.drive[0] > 100 && r.drive[1] > 0 && !r.drive[3],
      JSON.stringify(r),
    );
    check('once the ship is gone, the cold is only weather', !r.warm);
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(78),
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
      a.tour(-300, 1500, 0, 500);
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
