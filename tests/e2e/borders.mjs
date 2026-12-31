// The plasma walls and the flights between the regions: solid walls, the second mothership, and the whole chain island, Athens, Thessaloniki, Serres, Xanthi and back.
// Usage: node tests/e2e/borders.mjs [folder for pictures, or ''] [part]
import {few, launch} from './browser.mjs';
const b = await launch(),
  out = process.argv[2];
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
const quality = out ? 'high' : 'low',
  size = out ? {width: 1280, height: 720} : {width: 320, height: 180};
const tools = () => {
  window.stepper = async (s, f) => {
    const g = window.__game,
      step = Object.getPrototypeOf(g).update.bind(g);
    g.update = () => {};
    for (let i = 0; i < s * 30; i++) {
      if (f?.()) break;
      step(1 / 30);
      if (i % 40 === 0) await new Promise(q => setTimeout(q));
    }
    delete g.update;
  };
};
const ram = (page, hyper = false, high = 500) =>
  page.evaluate(
    async ([hyper, high]) => {
      // flies at the wall on a dozen bearings and reports the furthest it got
      const g = window.__game,
        L = await import('/src/world/links.ts');
      let far = -1e9,
        gone = 0,
        worst = 900,
        top = 0;
      const i = window.__input,
        own = i.down.bind(i);
      if (hyper) i.down = a => a === 'hyper' || own(a);
      g.borders.isOpen = () => false; // a jet that slides along the wall would leave through an open gate
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * 6.283 + 0.13;
        let x = Math.sin(a) * L.RING,
          z = Math.cos(a) * L.RING;
        if (L.EDGE < 3000) {
          const m = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
          x = (Math.sin(a) / m) * L.EDGE;
          z = (Math.cos(a) / m) * L.EDGE;
        }
        if (L.gateAt(x, z)) continue;
        g.air.tour(x * 0.88, z * 0.88, a, high);
        const j = g.player.vehicle;
        g.cam.yaw = j.s.yaw = Math.atan2(x, z);
        j.flight.speed = hyper ? 2000 : 200;
        await window.stepper(12, () => {
          if (!g.air.jet) {
            gone++;
            return true;
          }
          far = Math.max(far, L.rim(j.s.x, j.s.z).out);
          top = Math.max(top, j.flight.speed);
          return false;
        });
        worst = Math.min(worst, j.health);
      }
      delete g.borders.isOpen;
      i.down = own;
      return {
        far: Math.round(far),
        gone,
        worst: Math.round(worst),
        top: Math.round(top),
      };
    },
    [hyper, high],
  );
const cross = async (page, to, land = to) => {
  // through the open gate, the way a player does it
  await page.evaluate(async to => {
    window.before = true;
    const g = window.__game,
      L = await import('/src/world/links.ts'),
      q = L.HERE.find(v => v.to === to),
      n = L.rim(q.x, q.z);
    g.air.tour(q.x - n.nx * 700, q.z - n.nz * 700, Math.atan2(n.nx, n.nz), 300);
    g.cam.pitch = 0;
  }, to);
  await page.waitForFunction(
    to =>
      !window.before &&
      sessionStorage.getItem('nyktomachia.region') === to &&
      window.__game &&
      window.__game.air.flying &&
      !document.querySelector('.screen.on'),
    land,
    {timeout: 60000},
  );
  await page.waitForTimeout(400);
  await page.evaluate(tools);
  return page.evaluate(async () => {
    const g = window.__game,
      C = await import('/src/config.ts');
    return {
      region: C.REGION,
      flying: g.air.flying,
      both: g.partner.vehicle === g.player.vehicle,
      cash: g.cash,
      mission: g.missions.index,
      active: g.missions.active,
      waiting: g.missions.waiting,
      inside:
        (await import('/src/world/links.ts')).rim(
          g.player.pos.x,
          g.player.pos.z,
        ).out < 0,
    };
  });
};
const shot = async (page, n) => {
  if (out)
    await page.screenshot({path: `${out}/${n}.jpg`, type: 'jpeg', quality: 88});
};
const story = page =>
  page.evaluate(async () => {
    const g = window.__game,
      C = await import('/src/config.ts'),
      L = await import('/src/world/links.ts');
    return {
      region: C.REGION,
      story: g.story,
      index: g.missions.index,
      war: g.invaded,
      ship: g.scenes.ship.visible,
      level: g.career.now.level,
      open: L.HERE.filter(q => g.borders.isOpen(q))
        .map(q => q.to)
        .join(),
    };
  });
