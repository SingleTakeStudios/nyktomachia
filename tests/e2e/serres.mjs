// Serres: an ordinary driver makes every time of the lap, a retry brings the racing car back to the start, the snow follows the story, and the jet clears the citadel.
// Usage: node tests/e2e/serres.mjs
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=serres', {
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
      return async (s, f) => {
        for (let i = 0; i < s * 30; i++) {
          if (f?.()) return i / 30;
          step(1 / 30);
          if (i % 60 === 0) await new Promise(q => setTimeout(q));
        }
        return s;
      };
    };
  });
  return p;
};
const parts = {
  async lap() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(28),
        g = window.__game,
        i = window.__input,
        {LAP} = await import('/src/world/serres/layout.ts'),
        n = LAP.length,
        m = g.missions,
        out = {};
      let failed = '';
      g.ui.failed = why => {
        failed = why;
      };
      const [px, pz] = m.mission.start.at;
      g.placeCouple(px, pz + 2, 0);
      await run(20, () => m.current?.do === 'enter');
      const v = g.vehicles.byTag('racer');
      out.car = v?.spec.id;
      g.player.enter(v, 'driver');
      g.partner.enter(v, 'passenger');
      const drive = top => () => {
        // follows the middle of the track and brakes for the bends; no nitro
        const s = v.s;
        let k = 0,
          bd = 1e9;
        LAP.forEach((p, q) => {
          const d = Math.hypot(p[0] - s.x, p[1] - s.z);
          if (d < bd) {
            bd = d;
            k = q;
          }
        });
        const ahead = d => {
            let q = k,
              left = d;
            for (;;) {
              const a = LAP[q % n],
                c = LAP[(q + 1) % n],
                l = Math.hypot(c[0] - a[0], c[1] - a[1]);
              if (left < l)
                return [
                  a[0] + ((c[0] - a[0]) * left) / l,
                  a[1] + ((c[1] - a[1]) * left) / l,
                ];
              left -= l;
              q++;
            }
          },
          sp = Math.hypot(s.vx, s.vz),
          aim = d => {
            const [x, z] = ahead(d),
              e = Math.atan2(x - s.x, z - s.z) - s.yaw;
            return Math.atan2(Math.sin(e), Math.cos(e));
          };
        const e = aim(10 + sp * 0.45),
          far = Math.max(
            Math.abs(aim(20 + sp * 1.1)),
            Math.abs(aim(16 + sp * 0.7)),
          ),
          want = Math.max(9, top * (1 - Math.min(0.8, far * 0.95)));
        i.steer = Math.max(-1, Math.min(1, -e * 2.6));
        i.throttle = i.moveY = sp < want ? 1 : sp > want + 4 ? -1 : 0;
        i.moveX = i.steer;
        g.player.health = 200;
        return failed || m.current?.do === 'defend' || !g.player.vehicle;
      };
      const t0 = [],
        f = drive(34);
      let last = -1;
      out.time = await run(230, () => {
        if (m.step !== last) {
          last = m.step;
          t0.push([m.step, Math.round(m.timer)]);
        }
        out.low = Math.min(out.low ?? 99, m.current?.timer ? m.timer : 99);
        return f();
      });
      out.failed = failed;
      out.ended = m.current?.do;
      out.steps = t0;
      out.health = Math.round(v.health);
      out.at = [Math.round(v.s.x), Math.round(v.s.z)];
      i.moveX = i.moveY = i.steer = i.throttle = 0;
      return out;
    });
    check(
      'an ordinary driver makes every time of the lap without nitro',
      r.car === 'sport' && !r.failed && r.ended === 'defend' && r.time < 200,
      JSON.stringify(r),
    );
    const q = await page.evaluate(async () => {
      const run = await window.begin(28),
        g = window.__game,
        m = g.missions;
      let why = '';
      g.ui.failed = w => {
        why = w;
      };
      const [px, pz] = m.mission.start.at;
      g.placeCouple(px, pz + 2, 0);
      await run(20, () => m.current?.do === 'enter');
      const v = g.vehicles.byTag('racer'),
        from = [v.s.x, v.s.z];
      g.player.enter(v, 'driver');
      await run(1);
      v.s.x = -1600;
      v.s.z = 1990;
      await run(60, () => !!why);
      g.retry();
      await run(10, () => m.current?.do === 'enter');
      const w = g.vehicles.byTag('racer');
      return [
        why,
        w?.spec.id,
        w && Math.hypot(w.s.x - from[0], w.s.z - from[1]) < 3,
        g.vehicles.list.filter(c => c.tag === 'racer').length,
      ];
    });
    check(
      'too slow fails, and the car is back on the grid',
      !!q[0] && q[1] === 'sport' && q[2] && q[3] === 1,
      JSON.stringify(q),
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const F = (await import('/src/world/snow.ts')).frost,
        out = {},
        g = window.__game;
      let run = await window.begin(27);
      await run(1);
      out.war = F.value;
      run = await window.begin(31);
      await run(1);
      out.after = F.value;
      run = await window.begin(32);
      await run(1);
      out.free = [
        F.value,
        g.world.snow.points.visible,
        g.air.flying,
        g.invaded,
      ];
      const a = g.air,
        i = window.__input;
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [985, 300, Math.PI],
        [-300, -1000, 1.57],
        [1500, -2100, -0.5],
        [2000, -700, -1.8],
      ]) {
        a.tour(x, z, yaw, 400);
        g.cam.pitch = -1.1;
        g.cam.yaw = yaw;
        const j = g.player.vehicle;
        await run(9, () => {
          if (!a.jet) {
            lost++;
            return true;
          }
          g.cam.pitch = -1.1;
          low = Math.min(low, j.s.y - g.world.height(j.s.x, j.s.z));
          return false;
        });
      }
      out.jet = [Math.round(low), lost];
      i.moveY = 0;
      a.tour(926, -900, 0.4, 500);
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
      out.land = [
        !g.world.collision.indoors(p.x, p.z),
        !g.player.down,
        !!g.vehicles.byTag('van'),
      ];
      out.place = document.querySelector('#s-map h2').textContent;
      return out;
    });
    check(
      'it snows during the war, less once the beam is cut, and not afterwards',
      r.war > 0.95 &&
        r.after > 0.3 &&
        r.after < 0.6 &&
        r.free[0] === 0 &&
        !r.free[1] &&
        !r.free[3],
      JSON.stringify([r.war, r.after, r.free]),
    );
    check(
      'free roam starts in the jet, and it clears the citadel',
      r.free[2] && r.jet[0] > 4 && !r.jet[1],
      JSON.stringify(r.jet),
    );
    check(
      'jumping out over the citadel ends well',
      r.land.every(Boolean),
      JSON.stringify(r.land),
    );
    check('the map is headed Serres', r.place === 'Σέρρες', r.place);
    return errors;
  },
};
await few(
  Object.entries(parts).map(([n, f]) => async () => {
    try {
      const e = await f();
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
