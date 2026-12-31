// Nairobi: the herds stand in rows and charge at whoever comes close, until what holds them is broken.
// Usage: node tests/e2e/nairobi.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=nairobi', {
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
  async herds() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(102),
        g = window.__game,
        h = g.herd,
        out = {};
      g.missions.update = () => {};
      await run(2);
      g.aliens.clear();
      const {HERDS} = await import('/src/world/nairobi/layout.ts'),
        k = 1,
        Z = HERDS[k],
        mine = h.beasts.filter(b => b.herd === k),
        {SHIP} = await import('/src/world/mothership.ts');
      out.rows = [
        h.free(k),
        Math.round(
          Math.max(
            ...mine.map(b =>
              Math.abs(
                Math.atan2(
                  Math.sin(b.yaw - Math.atan2(SHIP.x - b.x, SHIP.z - b.z)),
                  Math.cos(b.yaw - Math.atan2(SHIP.x - b.x, SHIP.z - b.z)),
                ),
              ),
            ),
          ) * 100,
        ) / 100,
        mine.filter(b => g.world.collision.indoors(b.x, b.z)).length,
      ];
      g.placeCouple(Z.x, Z.z + 30, Math.PI);
      g.partner.teleport(Z.x + 60, Z.z + 60, 0);
      const hp = g.player.health;
      const a = g.aliens.spawn('grunt', Z.x, Z.z + 15);
      a.health = 40;
      let top = 0;
      await run(9, () => {
        top = Math.max(top, ...mine.map(b => b.speed));
        a.pos.set(Z.x, a.pos.y, Z.z + 15);
        return false;
      });
      out.charge = [
        Math.round(top),
        !a.alive,
        Math.round(hp - g.player.health),
        g.player.down,
      ];
      g.placeCouple(Z.x + 150, Z.z + 150, 0);
      await run(20);
      out.back = Math.round(
        Math.max(...mine.map(b => Math.hypot(b.x - Z.x, b.z - Z.z))),
      );
      g.aliens.clear();
      g.flags.add(Z.master);
      g.placeCouple(Z.x + 30, Z.z + 50, Math.PI);
      g.player.health = 100;
      out.free = h.free(k);
      const foes = [0, 1, 2].map(i =>
        g.aliens.spawn('grunt', Z.x - 14 + i * 6, Z.z + 20),
      );
      out.time = Math.round(await run(40, () => foes.every(f => !f.alive)));
      out.won = foes.every(f => !f.alive);
      g.squad.clear();
      g.squad.deploy(
        {n: 3, who: 'kin'},
        g.player.pos.x + 5,
        g.player.pos.z + 5,
        0,
      );
      await run(1);
      const foe = g.aliens.spawn(
        'grunt',
        g.player.pos.x + 4,
        g.player.pos.z + 26,
      );
      await run(25, () => !foe.alive);
      out.kin = [
        g.squad.list.length,
        g.squad.list.every(s => !s.rig.root.visible),
        !foe.alive,
      ];
      return out;
    });
    check(
      'they stand in rows and look at the ship',
      !r.rows[0] && r.rows[1] < 0.1 && r.rows[2] === 0,
      JSON.stringify(r),
    );
    check(
      'they charge, and trample what is in the way',
      r.charge[0] > 9 && r.charge[1] && r.charge[2] > 0,
    );
    check('they go back to their rows', r.back < 14);
    check('free, they go for the aliens', r.free && r.won, `${r.time} s`);
    check(
      'allied aliens fight beside them',
      r.kin[0] === 3 && r.kin[1] && r.kin[2],
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(105),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [405, -900, 0.8],
        [-1200, 300, 3.0],
        [900, 700, -1.3],
        [1700, -1300, 1.9],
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
      a.tour(300, -420, 0, 500);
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
