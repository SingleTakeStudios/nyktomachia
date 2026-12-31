// Thessaloniki: whoever has just arrived starts in the jet, and the story on landing; hyper speed is safe over the city; free roam stays playable, saves and continues; nobody ends up in the sea.
// Usage: node tests/e2e/thessaloniki.mjs [folder for a picture]
import {launch} from './browser.mjs';
const b = await launch(),
  {page, errors} = await b.player('/', {
    viewport: {width: 640, height: 360},
    settings: {quality: 'low', language: 'el'},
  });
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', name, more);
};
try {
  await page.waitForSelector('#s-main.on', {timeout: 60000});
  await page.evaluate(() => {
    localStorage.setItem(
      'nyktomachia.save',
      JSON.stringify({
        v: 2,
        hero: 'danae',
        mission: 20,
        region: 'thessaloniki',
        x: 13,
        z: 716,
        hour: 9,
        cash: 0,
        health: 100,
        armor: 0,
        ammo: {rifle: 200},
        weapons: ['pistol', 'rifle'],
        grenades: 0,
        upgrades: {},
        visited: [],
        stats: {},
        savedAt: 1,
        xp: 9000,
      }),
    );
    sessionStorage.clear();
  });
  await page.reload();
  await page.waitForSelector('#s-main.on [data-act=continue]', {
    timeout: 60000,
  });
  check(
    'the menu continues in Thessaloniki',
    /Θεσσαλονίκη/.test(await page.textContent('[data-act=continue]')) &&
      !!(await page.$('#main-nav [data-act=missions]')),
  );
  await page.click('[data-act=continue]');
  await page.waitForTimeout(1500);
  check(
    'the story waits while the couple are in the air',
    await page.evaluate(() => {
      const m = window.__game.missions;
      return m.index === 0 && !m.active && m.hold;
    }),
  );
  await page.evaluate(async () => {
    const M = await import('/src/story/missions.ts');
    window.__start('danae', M.practice(26, 'danae'));
  });
  await page.waitForTimeout(600);
  const r = await page.evaluate(async () => {
    const g = window.__game,
      step = Object.getPrototypeOf(g).update.bind(g),
      w = g.world,
      out = {};
    g.update = () => {};
    const run = async (s, f) => {
      for (let i = 0; i < s * 30; i++) {
        f?.();
        step(1 / 30);
        if (i % 60 === 0) await new Promise(q => setTimeout(q));
      }
    };
    {
      // the tour: in the air from the first frame, never into a roof, out by parachute, and up again
      const i = window.__input,
        a = g.air,
        roof = () =>
          Math.max(w.height(g.player.vehicle.s.x, g.player.vehicle.s.z), 0);
      out.air = [
        a.flying,
        g.partner.vehicle === g.player.vehicle,
        g.player.vehicle.s.y > 200,
      ];
      const j = g.player.vehicle;
      let fines = 0;
      g.events.on('pedHit', () => fines++);
      let low = 1e9,
        lost = 0;
      const far = [];
      i.moveY = 0;
      for (const [gas, pitch, yaw] of [
        [0, 0, 0.6],
        [0, -1.2, 0.6],
        [1, -1.2, 2.2],
        [-1, -1.2, -1.6],
        [0, -1.2, -0.8],
        [1, -0.5, 1.5],
      ]) {
        i.moveY = gas;
        g.cam.yaw = yaw;
        await run(12, () => {
          if (!a.jet) {
            lost++;
            return;
          }
          if (pitch) g.cam.pitch = pitch;
          low = Math.min(low, j.s.y - roof());
          far.push(Math.hypot(j.s.x, j.s.z));
          if (Math.hypot(j.s.x, j.s.z) > 2200)
            g.cam.yaw = Math.atan2(-j.s.x, -j.s.z);
          if (j.s.grounded) lost += 1000;
        });
      }
      i.moveY = 0;
      out.tour = [
        lost,
        Math.round(low),
        Math.round(j.health),
        Math.round(Math.max(...far)),
      ];
      {
        const h = g.player.vehicle,
          own = i.down.bind(i);
        let top = 0,
          least = 1e9,
          gone = 0;
        i.down = x => x === 'hyper' || own(x);
        for (const [pitch, yaw] of [
          [0, 0.4],
          [-1.2, 2],
          [-0.6, -2.4],
          [-1.2, -0.7],
          [0.4, 1.2],
        ]) {
          g.cam.yaw = yaw;
          await run(9, () => {
            if (!a.jet) {
              gone++;
              return;
            }
            g.cam.pitch = pitch;
            top = Math.max(top, h.flight.speed);
            least = Math.min(least, h.s.y - roof());
            if (h.s.grounded) gone += 1000;
          });
        }
        i.down = own;
        out.hyper = [
          gone,
          Math.round(top),
          Math.round(least),
          Math.round(h.health),
        ];
      }
      a.tour(2000, 0, 1.57);
      const k = g.player.vehicle;
      g.cam.pitch = 0;
      const y0 = k.s.y;
      let edge = 0;
      await run(4);
      out.fines = fines;
      out.level = Math.round(Math.abs(k.s.y - y0));
      await run(26, () => {
        edge = Math.max(edge, k.s.x);
      });
      out.edge = [
        Math.round(edge),
        k.health === 900,
        Math.hypot(k.s.x, k.s.z) < 3600,
      ];
      out.drops = [];
      for (const [x, z] of [
        [-590, 60],
        [338, -855],
        [-900, 1100],
        [1000, 1000],
        [-2900, 200],
        [2480, -2480],
      ]) {
        a.tour(x, z, 0.5);
        await run(0.5);
        i.hit.add('use');
        await run(0.1);
        i.hit.clear();
        const out1 = !g.player.vehicle;
        let s = 0;
        await run(45, () => {
          if (g.player.canopy || g.partner.canopy) s += 1 / 30;
        });
        const p = g.player.pos,
          v = g.vehicles.byTag('van');
        out.drops.push([
          out1,
          !g.player.down && !g.partner.down && g.player.health > 90,
          w.height(p.x, p.z) > 1.2 &&
            w.height(g.partner.pos.x, g.partner.pos.z) > 1.2,
          !w.collision.indoors(p.x, p.z),
          !!v && Math.hypot(v.s.x - p.x, v.s.z - p.z) < 70,
          !!g.vehicles.byTag('jet') &&
            !!(
              g.vehicles.byTag('jet').auto || g.vehicles.byTag('jet').s.grounded
            ) &&
            g.vehicles.byTag('jet').health > 800,
          w.roads.nearestPoint(p.x, p.z).dist < 16,
          Math.round(s),
          Math.round(p.x),
          Math.round(p.z),
        ]);
      }
      g.placeCouple(93, 748, 0);
      g.callVehicle('van');
    }
    await run(2);
    out.start = [
      !g.missions.active,
      !!g.vehicles.byTag('van'),
      g.missions.objective,
      !w.collision.indoors(g.player.pos.x, g.player.pos.z),
      w.height(g.player.pos.x, g.player.pos.z) > 2,
    ];
    // walk, run and roll straight at the water from the promenade and from Nikis Avenue
    const mv = {x: 0, z: 0},
      hero = g.player,
      own = hero.step.bind(hero);
    hero.step = (dt, it) =>
      own(dt, {
        ...it,
        mx: mv.x,
        mz: mv.z,
        run: true,
        jump: Math.random() < 0.05,
        roll: Math.random() < 0.02,
      });
    out.low = 99;
    out.moved = 0;
    for (const [x, z, a] of [
      [100, 900, -2.36],
      [-330, 420, -2.4],
      [280, 1292, -1.6],
      [-560, 120, -2.3],
    ]) {
      g.placeCouple(x, z, a);
      mv.x = Math.sin(a);
      mv.z = Math.cos(a);
      await run(14);
      out.moved = Math.max(
        out.moved,
        Math.hypot(hero.pos.x - x, hero.pos.z - z),
      );
      out.low = Math.min(out.low, hero.pos.y);
    }
    mv.x = mv.z = 0;
    hero.step = own;
    // drive off the quay: the van must come back to a street
    const q = w.roads.nearestPoint(-330, 400),
      v = g.vehicles.byTag('van');
    Object.assign(v.s, {
      x: q.x,
      z: q.z,
      y: w.height(q.x, q.z),
      yaw: -2.36,
      vx: 0,
      vz: 0,
    });
    hero.enter(v, 'driver');
    let deepest = 9;
    const p0 = {x: q.x, z: q.z};
    let sx = q.x,
      sz = q.z;
    while (w.height(sx, sz) > -3) {
      sx -= 0.7;
      sz += 0.7;
    }
    Object.assign(v.s, {x: sx, z: sz, y: 0});
    await run(5, () => {
      deepest = Math.min(deepest, w.height(v.s.x, v.s.z));
    });
    out.van = [
      deepest,
      w.height(v.s.x, v.s.z),
      Math.hypot(v.s.x - p0.x, v.s.z - p0.z),
    ];
    hero.leaveSeat();
    // a side job, delivered on foot
    g.placeCouple(93, 748, 0);
    g.missions.offerJob();
    const j = g.missions.job;
    out.job = !!j;
    const cash = g.cash;
    hero.teleport(j.x + 1, j.z + 0.5, 0);
    await run(6, () => {
      if (g.missions.job) hero.pos.set(j.x + 0.8, w.height(j.x, j.z), j.z);
    });
    out.paid = g.cash > cash;
    g.placeCouple(-600, 60, 0);
    await run(150);
    out.calm = [g.invaded, w.sky.cage > 0.9];
    out.people = g.pedestrians.list?.length ?? -1;
    out.cars = g.vehicles.list.length;
    out.saved = g.save();
    out.place = document.querySelector('#place')?.textContent ?? '';
    return out;
  });
  check(
    'a game starts in the jet, over the city',
    r.air.every(Boolean),
    JSON.stringify(r.air),
  );
  check(
    'the jet clears every roof, whatever the pilot does',
    r.tour[0] === 0 &&
      r.fines === 0 &&
      r.tour[1] > 4 &&
      r.tour[1] < 80 &&
      r.tour[2] === 900 &&
      r.tour[3] < 3700,
    JSON.stringify(r.tour),
  );
  check(
    'it flies level, and the plasma wall stops it at the edge of the map',
    r.level < 25 &&
      r.edge[0] > 2450 &&
      r.edge[0] < 2547 &&
      r.edge[1] &&
      r.edge[2],
    JSON.stringify([r.level, r.edge]),
  );
  check(
    'jumping out ends on a street with the van, even over the sea',
    r.drops.every(d => d.slice(0, 7).every(Boolean)),
    JSON.stringify(r.drops),
  );
  check(
    'no mission runs on the ground by the White Tower',
    r.start.every(Boolean),
    r.start[2],
  );
  check(
    'nobody can walk into the sea',
    r.low > 1 && r.moved > 8,
    `lowest ${r.low.toFixed(2)} m, moved ${r.moved.toFixed(0)} m`,
  );
  check(
    'a van that leaves the quay comes back to a street',
    r.van[0] < -1.1 && r.van[1] > 2,
    r.van.map(n => n.toFixed(1)).join(' '),
  );
  check('side jobs work', r.job && r.paid);
  check(
    'hyper speed passes Mach 2 and never hits a roof',
    r.hyper[0] === 0 && r.hyper[1] > 680 && r.hyper[2] > 4,
    JSON.stringify(r.hyper),
  );
  check(
    'after the story the invasion is over and the sun is still caged',
    !r.calm[0] && r.calm[1],
    JSON.stringify([r.calm, r.cars, r.people]),
  );
  if (process.argv[2]) {
    await page.evaluate(() => {
      delete window.__game.update;
      window.__ui.show('map');
    });
    await page.setViewportSize({width: 1280, height: 800});
    await page.waitForTimeout(500);
    await page.screenshot({
      path: `${process.argv[2]}/map.jpg`,
      type: 'jpeg',
      quality: 88,
    });
  }
  await page.reload();
  await page.waitForSelector('#s-main.on [data-act=continue]', {
    timeout: 60000,
  });
  await page.click('[data-act=continue]');
  await page.waitForTimeout(800);
  const at = await page.evaluate(() => [
    window.__game.player.pos.x,
    window.__game.player.pos.z,
    JSON.parse(localStorage.getItem('nyktomachia.save')).region,
  ]);
  check(
    'the game continues in the air above the place where it was saved',
    Math.hypot(at[0] + 600, at[1] - 60) < 160 &&
      (await page.evaluate(() => window.__game.air.flying)),
    JSON.stringify(at),
  );
} catch (e) {
  bad++;
  console.log('ERR', String(e).slice(0, 800));
}
if (errors.length) {
  bad++;
  console.log([...new Set(errors)].slice(0, 5).join('\n'));
}
await b.close();
process.exit(bad ? 1 : 0);