const ready = (page, to) =>
  page
    .waitForFunction(
      to =>
        sessionStorage.getItem('nyktomachia.region') === to &&
        window.__game?.player &&
        document.querySelector('.screen.on') === null &&
        !window.before,
      to,
      {timeout: 60000},
    )
    .then(() => page.waitForTimeout(500));
const small = page =>
  page.evaluate(async () => {
    const g = window.__game,
      f = g.borders.fleet,
      s = f.ships.find(q => q.spec.door);
    g.air.tour(s.spec.x * 0.2, s.spec.z * 0.2, Math.PI, 600);
    await window.stepper(0.3);
    const x = g.air.targets.find(q => q.kind === 'small' && q.id === s.spec.id),
      full = x.health;
    g.air.damage(x, 500, x.pos.clone());
    const hurt = full - x.health;
    if (f.exposed) {
      g.air.damage(x, 9999, x.pos.clone());
      const shut = !f.isGone(s.spec.id);
      await window.stepper(3);
      g.air.tour(0, 0, 0, 600);
      await window.stepper(10);
      if (!shut || g.player.down)
        throw Error(
          'the gate opens with the blast, and whoever is far away lives',
        );
    }
    return {
      hurt,
      down: f.isDown(s.spec.id),
      seen: s.mesh.visible,
      left: f.left,
    };
  });
