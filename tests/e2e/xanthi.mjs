// Xanthi: the noise meter hears speed, nitro and shots but not a careful driver, the parade has to keep moving, and colour and sound follow the story.
// Usage: node tests/e2e/xanthi.mjs
import {few, launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const open = async () => {
  const p = await b.player('/?region=xanthi', {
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
  async drive() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(32),
        g = window.__game,
        m = g.missions,
        out = {};
      await run(3);
      const v = g.vehicles.byTag('van') ?? g.callVehicle('van');
      g.placeCouple(465, 1420, 0);
      v.s.x = 465;
      v.s.z = 1415;
      v.s.y = g.world.height(465, 1415);
      g.player.enter(v, 'driver');
      g.partner.enter(v, 'passenger');
      g.swapHero();
      await run(1);
      if (m.current?.do !== 'goto') window.jump(s => s.do === 'goto'); // the partner drives, along the real streets
      let top = 0,
        fast = 0;
      out.time = await run(320, () => {
        if (m.listening) {
          top = Math.max(top, m.noise);
          fast = Math.max(fast, v.speed);
        }
        g.player.health = g.partner.health = 100;
        v.health = v.spec.health;
        return !m.listening;
      });
      out.top = Math.round(top);
      out.fast = Math.round(fast * 3.6);
      out.next = m.current?.do;
      return out;
    });
    check(
      'the partner drives to the clock tower without waking anyone',
      r.next === 'deliver' && r.top < 60 && r.fast <= 62 && r.fast > 40,
      JSON.stringify(r),
    );
    return errors;
  },
  async meter() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(32),
        g = window.__game,
        m = g.missions,
        i = window.__input,
        out = {};
      await run(3);
      const go = () => {
          window.jump(s => s.do === 'goto');
          g.aliens.clear();
        },
        mine = () =>
          g.aliens.list.filter(a => a.alive && /^h/.test(a.wave)).length,
        v = g.vehicles.byTag('van') ?? g.callVehicle('van');
      g.player.enter(v, 'driver');
      const hold = async (pace, s) => {
        go();
        let n = 0;
        for (; n < s && !mine(); n += 0.1) {
          v.s.vx = Math.sin(v.s.yaw) * pace;
          v.s.vz = Math.cos(v.s.yaw) * pace;
          v.s.x = 470;
          v.s.z = 1300;
          m.listen(0.1, m.current);
        }
        return [Math.round(m.noise), mine(), +n.toFixed(1)];
      };
      out.calm = await hold(15, 20);
      out.fast = await hold(26, 20);
      g.aliens.clear();
      g.player.leaveSeat();
      g.placeCouple(495, 1429, 0);
      await run(0.3);
      go();
      for (let k = 0; k < 12; k++)
        g.events.emit('shotFired', {
          pos: g.player.pos.clone(),
          loud: 1,
          by: 'player',
        });
      out.shots = Math.round(m.noise);
      m.listen(0.01, m.current);
      g.events.emit('shotFired', {
        pos: g.player.pos.clone(),
        loud: 4,
        by: 'partner',
      });
      out.shot2 = [Math.round(m.noise)];
      await run(0.2);
      out.wave = mine();
      const foot = async runs => {
        go();
        g.placeCouple(495, 1429, 0);
        let top = 0;
        await run(4, () => {
          g.cam.yaw = 0.2;
          i.moveY = 1;
          i.held.clear();
          if (runs) i.held.add('run');
          top = Math.max(top, m.noise);
          return false;
        });
        i.moveY = 0;
        i.held.clear();
        return Math.round(top);
      };
      out.walk = await foot(false);
      out.run = await foot(true);
      await run(1 / 30);
      out.bar = [
        document.querySelector('#noise').className,
        document.querySelector('#noise-t').textContent,
      ];
      return out;
    });
    check(
      'under 60 km/h nobody hears the van; much faster, they come',
      r.calm[0] === 0 && !r.calm[1] && r.fast[1] >= 3 && r.fast[2] < 6,
      JSON.stringify([r.calm, r.fast]),
    );
    check(
      "shots are heard, but only one's own",
      r.shots === 100 && r.wave >= 3 && r.shot2[0] < 60,
      JSON.stringify([r.shots, r.shot2, r.wave]),
    );
    check(
      'walking is silent, running is not',
      r.walk < 5 && r.run > 50,
      JSON.stringify([r.walk, r.run]),
    );
    check(
      'the bar is on the screen, in Greek',
      /on hush/.test(r.bar[0]) && r.bar[1] === 'Θόρυβος',
      r.bar.join(),
    );
    return errors;
  },
  async parade() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const run = await window.begin(35),
        g = window.__game,
        m = g.missions,
        out = {};
      let why = '';
      g.ui.failed = w => {
        why = w;
      };
      g.placeCouple(...m.mission.start.at, 0);
      await run(20, () => m.current?.do === 'enter');
      let v = g.vehicles.byTag('band');
      out.horns = v.root.children.length;
      g.player.enter(v, 'driver');
      g.partner.enter(v, 'passenger');
      await run(2);
      out.start = [m.listening, Math.round(m.noise), g.audio.currentMusic];
      out.still = +(await run(40, () => !!why)).toFixed(0);
      out.why = why;
      why = '';
      g.retry();
      await run(5, () => m.current?.do === 'enter');
      v = g.vehicles.byTag('band');
      out.again = [m.current?.do, v.root.children.length];
      g.player.enter(v, 'driver');
      g.partner.enter(v, 'passenger');
      g.swapHero();
      let low = 100;
      const steps = [];
      let last = -1;
      out.time = await run(420, () => {
        v.health = v.spec.health;
        g.player.health = g.partner.health = 100;
        if (m.step !== last) {
          last = m.step;
          steps.push(m.step);
        }
        if (m.listening) low = Math.min(low, m.noise);
        return !!why || (m.current && m.current.do === 'defend');
      });
      out.low = Math.round(low);
      out.end = [why, m.current?.do, steps.join()];
      return out;
    });
    check(
      'standing still ends the parade, and a retry gives the van back with its horns',
      r.start[0] === 'din' &&
        r.start[2] === 'carnival' &&
        r.still > 6 &&
        r.still < 20 &&
        /μουσική/.test(r.why) &&
        r.again[0] === 'enter' &&
        r.again[1] === r.horns,
      JSON.stringify([r.start, r.still, r.why, r.again]),
    );
    check(
      'the partner can drive the whole parade through real traffic',
      !r.end[0] && r.end[1] === 'defend',
      JSON.stringify([r.time, r.low, r.end]),
    );
    return errors;
  },
  async sky() {
    const {page, errors} = await open();
    const r = await page.evaluate(async () => {
      const g = window.__game,
        out = {},
        mute = () => +g.renderer.get('mute').toFixed(2);
      out.menu = mute();
      let run = await window.begin(33);
      await run(1);
      out.war = [mute(), Math.round(g.audio.still * 100)];
      run = await window.begin(37);
      await run(1);
      out.after = mute();
      run = await window.begin(38);
      await run(1);
      out.free = [mute(), g.audio.still, g.air.flying, g.invaded];
      const a = g.air,
        i = window.__input;
      let low = 1e9,
        lost = 0;
      for (const [x, z, yaw] of [
        [-300, -600, Math.PI],
        [-1400, -1500, -2.3],
        [700, -1500, 0.4],
        [-1900, -900, 3],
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
      a.tour(35, -600, 0, 500);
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
      out.place = document.querySelector('#s-map h2').textContent;
      return out;
    });
    check(
      'the town is grey and muffled in the war, less so once the beam is cut, and free of it afterwards',
      r.menu > 0.8 &&
        r.war[0] > 0.8 &&
        r.war[1] === 100 &&
        r.after > 0.3 &&
        r.after < 0.5 &&
        r.free[0] === 0 &&
        r.free[1] === 0 &&
        !r.free[3],
      JSON.stringify([r.menu, r.war, r.after, r.free]),
    );
    check(
      'the jet clears the mountains',
      r.free[2] && r.jet[0] > 4 && !r.jet[1],
      JSON.stringify(r.jet),
    );
    check(
      'jumping out over the old town ends well',
      r.land.every(Boolean),
      JSON.stringify(r.land),
    );
    check('the map is headed Xanthi', r.place === 'Ξάνθη', r.place);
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
