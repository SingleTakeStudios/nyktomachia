// Sydney: the map and the arrow lie, a look at the bridge puts them right, the van drives over the bridge and the jet flies under it.
// Usage: node tests/e2e/sydney.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=sydney', {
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
  async compass() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const L = await import('/src/world/sydney/layout.ts'),
        run = await window.begin(74),
        g = window.__game,
        c = g.compass,
        out = {};
      await run(1);
      c.sure = 0;
      g.cam.pitch = 1.2;
      await run(25, () => {
        g.player.health = 100;
        g.cam.pitch = 1.2;
        c.sure = 0;
        return false;
      });
      out.off = +c.off.toFixed(2);
      const goal = {x: g.player.pos.x + 100, z: g.player.pos.z},
        w = c.lie(goal);
      out.moved = Math.round(Math.hypot(w.x - goal.x, w.z - goal.z));
      out.far = Math.round(
        Math.hypot(w.x - g.player.pos.x, w.z - g.player.pos.z),
      );
      const b = L.BEARINGS[0];
      g.placeCouple(851, -149, -2.2);
      await run(3, () => {
        const p = g.camera.position;
        g.cam.yaw = Math.atan2(b.x - p.x, b.z - p.z);
        g.cam.pitch = Math.atan2(b.y - p.y, Math.hypot(b.x - p.x, b.z - p.z));
        return c.sure > 30;
      });
      out.sure = Math.round(c.sure);
      await run(4);
      out.true = +c.off.toFixed(2);
      g.missions.index = 77;
      out.free = [c.on];
      return out;
    });
    check(
      'the arrow lies about the way, not about the distance',
      Math.abs(r.off) > 0.5 && r.moved > 40 && Math.abs(r.far - 100) < 2,
      JSON.stringify(r),
    );
    check(
      'a look at the Opera House puts it right',
      r.sure > 30 && Math.abs(r.true) < 0.05,
    );
    check('it tells the truth once the ship is gone', !r.free[0]);
    return errors;
  },
  async bridge() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(77),
        g = window.__game,
        i = window.__input,
        C = g.world.collision,
        out = {};
      await run(1);
      const v = g.vehicles.byTag('van') ?? g.callVehicle('van'),
        way = [
          [-396, -545],
          [-254, -824],
          [13, -1331],
          [53, -1560],
        ];
      Object.assign(v.s, {
        x: -432,
        z: -404,
        yaw: Math.atan2(36, -141),
        vx: 0,
        vz: 0,
        y: g.world.height(-432, -404),
      });
      g.player.enter(v, 'driver');
      g.partner.enter(v, 'passenger');
      let k = 0,
        up = 0,
        off = 0;
      const time = await run(90, () => {
        const [x, z] = way[k],
          dx = x - v.s.x,
          dz = z - v.s.z;
        if (Math.hypot(dx, dz) < 14 && ++k === way.length) return true;
        const a = Math.atan2(dx, dz) - v.s.yaw,
          t = Math.atan2(Math.sin(a), Math.cos(a));
        i.steer = Math.max(-1, Math.min(1, -t * 2.2));
        i.throttle = v.speed < 17 ? 0.8 : 0;
        up = Math.max(up, v.s.y);
        off = Math.max(off, Math.abs(v.s.y - g.world.height(v.s.x, v.s.z)));
        return false;
      });
      i.throttle = i.steer = 0;
      out.drive = [
        k,
        Math.round(time),
        Math.round(up),
        +off.toFixed(1),
        Math.round(v.health),
      ];
      out.ground = [
        Math.round(g.world.height(-120, -1078)),
        Math.round(C.ground(-120, -1078)),
        Math.round(g.world.below(-120, -1078, 14)),
      ];
      g.air.tour(-420, -1140, 1.36, 120);
      const j = g.player.vehicle;
      let low = 1e9;
      j.s.y = 17;
      j.flight.speed = 90;
      out.jet = false;
      await run(12, () => {
        j.s.y = 17;
        j.s.pitch = 0;
        low = Math.min(low, j.health);
        if (j.s.x > 100) {
          out.jet = true;
          return true;
        }
        return !g.air.jet;
      });
      out.hurt = Math.round(low);
      return out;
    });
    check(
      'the van drives over the harbour',
      r.drive[0] === 4 && r.drive[2] > 34 && r.drive[4] > 60,
      JSON.stringify(r),
    );
    check(
      'there is water under the bridge',
      r.ground[0] > 34 && r.ground[1] < 0 && r.ground[2] < 1,
    );
    check('the jet flies under it', r.jet);
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(77),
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
      a.tour(300, 1500, 0, 500);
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