const parts = {
  /** One story through all regions: old saves of single regions are joined, and what was done stays done wherever they fly. */
  async story() {
    const {page, errors} = await b.player('/', {
      viewport: size,
      settings: {quality, language: 'en'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(() => {
      const sv = (mission, x, z, more) =>
        JSON.stringify({
          v: 2,
          hero: 'nikos',
          mission,
          x,
          z,
          hour: 9,
          cash: 100,
          health: 100,
          armor: 0,
          ammo: {rifle: 50},
          weapons: ['pistol', 'rifle'],
          grenades: 1,
          upgrades: {},
          visited: [],
          stats: {},
          savedAt: 1,
          xp: 40,
          ...more,
        });
      localStorage.setItem(
        'nyktomachia.save.athens',
        sv(0, -590, 60, {cash: 900}),
      );
      localStorage.setItem('nyktomachia.save.thessaloniki', sv(1, 13, 716));
      sessionStorage.clear();
    });
    await page.reload();
    await page.waitForSelector('#s-main.on [data-act=continue]', {
      timeout: 60000,
    });
    const one = await page.evaluate(() => [
      Object.keys(localStorage)
        .filter(k => /save/.test(k))
        .join(),
      JSON.parse(localStorage.getItem('nyktomachia.save')),
      document.querySelectorAll('[data-act=episode]').length,
    ]);
    check(
      'old saves of the regions become one',
      one[0] === 'nyktomachia.save' &&
        one[1].mission === 21 &&
        one[1].region === 'thessaloniki' &&
        one[1].cash === 900 &&
        one[2] === 0,
      JSON.stringify([one[0], one[1].mission, one[1].region]),
    );
    await page.evaluate(() => {
      window.before = true;
    });
    await page.click('[data-act=continue]');
    await ready(page, 'thessaloniki');
    await page.evaluate(tools);
    const a = await story(page);
    check(
      'Continue goes to the right region, with the rank they have earned',
      a.region === 'thessaloniki' &&
        a.story === 21 &&
        a.index === 1 &&
        a.level === 11,
      JSON.stringify(a),
    );
    await cross(page, 'athens');
    const c = await story(page);
    check(
      'Athens is still free, and the way back to Thessaloniki open',
      c.story === 21 &&
        c.index === 6 &&
        !c.war &&
        !c.ship &&
        c.open === 'island,thessaloniki',
      JSON.stringify(c),
    );
    await cross(page, 'island');
    const d = await story(page);
    check(
      'and so is the island',
      d.story === 21 &&
        d.index === 14 &&
        !d.war &&
        !d.ship &&
        d.open === 'athens',
      JSON.stringify(d),
    );
    await cross(page, 'athens');
    await cross(page, 'thessaloniki');
    const e = await story(page),
      kept = () =>
        page.evaluate(() => {
          const s = JSON.parse(localStorage.getItem('nyktomachia.save'));
          return `${s.mission} ${s.region}`;
        });
    check(
      'back in Thessaloniki the story goes on where it was',
      e.story === 21 &&
        e.index === 1 &&
        e.war &&
        (await kept()) === '21 thessaloniki',
      JSON.stringify([e, await kept()]),
    );
    const pick = async (id, to) => {
      await page.evaluate(() => {
        window.before = true;
        window.__ui.show('pause');
      });
      await page.click('#pause-nav [data-act=missions]');
      await page.click(`#missions [data-mission="${id}"][data-region=${to}]`);
      await ready(page, to);
      return story(page);
    };
    const f = await pick('15', 'athens'),
      g = await pick('23', 'thessaloniki'),
      h = await pick('7', 'island');
    check(
      'the mission list reaches every region, with the right rank',
      f.story === 15 &&
        f.index === 1 &&
        f.level === 8 &&
        g.index === 3 &&
        g.level === 11 &&
        h.index === 7 &&
        h.level === 4 &&
        (await kept()) === '21 thessaloniki',
      JSON.stringify([f, g, h]),
    );
    await pick(
      await page.evaluate(
        async () => `${(await import('/src/config.ts')).STORY}`,
      ),
      'athens',
    );
    const w = await story(page);
    check(
      'free roam in Athens after the story',
      w.index === 6 && !w.war && w.open === 'island,thessaloniki,cairo',
      JSON.stringify(w),
    );
    await page.evaluate(() => {
      window.__ui.show('pause');
      for (const q of [
        '#pause-nav [data-act=quit]',
        '#main-nav [data-go=hero]',
      ])
        document.querySelector(q).click();
      window.before = true;
      document.querySelector('[data-hero=danae]').click();
    });
    await ready(page, 'island');
    const n = await story(page);
    check(
      'a new game begins on the island, from the first mission',
      n.story === 0 && n.level === 1 && !n.war,
      JSON.stringify(n),
    );
    return errors;
  },
  async island() {
    const {page, errors} = await b.player('/', {
      viewport: size,
      settings: {quality, language: 'en'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    const start = i =>
      page.evaluate(async i => {
        const M = await import('/src/story/missions.ts');
        window.__start('danae', {...M.practice(i, 'danae'), cash: 7777});
      }, i);
    await start(2);
    await page.waitForTimeout(300);
    check(
      'no wall before the war',
      await page.evaluate(() => !window.__game.borders.wall.mesh.visible),
    );
    await start(13);
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const g = window.__game;
      g.scenes.abort();
      g.missions.active = false;
      g.missions.hold = true; /* or the mission would drive them to the airfield */
    });
    const r = await ram(page);
    check(
      'the wall of the island is solid',
      r.far < 1 && r.far > -40 && !r.gone,
      JSON.stringify(r),
    );
    const h = await ram(page, true);
    check(
      'and holds at hyper speed',
      h.far < 1 && !h.gone && h.top > 1400,
      JSON.stringify(h),
    );
    const shut = await page.evaluate(async () => {
      const g = window.__game,
        L = await import('/src/world/links.ts'),
        q = L.HERE[0];
      g.missions.active = false;
      const d = Math.hypot(q.x, q.z);
      g.air.tour(
        (q.x * (d - 500)) / d,
        (q.z * (d - 500)) / d,
        Math.atan2(q.x, q.z),
        300,
      );
      let far = -1e9;
      const j = g.player.vehicle;
      await window.stepper(8, () => {
        far = Math.max(far, L.rim(j.s.x, j.s.z).out);
      });
      return [far, g.scenes.far && g.scenes.ship.visible];
    });
    check(
      'the way to Athens is shut while the second mothership is there',
      shut[0] < 1 && shut[1],
      JSON.stringify(shut),
    );
    if (out) {
      await page.evaluate(() =>
        window.__game.air.tour(-900, -300, Math.atan2(-7200, -3480), 700),
      );
      await page.waitForTimeout(1800);
      await shot(page, 'b1');
      await page.evaluate(() => {
        window.__game.air.tour(6800, 6900, 0.78, 500);
      });
      await page.waitForTimeout(1500);
      await shot(page, 'b2');
      await page.evaluate(() => {
        window.__game.air.tour(-3900, -5400, Math.atan2(-3300, 1920), 1500);
        window.__ui.show('map');
      });
      await page.waitForTimeout(400);
      await shot(page, 'b3');
      await page.evaluate(() => window.__ui.show(null));
    }
    const fall = await page.evaluate(async () => {
      const g = window.__game;
      g.air.tour(-3400, -1700, Math.atan2(-7200, -3480), 900);
      g.borders.breakOpen();
      await window.stepper(8);
      return g.scenes.ship.position.y;
    });
    await page.waitForTimeout(150);
    await shot(page, 'b4');
    await page.evaluate(() => window.stepper(10));
    check(
      'the second mothership falls four kilometres, is swallowed, and the wall opens',
      fall < 6900 &&
        fall > 5900 &&
        (await page.evaluate(
          () =>
            !window.__game.scenes.ship.visible &&
            window.__game.borders.wall.open(0) === 1,
        )),
    );
    await start(14);
    await page.waitForTimeout(300);
    if (out) {
      await page.evaluate(() =>
        window.__game.air.tour(-7600, -3680, Math.atan2(-7200, -3480), 500),
      );
      await page.waitForTimeout(1500);
      await shot(page, 'b5');
    }
    const a = await cross(page, 'athens');
    check(
      'island to Athens by air, the money comes along, the story waits',
      a.region === 'athens' &&
        a.flying &&
        a.both &&
        a.cash >= 7777 &&
        !a.active &&
        a.waiting &&
        a.inside,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b6');
    const land = await page.evaluate(async () => {
      const g = window.__game;
      g.air.eject(g.player.vehicle);
      await window.stepper(50, () => g.missions.active);
      return [g.missions.active, g.missions.mission.id];
    });
    check(
      'the story of Athens begins on landing',
      land[0] && land[1] === 'a1',
      land.join(),
    );
    await page.evaluate(() => {
      window.__game.scenes.skip();
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      window.__game.missions.reset();
    });
    const c = await cross(page, 'island');
    check(
      'Athens back to the island',
      c.region === 'island' &&
        c.flying &&
        c.inside &&
        c.mission === 14 &&
        c.cash >= 7777,
      JSON.stringify(c),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b7');
    const safe = await page.evaluate(() => {
      const s = window.__game.snapshot();
      return window.__game.world.height(s.x, s.z);
    });
    check(
      'saving in mid-air leaves them on solid ground',
      safe > 3,
      safe.toFixed(1),
    );
    return errors;
  },
  async athens() {
    const {page, errors} = await b.player('/?region=athens', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    const start = i =>
      page.evaluate(async i => {
        const M = await import('/src/story/missions.ts');
        window.__start('nikos', {...M.practice(14 + i, 'nikos'), cash: 5555});
      }, i);
    await start(1);
    await page.waitForTimeout(400);
    const r = await ram(page);
    check(
      'the wall of Athens is solid',
      r.far < 1 && r.far > -40 && !r.gone,
      JSON.stringify(r),
    );
    const h = await ram(page, true);
    check(
      'and holds at hyper speed',
      h.far < 1 && !h.gone && h.top > 700,
      JSON.stringify(h),
    );
    const shut = await page.evaluate(async () => {
      const g = window.__game,
        L = await import('/src/world/links.ts'),
        q = L.HERE.find(v => v.to === 'thessaloniki');
      g.air.tour(q.x, q.z + 500, Math.PI, 300);
      let far = -1e9;
      const j = g.player.vehicle;
      await window.stepper(8, () => {
        far = Math.max(far, L.rim(j.s.x, j.s.z).out);
      });
      return far;
    });
    check(
      'Thessaloniki is shut until Athens is free',
      shut < 1,
      shut.toFixed(1),
    );
    const safe = await small(page);
    check(
      'the big mothership shields the small ones',
      safe.hurt === 0 && !safe.down && safe.seen && safe.left === 4,
      JSON.stringify(safe),
    );
    await start(6);
    await page.waitForTimeout(400);
    check(
      'a small mothership still holds the gate',
      await page.evaluate(async () => {
        const L = await import('/src/world/links.ts');
        return !window.__game.borders.isOpen(
          L.HERE.find(v => v.to === 'thessaloniki'),
        );
      }),
    );
    const down = await small(page);
    check(
      'shot down, it falls and opens the gate',
      down.hurt > 0 &&
        down.down &&
        !down.seen &&
        down.left === 3 &&
        (await page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'thessaloniki'),
          );
        })),
      JSON.stringify(down),
    );
    await page.waitForTimeout(400);
    if (out) {
      await page.evaluate(() =>
        window.__game.air.tour(-600, -1300, Math.PI, 260),
      );
      await page.waitForTimeout(1500);
      await shot(page, 'b8');
      await page.evaluate(() => {
        const g = window.__game;
        g.placeCouple(2380, 300, 1.57);
      });
      await page.waitForTimeout(700);
      await shot(page, 'b9');
    }
    const a = await cross(page, 'thessaloniki');
    check(
      'Athens to Thessaloniki by air',
      a.region === 'thessaloniki' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b10');
    const c = await cross(page, 'athens');
    check(
      'Thessaloniki back to Athens',
      c.region === 'athens' && c.flying && c.inside && c.mission === 6,
      JSON.stringify(c),
    );
    return errors;
  },
  async serres() {
    const {page, errors} = await b.player('/?region=thessaloniki', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(26, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'serres'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to Serres until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'serres');
    check(
      'Thessaloniki to Serres by air',
      a.region === 'serres' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b10');
    const r = await ram(page, true);
    check(
      'the wall of Serres holds at hyper speed',
      r.far < 1 && !r.gone && r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'thessaloniki');
    check(
      'Serres back to Thessaloniki',
      c.region === 'thessaloniki' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async xanthi() {
    const {page, errors} = await b.player('/?region=serres', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(32, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'xanthi'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to Xanthi until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'xanthi');
    check(
      'Serres to Xanthi by air',
      a.region === 'xanthi' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b13');
    const r = await ram(page, true);
    check(
      'the wall of Xanthi holds at hyper speed',
      r.far < 1 && !r.gone && r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'serres');
    check(
      'Xanthi back to Serres',
      c.region === 'serres' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async istanbul() {
    const {page, errors} = await b.player('/?region=xanthi', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(38, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'istanbul'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to Istanbul until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'istanbul');
    check(
      'Xanthi to Istanbul by air',
      a.region === 'istanbul' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b16');
    const r = await ram(page, true);
    check(
      'the wall of Istanbul holds at hyper speed',
      r.far < 1 && !r.gone && r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'xanthi');
    check(
      'Istanbul back to Xanthi',
      c.region === 'xanthi' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async moscow() {
    const {page, errors} = await b.player('/?region=istanbul', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(44, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'moscow'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the north holds the gate to Moscow until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'moscow');
    check(
      'Istanbul to Moscow by air',
      a.region === 'moscow' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b19');
    const r = await ram(page, true);
    check(
      'the wall of Moscow holds at hyper speed',
      r.far < 1 && !r.gone && r.top > 700,
      JSON.stringify(r),
    );
    if (out) {
      await page.evaluate(() => window.__ui.show('map'));
      await page.waitForTimeout(300);
      await shot(page, 'b21');
      await page.evaluate(() => window.__ui.show(null));
    }
    const c = await cross(page, 'istanbul');
    check(
      'Moscow back to Istanbul',
      c.region === 'istanbul' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async tbilisi() {
    const {page, errors} = await b.player('/?region=moscow', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(50, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'tbilisi'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to Tbilisi until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'tbilisi');
    check(
      'Moscow to Tbilisi by air',
      a.region === 'tbilisi' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b22');
    const r = await ram(page, true);
    check(
      'the wall of Tbilisi holds at hyper speed',
      r.far < 1 && !r.gone && r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'moscow');
    check(
      'Tbilisi back to Moscow',
      c.region === 'moscow' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async dubai() {
    const {page, errors} = await b.player('/?region=tbilisi', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(53, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'dubai'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the south holds the gate to Dubai until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'dubai');
    check(
      'Tbilisi to Dubai by air',
      a.region === 'dubai' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b23');
    const r = await ram(page, true);
    check(
      'the wall of Dubai holds at hyper speed',
      r.far < 1 && !r.gone && r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'tbilisi');
    check(
      'Dubai back to Tbilisi',
      c.region === 'tbilisi' &&
        c.flying &&
        c.inside &&
        c.mission === 3 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async mumbai() {
    const {page, errors} = await b.player('/?region=dubai', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(59, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'mumbai'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to Mumbai until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'mumbai');
    check(
      'Dubai to Mumbai by air',
      a.region === 'mumbai' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b25');
    const r = await ram(page, true);
    check(
      'the wall of Mumbai holds at hyper speed',
      r.far < 1 && !r.gone && r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'dubai');
    check(
      'Mumbai back to Dubai',
      c.region === 'dubai' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async shanghai() {
    const {page, errors} = await b.player('/?region=mumbai', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(62, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'shanghai'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to Shanghai until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'shanghai');
    check(
      'Mumbai to Shanghai by air',
      a.region === 'shanghai' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b27');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of Shanghai holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'mumbai');
    check(
      'Shanghai back to Mumbai',
      c.region === 'mumbai' &&
        c.flying &&
        c.inside &&
        c.mission === 3 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async tokyo() {
    const {page, errors} = await b.player('/?region=shanghai', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(68, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'tokyo'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to Tokyo until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'tokyo');
    check(
      'Shanghai to Tokyo by air',
      a.region === 'tokyo' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b29');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of Tokyo holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'shanghai');
    check(
      'Tokyo back to Shanghai',
      c.region === 'shanghai' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async sydney() {
    const {page, errors} = await b.player('/?region=tokyo', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(74, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'sydney'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the south holds the gate to Sydney until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'sydney');
    check(
      'Tokyo to Sydney by air',
      a.region === 'sydney' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b31');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of Sydney holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'tokyo');
    check(
      'Sydney back to Tokyo',
      c.region === 'tokyo' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async antarctica() {
    const {page, errors} = await b.player('/?region=sydney', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(77, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'antarctica'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the south holds the gate to Antarctica until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'antarctica');
    check(
      'Sydney to Antarctica by air',
      a.region === 'antarctica' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b33');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of Antarctica holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'sydney');
    check(
      'Antarctica back to Sydney',
      c.region === 'sydney' &&
        c.flying &&
        c.inside &&
        c.mission === 3 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async rio() {
    const {page, errors} = await b.player('/?region=antarctica', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(78, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(L.HERE.find(v => v.to === 'rio'));
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to Rio de Janeiro until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'rio');
    check(
      'Antarctica to Rio de Janeiro by air',
      a.region === 'rio' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b35');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of Rio de Janeiro holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'antarctica');
    check(
      'Rio de Janeiro back to Antarctica',
      c.region === 'antarctica' &&
        c.flying &&
        c.inside &&
        c.mission === 1 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async sanfrancisco() {
    const {page, errors} = await b.player('/?region=rio', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(81, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'sanfrancisco'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the north holds the gate to San Francisco until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'sanfrancisco');
    check(
      'Rio de Janeiro to San Francisco by air',
      a.region === 'sanfrancisco' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b37');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of San Francisco holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'rio');
    check(
      'San Francisco back to Rio de Janeiro',
      c.region === 'rio' &&
        c.flying &&
        c.inside &&
        c.mission === 3 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async newyork() {
    const {page, errors} = await b.player('/?region=sanfrancisco', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(84, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'newyork'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to New York until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'newyork');
    check(
      'San Francisco to New York by air',
      a.region === 'newyork' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b39');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of New York holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'sanfrancisco');
    check(
      'New York back to San Francisco',
      c.region === 'sanfrancisco' &&
        c.flying &&
        c.inside &&
        c.mission === 3 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async london() {
    const {page, errors} = await b.player('/?region=newyork', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(90, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'london'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to London until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'london');
    check(
      'New York to London by air',
      a.region === 'london' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b41');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of London holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'newyork');
    check(
      'London back to New York',
      c.region === 'newyork' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async paris() {
    const {page, errors} = await b.player('/?region=london', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(93, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'paris'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the south holds the gate to Paris until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'paris');
    check(
      'London to Paris by air',
      a.region === 'paris' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b43');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of Paris holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'london');
    check(
      'Paris back to London',
      c.region === 'london' &&
        c.flying &&
        c.inside &&
        c.mission === 3 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async capetown() {
    const {page, errors} = await b.player('/?region=paris', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(99, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'capetown'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the south holds the gate to Cape Town until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'capetown');
    check(
      'Paris to Cape Town by air',
      a.region === 'capetown' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b45');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of Cape Town holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'paris');
    check(
      'Cape Town back to Paris',
      c.region === 'paris' &&
        c.flying &&
        c.inside &&
        c.mission === 6 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async nairobi() {
    const {page, errors} = await b.player('/?region=capetown', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(102, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'nairobi'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the east holds the gate to Nairobi until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'nairobi');
    check(
      'Cape Town to Nairobi by air',
      a.region === 'nairobi' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b47');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of Nairobi holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'capetown');
    check(
      'Nairobi back to Cape Town',
      c.region === 'capetown' &&
        c.flying &&
        c.inside &&
        c.mission === 3 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  async cairo() {
    const {page, errors} = await b.player('/?region=nairobi', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(105, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'cairo'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the north holds the gate to Cairo until it falls',
      !shut && down.down && down.left === 3 && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'cairo');
    check(
      'Nairobi to Cairo by air',
      a.region === 'cairo' &&
        a.flying &&
        a.both &&
        a.inside &&
        a.cash >= 5555 &&
        a.mission === 0 &&
        a.waiting,
      JSON.stringify(a),
    );
    await page.waitForTimeout(900);
    await shot(page, 'b49');
    const r = await ram(page, true, 655 /* above the towers */);
    check(
      'the wall of Cairo holds at hyper speed',
      r.far < 1 &&
        r.gone < 3 /* houses of 150 m stand near it */ &&
        r.top > 700,
      JSON.stringify(r),
    );
    const c = await cross(page, 'nairobi');
    check(
      'Cairo back to Nairobi',
      c.region === 'nairobi' &&
        c.flying &&
        c.inside &&
        c.mission === 3 &&
        (await open()),
      JSON.stringify(c),
    );
    return errors;
  },
  /** Athens once more: the walls are still there, and the gate to Cairo only opens from Cairo. From there the story does the travelling. */
  async finale() {
    const {page, errors} = await b.player('/?region=cairo', {
      viewport: size,
      settings: {quality, language: 'el'},
    });
    await page.waitForSelector('#s-main.on', {timeout: 60000});
    await page.evaluate(tools);
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(111, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const open = () =>
        page.evaluate(async () => {
          const L = await import('/src/world/links.ts');
          return window.__game.borders.isOpen(
            L.HERE.find(v => v.to === 'athens2'),
          );
        }),
      shut = await open(),
      down = await small(page);
    check(
      'the ship in the north holds the gate to Athens until it falls',
      !shut && down.down && (await open()),
      JSON.stringify([shut, down]),
    );
    const a = await cross(page, 'athens2');
    check(
      'Cairo to Athens by air',
      a.region === 'athens2' &&
        a.flying &&
        a.both &&
        a.cash >= 5555 &&
        a.mission === 0,
      JSON.stringify(a),
    );
    const s = await page.evaluate(() => {
      const g = window.__game;
      return {
        wall: g.borders.wall.mesh.visible,
        cage: g.world.sky.cage,
        ship: g.scenes.ship.visible,
        war: g.invaded,
        aliens: g.aliens.list.filter(q => q.alive).length,
      };
    });
    check(
      'the wall, but no ship and no war, and the sun still caged',
      s.wall && !s.ship && !s.war && s.cage === 1 && !s.aliens,
      JSON.stringify(s),
    );
    await shot(page, 'b51');
    const gates = await story(page);
    check(
      'three gates, and Cairo open from this side too',
      gates.open === 'island,thessaloniki,cairo',
      gates.open,
    );
    const t = await cross(page, 'thessaloniki');
    check(
      'Athens to Thessaloniki, as ever',
      t.region === 'thessaloniki' && t.inside,
      JSON.stringify(t),
    );
    const c = await cross(page, 'athens', 'athens2');
    check(
      'and back to the Athens the story has reached',
      c.region === 'athens2' && c.flying && c.inside,
      JSON.stringify(c),
    );
    const south = await cross(page, 'cairo');
    check(
      'back to Cairo through the same gate, without going round the world',
      south.region === 'cairo' && south.flying && south.inside,
      JSON.stringify(south),
    );
    await page.evaluate(async () => {
      const M = await import('/src/story/missions.ts');
      window.__start('nikos', {...M.practice(122, 'nikos'), cash: 5555});
    });
    await page.waitForTimeout(400);
    const home = await cross(page, 'athens2', 'home');
    check(
      'after the end of the story too: Cairo to Athens by air',
      home.region === 'home' && home.flying && home.both && home.inside,
      JSON.stringify(home),
    );
    const last = await story(page);
    check(
      'and all three gates are open there',
      last.open === 'island,thessaloniki,cairo',
      last.open,
    );
    await shot(page, 'b51-home');
    const coup = await page.evaluate(async () => {
      window.__game.missions.active = false;
      const g = window.__game;
      g.story = 122;
      g.flags.clear();
      g.setInvasion(false, true);
      g.borders.reset();
      await window.stepper(1);
      const f = g.borders.fleet,
        r = f.ships.find(q => q.rebel);
      return {
        sun: g.world.sky.cageTarget,
        wall: g.borders.wall.mesh.visible,
        rebels: f.ships.filter(q => q.rebel && q.mesh.visible).length,
        hit: f.exposed && !f.isDown(r.spec.id),
      };
    });
    check(
      'after the peace: the sun, the walls, and two ships of the unofficial army',
      coup.sun === 0 && coup.wall && coup.rebels === 2 && coup.hit,
      JSON.stringify(coup),
    );
    for (const [from, to, story] of [
      ['athens2', 'harbour', 112],
      ['harbour', 'factory', 115],
      ['factory', 'capital', 118],
      ['capital', 'home', 121],
    ]) {
      // the end of a mission takes them there by itself
      await page.goto(page.url().split('?')[0] + `?region=${from}`);
      await page.waitForSelector('#s-main.on', {timeout: 60000});
      await page.evaluate(async n => {
        window.before = true;
        const M = await import('/src/story/missions.ts');
        window.__start('nikos', {...M.practice(n, 'nikos'), cash: 5555}, true);
        await new Promise(r => setTimeout(r, 600));
        const g = window.__game,
          m = g.missions;
        if (g.cinematic) g.scenes.skip();
        await new Promise(r => setTimeout(r, 400));
        m.step = m.mission.steps.length - 1;
        m.next();
      }, story - 1);
      await ready(page, to);
      const r = await page.evaluate(async () => {
        const g = window.__game,
          C = await import('/src/config.ts');
        return {
          region: C.REGION,
          story: g.story,
          flying: g.air.flying,
          people: g.pedestrians.list?.length ?? 0,
          cars: g.vehicles.list.filter(v => !v.tag).length,
          cage: g.world.sky.cageTarget,
          ground:
            g.player.canopy ||
            Math.abs(
              g.player.pos.y - g.world.height(g.player.pos.x, g.player.pos.z),
            ) < 2,
        };
      });
      check(
        `${from} to ${to}, without a jet`,
        r.region === to &&
          r.story === story &&
          !r.flying &&
          r.ground &&
          (to === 'home' || (!r.people && !r.cars && r.cage === 0)),
        JSON.stringify(r),
      );
      await shot(page, `b52-${to}`);
    }
    return errors;
  },
};
const only = process.argv[3];
await few(
  Object.entries(parts)
    .filter(([n]) => !only || n === only)
    .map(([n, f]) => async () => {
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
