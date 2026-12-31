// Moscow: time stands in the still zones and lands all at once, the clock and the tram go on when the story says so, cars cross the ice, the jet takes off from it.
// Usage: node tests/e2e/moscow.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=moscow', {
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
  async still() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(44),
        g = window.__game,
        out = {},
        wild = () =>
          g.aliens.list.filter(a => a.wave === 'still_square' && a.alive);
      window.jump(s => s.do === 'still');
      window.jump(s => s.do === 'unwind');
      g.placeCouple(60, -400, 0);
      g.aliens.list
        .filter(a => !a.wave)
        .forEach(a => {
          a.health = 0;
        });
      const at = wild().map(a => [a.pos.x, a.pos.z]);
      g.player.maxHealth = 1e6;
      g.player.health = 1e6;
      await run(6);
      out.n = at.length;
      out.moved = Math.max(
        ...wild().map((a, i) =>
          Math.hypot(a.pos.x - at[i][0], a.pos.z - at[i][1]),
        ),
      );
      out.hurt = 1e6 - g.player.health;
      const a = wild()[0],
        hp = a.health;
      g.aliens.damage(a, 500, 'player');
      await run(0.5);
      out.waits = a.health === hp && a.alive;
      g.aliens.damageStructure?.(
        g.aliens.structures.find(s => s.id === 'still_square'),
        1e5,
        'player',
      );
      const s = g.aliens.structures.find(
        q => q.id === 'still_square' && q.health > 0,
      );
      if (s) {
        g.combat.explode(s.pos.clone(), 6, 5000, 'player');
      }
      await run(1.5);
      out.open = !g.still.list.some(q => q.id === 'still_square');
      out.lands = !a.alive;
      const M = g.missions;
      M.check.step = M.mission.steps.findIndex(q => q.do === 'unwind');
      g.flags.delete('still_square');
      M.retry();
      await run(0.3);
      out.again = [
        g.still.list.filter(q => q.id === 'still_square').length,
        g.aliens.structures.filter(q => q.id === 'still_square' && q.health > 0)
          .length,
        wild().length,
      ];
      return out;
    });
    check(
      'nothing in a still zone moves or shoots',
      r.n === 5 && r.moved < 0.6 && r.hurt === 0,
      JSON.stringify(r),
    );
    check('damage waits there', r.waits);
    check('and lands when the spindle breaks', r.open && r.lands);
    check(
      'a retry stops time again, once',
      r.again.join() === '1,1,5',
      r.again.join(),
    );
    return errors;
  },
  async clock() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const out = {};
      let run = await window.begin(45),
        g = window.__game,
        c = g.world.clock;
      const h = c.hour;
      await run(4);
      out.stopped = c.hour === h;
      out.tram = c.free;
      run = await window.begin(47);
      g = window.__game;
      c = g.world.clock;
      const k = c.hour;
      await run(4);
      out.runs = c.hour > k;
      out.waits = c.free === 0;
      g.events.emit('objectDestroyed', {id: 'x'});
      c.go();
      await run(12);
      out.stops = c.free;
      run = await window.begin(50);
      await run(1);
      out.later = window.__game.world.clock.free;
      out.snow = window.__game.world.snow?.want;
      return out;
    });
    check(
      'the great clock stands until Vera winds it',
      r.stopped && r.runs,
      JSON.stringify(r),
    );
    check(
      'the tram waits, brakes, and stays where it stopped',
      r.waits && r.stops === 1 && r.later === 1,
    );
    check('it is winter, also in peace', r.snow === 1);
    return errors;
  },
  async ice() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(50),
        g = window.__game,
        out = [];
      if (g.air.flying) {
        g.player.leaveSeat();
        g.partner.leaveSeat();
        g.vehicles.remove(g.vehicles.byTag('jet'));
        g.missions.hold = false;
      }
      for (const [from, to] of [
        [
          [-120, 120],
          [-330, 560],
        ],
        [
          [498, -53],
          [1168, 2129],
        ],
        [
          [-857, 780],
          [-1700, 1700],
        ],
      ]) {
        const a = g.world.roads.nearestPoint(...from),
          z = g.world.roads.nearestPoint(...to),
          v = g.vehicles.spawn('van', a.x, a.z, 0, 'trip');
        g.placeCouple(a.x, a.z, 0);
        g.player.enter(v, 'driver');
        g.partner.enter(v, 'passenger');
        g.swapHero();
        g.hud.map.waypoint = [z.x, z.z];
        let jolt = 0,
          y = v.s.y;
        const time = await run(340, () => {
          jolt = Math.max(jolt, Math.abs(v.s.y - y));
          y = v.s.y;
          v.health = v.spec.health;
          return g.hud.map.waypoint === null;
        });
        out.push([Math.round(time), +jolt.toFixed(2)]);
        g.player.leaveSeat();
        g.partner.leaveSeat();
        g.vehicles.remove(v);
      }
      const v = g.vehicles.spawn('van', -1500, 2050, 2.758, 'slide');
      g.placeCouple(-1500, 2053, 0);
      await run(1);
      out.push(+v.s.y.toFixed(2), !v.wet);
      return out;
    });
    check(
      'the partner drives over the river',
      r.slice(0, 3).every(q => q[0] < 330),
      JSON.stringify(r),
    );
    check('a van stands on the ice', r[3] > 0 && r[3] < 1.5, r[3]);
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(50),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [60, -1500, 0],
        [1428, 1200, Math.PI],
        [-1700, 690, 1.6],
        [900, -300, -1.6],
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
      a.tour(-300, 700, 0, 500);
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
      'jumping out over the river ends well',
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
