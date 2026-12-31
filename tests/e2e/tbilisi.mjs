// Tbilisi: no names and no markers until the spires are down, warmer and colder, Lali says it plainly in the end, the jet clears the mountain.
// Usage: node tests/e2e/tbilisi.mjs [part]
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=tbilisi', {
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
  async ask() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(50),
        g = window.__game,
        M = g.missions,
        out = {};
      if (!M.active) M.begin();
      await run(3);
      window.jump(s => !!s.ask);
      const s = M.current,
        [x, z] = s.at,
        seen = new Set();
      if (g.player.vehicle) g.player.leaveSeat();
      g.player.teleport(x + 400, z);
      await run(0.2);
      out.marks = M.markers.length;
      for (const d of [380, 340, 300, 260]) {
        g.player.teleport(x + d, z);
        await run(2);
        seen.add(M.asking);
      }
      out.near = [...seen];
      seen.clear();
      for (const d of [300, 340, 380]) {
        g.player.teleport(x + d, z);
        await run(2);
        seen.add(M.asking);
      }
      out.far = [...seen];
      out.text = M.objective;
      out.names = g.wordless;
      await run(120, () => M.told);
      out.told = M.told;
      await run(1);
      out.after = M.markers.length;
      return out;
    });
    check(
      'no marker, but warmer and colder',
      r.marks === 0 &&
        r.near.includes('warm') &&
        r.far.includes('cold') &&
        r.names,
      JSON.stringify(r),
    );
    check('after a while Lali says it plainly', r.told && r.after === 1);
    return errors;
  },
  async words() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      let run = await window.begin(51);
      await run(1);
      const a = window.__game.wordless;
      run = await window.begin(52);
      await run(1);
      const g = window.__game,
        b = g.wordless;
      await run(1);
      return [a, b, document.querySelector('#street')?.textContent ?? ''];
    });
    check(
      'the words come back with the spires',
      r[0] === true && r[1] === false,
      JSON.stringify(r),
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(53),
        g = window.__game,
        a = g.air,
        i = window.__input,
        out = {};
      await run(1);
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [500, -1500, 0],
        [-1208, 1200, 3.14],
        [-1700, 690, 1.6],
        [1400, 1800, -2.4],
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
      a.tour(300, -500, 0, 500);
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
