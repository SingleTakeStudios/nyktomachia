// Mumbai: the tide comes and goes, the van floats and the partner steers it, people wade and are slower, the water runs off in the end, the jet clears the hill.
// Usage: node tests/e2e/mumbai.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=mumbai', {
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
  async tide() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const out = {};
      let run = await window.begin(59),
        g = window.__game,
        c = g.world.collision,
        lo = 99,
        hi = 0;
      await run(150, () => {
        lo = Math.min(lo, c.sea);
        hi = Math.max(hi, c.sea);
        return false;
      });
      out.swing = [+lo.toFixed(1), +hi.toFixed(1)];
      run = await window.begin(61);
      g = window.__game;
      c = g.world.collision;
      await run(3);
      out.beam = +c.sea.toFixed(1);
      run = await window.begin(62);
      g = window.__game;
      c = g.world.collision;
      await run(3);
      out.free = c.sea;
      out.rain = g.world.rain.want;
      return out;
    });
    check(
      'the tide comes and goes',
      r.swing[0] < 5.4 && r.swing[1] > 6.6,
      JSON.stringify(r),
    );
    check(
      'it is lower without the beam, and gone with the ship',
      r.beam < 5 && r.free === 0 && r.rain === 0,
    );
    return errors;
  },
  async wade() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(59),
        g = window.__game,
        c = g.world.collision,
        out = {},
        walk = async (x, z) => {
          g.player.leaveSeat();
          g.player.teleport(x, z);
          await run(0.3);
          const p = g.player.pos.clone();
          await run(2, () => {
            window.__input.moveY = 1;
            g.cam.yaw = 0;
            return false;
          });
          window.__input.moveY = 0;
          return +Math.hypot(
            g.player.pos.x - p.x,
            g.player.pos.z - p.z,
          ).toFixed(1);
        };
      out.dry = await walk(74, 520);
      const n = g.world.roads.nearestPoint(-560, -480);
      out.wet = await walk(n.x, n.z);
      out.waist = +(c.sea - g.player.pos.y).toFixed(2);
      const v = g.vehicles.byTag('van'),
        w = g.world.roads.nearestPoint(-600, -300);
      Object.assign(v.s, {x: w.x, z: w.z, yaw: w.yaw, y: 6});
      await run(1);
      out.keel = +(c.sea - v.s.y).toFixed(2);
      out.deep = +c.depth(v.s.x, v.s.z).toFixed(1);
      const to = g.world.roads.nearestPoint(600, 300);
      g.placeCouple(w.x + 2, w.z, 0);
      g.player.enter(v, 'driver');
      g.partner.enter(v, 'passenger');
      g.swapHero();
      await run(0.5);
      g.hud.map.waypoint = [to.x, to.z];
      out.from = [v.s.x | 0, v.s.z | 0];
      out.time = Math.round(
        (await run(340, () => {
          v.health = v.spec.health;
          g.player.health = g.player.maxHealth;
          return g.hud.map.waypoint === null;
        })) ?? 0,
      );
      out.there = Math.hypot(v.s.x - to.x, v.s.z - to.z) < 40;
      out.to = [v.s.x | 0, v.s.z | 0, !!v.driver];
      return out;
    });
    check(
      'people wade to the waist, and are slower',
      r.waist > 0.6 && r.waist < 1.2 && r.wet < r.dry * 0.75,
      JSON.stringify(r),
    );
    check(
      'the van floats where it is deep',
      r.deep > 1 && r.keel > 0.3 && r.keel < 0.6,
    );
    check('the partner drives through the flood', r.there, `${r.time} s`);
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(62),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [400, 1400, 0],
        [-300, -1500, 0],
        [-1700, -1200, 1.6],
        [900, -1800, -2.4],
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
      a.tour(-900, 200, 0, 500);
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
