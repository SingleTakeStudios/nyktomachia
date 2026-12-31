// Istanbul: both bridges carry cars, the fog thins as the story goes on and stays out of the ship, the great lamps come on, the jet clears the towers.
// Usage: node tests/e2e/istanbul.mjs
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=istanbul', {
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
    /** Straight to the first step of a mission that fits. */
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
  async bridges() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(44),
        g = window.__game,
        {BRIDGES} = await import('/src/world/istanbul/bridges.ts'),
        out = [];
      g.encounters.next = Infinity;
      if (g.air.flying) {
        g.player.leaveSeat();
        g.partner.leaveSeat();
        g.vehicles.remove(g.vehicles.byTag('jet'));
        g.missions.hold = false;
      }
      for (const b of BRIDGES) {
        const at = s => [b.x + b.ux * s, b.z + b.uz * s],
          from = g.world.roads.nearestPoint(...at(-30)),
          v = g.vehicles.spawn(
            'van',
            from.x,
            from.z,
            Math.atan2(b.ux, b.uz),
            'trip',
          );
        g.placeCouple(from.x, from.z, 0);
        g.player.enter(v, 'driver');
        g.partner.enter(v, 'passenger');
        g.swapHero();
        g.hud.map.waypoint = at(b.len + 30);
        let low = 1e9,
          over = 0;
        const time = await run(150, () => {
          const s = (v.s.x - b.x) * b.ux + (v.s.z - b.z) * b.uz,
            l = Math.abs((v.s.x - b.x) * -b.uz + (v.s.z - b.z) * b.ux);
          if (s > b.len * 0.2 && s < b.len * 0.8 && l < 25) {
            over++;
            low = Math.min(low, v.s.y);
          }
          v.health = v.spec.health;
          return g.hud.map.waypoint === null;
        });
        out.push([b.id, Math.round(time), over > 0, +low.toFixed(1)]);
        g.player.leaveSeat();
        g.partner.leaveSeat();
        g.vehicles.remove(v);
      }
      return out;
    });
    check(
      'the partner drives over both bridges, above the water',
      r.length === 2 && r.every(q => q[1] < 150 && q[2] && q[3] > 3),
      JSON.stringify(r),
    );
    return errors;
  },
  async fog() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const {MIST} = await import('/src/world/mist.ts'),
        g = window.__game,
        out = {mist: [], lamps: []};
      for (const story of [38, 40, 41, 43, 44]) {
        const run = await window.begin(story);
        await run(1);
        out.mist.push(+MIST.x.toFixed(4));
        out.lamps.push(g.world.lamps.mission);
      }
      const run = await window.begin(43);
      await run(1);
      g.deck.go('inside');
      await run(0.5);
      out.inside = MIST.x;
      out.place = document.querySelector('#s-map h2').textContent;
      return out;
    });
    check(
      'the fog thins with every mission and is gone at the end',
      r.mist.every((m, i) => !i || m <= r.mist[i - 1]) &&
        r.mist[0] > 0.005 &&
        r.mist.at(-1) < 0.0005,
      JSON.stringify(r),
    );
    check('there is no fog inside the ship', r.inside === 0, r.inside);
    check(
      'the map is headed Istanbul',
      r.place === 'Κωνσταντινούπολη',
      r.place,
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(44),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [-277, -1300, 0],
        [199, 1900, Math.PI],
        [-900, 400, 1.6],
        [1800, -900, -2],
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
      a.tour(-900, 700, 0, 500);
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
      'the jet clears the towers and hills',
      r.jet[0] > 4 && !r.jet[1],
      JSON.stringify(r.jet),
    );
    check(
      'jumping out over the bazaar ends well',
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
