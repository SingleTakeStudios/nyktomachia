// Captures key moments for visual review and the README.  Usage: [UI=el] node gallery.mjs <outDir> [name ...]
import {launch} from './browser.mjs';
import {mkdirSync} from 'node:fs';
const [out = 'tests/e2e/shots', ...only] = process.argv.slice(2);
mkdirSync(out, {recursive: true});
const b = await launch();
const {page, errors} = await b.player('/', {
  settings: {quality: 'high', language: process.env.UI ?? 'en'},
});
await page.waitForSelector('#s-main.on', {timeout: 45000});
await page.waitForTimeout(1500);
const shot = n => page.screenshot({path: `${out}/${n}.png`});
await page.evaluate(() => {
  window.sv = m => ({
    v: 2,
    hero: 'danae',
    mission: m,
    x: -290,
    z: 2440,
    hour: 9,
    cash: 1240,
    health: 100,
    armor: 60,
    ammo: {rifle: 200, launcher: 18, arc: 90},
    weapons: ['pistol', 'rifle', 'launcher', 'arc'],
    grenades: 4,
    upgrades: {},
    visited: ['hq', 'coral'],
    stats: {},
    savedAt: 1,
  });
});
const go = async (m, f) => {
  await page.evaluate(
    ([m, f]) => {
      window.__start('danae', window.sv(m));
      window.__input.enabled = true;
      new Function('g', 'i', f)(window.__game, window.__input);
    },
    [m, f],
  );
  await page.waitForTimeout(200);
  const b = /i\.buttons=(\d)/.exec(f);
  if (b)
    await page.evaluate(b => {
      window.__input.locked = true;
      window.__input.buttons = b;
    }, +b[1]);
}; // pointer lock clears held buttons, so press them afterwards
const S = {
  menu: async () => {},
  newgame: async () => {
    await page.evaluate(() => window.__ui.show('hero'));
    await page.waitForTimeout(500);
  },
  allies: async () => {
    await go(
      7,
      "const m=g.missions; m.begin(); m.step=m.mission.steps.findIndex(s=>s.squad)-1; m.next(); g.settings.difficulty='story'; g.world.sky.hour=17.2; const p=g.player.pos; for (let k=0;k<4;k++) g.aliens.spawn(k%2?'brute':'grunt',p.x+Math.sin(g.cam.yaw)*20+k*3-5,p.z+Math.cos(g.cam.yaw)*20+k*2);",
    );
    await page.waitForTimeout(3200);
  },
  handover: async () => {
    for (const [m, n] of [
      [0, 'a'],
      [2, 'b'],
    ]) {
      await go(
        m,
        'g.scenes.skip(); if (!g.missions.active) g.missions.begin();',
      );
      await page.waitForTimeout(500);
      const cam = a =>
        page.evaluate(a => {
          const g = window.__game,
            c = g.customers.list[0],
            p = g.player.pos;
          g.cam.update = () => {
            g.camera.position.set(
              (c.pos.x + p.x) / 2 + a,
              p.y + 1.7,
              (c.pos.z + p.z) / 2 + a * 0.35,
            );
            g.camera.lookAt(
              (c.pos.x + p.x) / 2,
              p.y + 1.05,
              (c.pos.z + p.z) / 2,
            );
          };
        }, a);
      await page.evaluate(() => {
        const g = window.__game,
          q = g.missions;
        q.step = q.mission.steps.findIndex(s => s.do === 'deliver') - 1;
        q.next();
        const t = q.current.at,
          f = q.current.item === 'beacon' ? 1 : -1;
        g.partner.leaveSeat();
        g.player.teleport(t[0], t[1] + 1.6 * f, f > 0 ? Math.PI : 0);
        g.partner.teleport(t[0] - 2, t[1] + 3 * f);
        g.voice.clear();
      });
      await page.waitForTimeout(900);
      await cam(3.4);
      await page.waitForTimeout(300);
      await shot('handover_' + n + '1');
      await page.evaluate(() => {
        const g = window.__game,
          t = g.missions.current.at;
        g.player.teleport(t[0], t[1], g.player.yaw);
      });
      await page.waitForTimeout(1500);
      await shot('handover_' + n + '2');
      await page.evaluate(() => {
        delete window.__game.cam.update;
      });
    }
  },
  rank: async () => {
    for (const [n, xp] of [
      ['a', 100],
      ['b', 1700],
      ['c', 5200],
    ]) {
      await go(5, 'return 0');
      await page.evaluate(xp => {
        const g = window.__game;
        g.career.reset(xp, 5);
        g.world.sky.hour = 11;
        g.placeCouple(320, 2461, 0);
        g.career.add(700);
      }, xp);
      await page.waitForTimeout(1300);
      await shot('rank_' + n);
    }
  },
  nitro: async () => {
    for (const k of ['sport', 'bike', 'van']) {
      await go(
        1,
        `g.world.sky.hour=17.6; const r=g.world.roads.nearestPoint(-1500,2450), y=r.yaw+Math.PI; g.placeCouple(r.x,r.z,y); const v=g.vehicles.spawn('${k}',r.x,r.z,y,'t'); g.player.enter(v,'driver'); g.partner.enter(v,'passenger'); v.s.vx=Math.sin(y)*30; v.s.vz=Math.cos(y)*30; g.cam.yaw=y; i.keys.add('KeyW'); i.keys.add('ShiftLeft')`,
      );
      await page.waitForTimeout(1300);
      await shot('nitro_' + k);
    }
    await page.evaluate(() => window.__input.keys.clear());
  },
  borrow: async () => {
    await go(4, 'g.world.sky.hour=11; g.placeCouple(312,2510,0);');
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      const g = window.__game,
        v = g.vehicles.list.find(c => c.owned);
      v.lane.speed = 0;
      g.player.teleport(
        v.s.x + Math.cos(v.s.yaw) * 2.2,
        v.s.z - Math.sin(v.s.yaw) * 2.2,
      );
      g.partner.teleport(g.player.pos.x + 2, g.player.pos.z);
      v.owned = false;
      g.pedestrians.handOver(v);
      g.player.enter(v, 'driver');
    });
    await page.waitForTimeout(700);
    await page.evaluate(() => {
      const g = window.__game,
        n = g.pedestrians.list.at(-1),
        v = g.player.vehicle;
      g.update = () => {};
      g.camera.position.set(
        n.pos.x + Math.sin(n.yaw + 0.5) * 4,
        n.pos.y + 1.7,
        n.pos.z + Math.cos(n.yaw + 0.5) * 4,
      );
      g.camera.lookAt(n.pos.x, n.pos.y + 1.1, n.pos.z);
      g.renderer.render?.(0);
    });
    await page.waitForTimeout(300);
  },
  delivery: async () => {
    await go(
      0,
      'g.scenes.skip(); g.player.teleport(-60, 2460); g.partner.teleport(-62,2459);',
    );
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const g = window.__game;
      while (g.missions.current.do !== 'deliver') g.missions.next();
      const t = g.missions.current.at;
      g.placeCouple(t[0] - 12, t[1] + 0.5, Math.PI / 2);
      g.callVehicle('van');
      g.cam.yaw = 1.2;
    });
    await page.waitForTimeout(1500);
  },
  bike: async () => {
    await go(
      1,
      "g.world.sky.hour=17.6; const r=g.world.roads.nearestPoint(-1500,2450); g.placeCouple(r.x,r.z,r.yaw+Math.PI); const v=g.vehicles.spawn('bike',r.x,r.z,r.yaw+Math.PI,'bike'); g.player.enter(v,'driver'); g.partner.enter(v,'passenger'); v.s.vx=Math.sin(v.s.yaw)*30; v.s.vz=Math.cos(v.s.yaw)*30; g.cam.yaw=v.s.yaw+.5; i.keys.add('KeyW')",
    );
    await page.waitForTimeout(700);
  },
  bikeside: async () => {
    await S.bike();
    await page.evaluate(() => {
      const g = window.__game;
      g.cam.yaw = g.player.vehicle.s.yaw + 1.6;
      g.cam.pitch = -0.05;
    });
    await page.waitForTimeout(150);
  },
  street: async () => {
    await go(
      0,
      'g.scenes.skip(); g.world.sky.hour=10; g.placeCouple(120,2461,1.57);',
    );
    await page.waitForTimeout(5000);
    await page.evaluate(() => {
      const g = window.__game,
        p =
          g.pedestrians.list.find(p => p.model === 'ped_suit_f') ??
          g.pedestrians.list[0];
      const x = p.pos.x + Math.sin(p.yaw) * 5,
        z = p.pos.z + Math.cos(p.yaw) * 5;
      g.player.teleport(x, z, p.yaw + Math.PI);
      g.partner.teleport(x + 1.5, z);
      g.cam.yaw = p.yaw + Math.PI;
      g.cam.snap();
    });
    await page.waitForTimeout(500);
  },
  caraim: async () => {
    await go(
      4,
      "g.world.sky.hour=15; const v=g.vehicles.spawn('pickup',120,2553,1.57,'t'); g.player.enter(v,'driver'); g.partner.enter(v,'passenger'); g.cam.yaw=1.9; i.buttons=4; i.locked=true;",
    );
    await page.waitForTimeout(900);
  },
  carside: async () => {
    for (const [k, y] of [
      ['van', 0],
      ['coupe', 1],
      ['pickup', 2],
    ]) {
      await go(
        4,
        `g.world.sky.hour=11; const v=g.vehicles.spawn('${k}',320,2461,0,'t'); g.player.enter(v,'driver'); g.partner.enter(v,'passenger'); g.cam.yaw=1.9; i.buttons=4;`,
      );
      await page.waitForTimeout(900);
      await shot('carside_' + k);
    }
  },
  cockpit: async () => {
    for (const k of [
      'van',
      'coupe',
      'sport',
      'suv',
      'pickup',
      'police',
      'bike',
    ])
      for (const armed of k === 'coupe' || k === 'van' || k === 'bike'
        ? [0, 1]
        : [0]) {
        await go(
          armed ? 4 : 1,
          `g.world.sky.hour=11; const r=g.world.roads.nearestPoint(-1500,2450); g.placeCouple(r.x,r.z,r.yaw); const v=g.vehicles.spawn('${k}',r.x,r.z,r.yaw,'t'); g.player.enter(v,'driver'); g.partner.enter(v,'passenger'); v.s.vx=Math.sin(r.yaw)*12; v.s.vz=Math.cos(r.yaw)*12; g.cam.yaw=r.yaw+${armed ? 0.5 : 0}; i.buttons=4;`,
        );
        await page.evaluate(() => {
          window.__input.keys.add('KeyD');
          window.__input.keys.add('KeyW');
        });
        await page.waitForTimeout(500);
        await shot(`cockpit_${k}${armed ? '_armed' : ''}`);
        if (k === 'bike') {
          await page.evaluate(() => {
            window.__input.keys.delete('KeyD');
          });
          await page.waitForTimeout(1600);
          await shot(`cockpit_straight${armed}`);
        }
        if (k === 'van') {
          await page.evaluate(() => {
            const g = window.__game;
            window.__input.keys.delete('KeyD');
            g.cam.yaw = g.player.vehicle.s.yaw - 1.3;
          });
          await page.waitForTimeout(250);
          await shot(`cockpit_side${armed}`);
          await page.evaluate(() => {
            const g = window.__game;
            g.swapHero();
          });
          await page.waitForTimeout(700);
          await shot(`cockpit_seat${armed}`);
          await page.evaluate(() => {
            window.__input.buttons = 0;
          });
          await page.waitForTimeout(500);
          await shot(`cockpit_released${armed}`);
        }
      }
  },
  run: async () => {
    await go(
      4,
      "g.world.sky.hour=11; g.placeCouple(320,2461,0); g.arsenal.current='rifle'; g.cam.yaw=2.4; i.keys.add('KeyW'); i.keys.add('ShiftLeft')",
    );
    await page.waitForTimeout(1500);
  },
  shotgun: async () => {
    await go(
      4,
      "g.world.sky.hour=11; g.arsenal.give('shotgun'); g.arsenal.current='shotgun'; g.placeCouple(320,2461,0); g.partner.teleport(317,2462); g.cam.yaw=.02; i.buttons=4; i.locked=true; i.keys.add('KeyA')",
    );
    await page.waitForTimeout(900);
  },
  combat: async () => {
    await go(
      4,
      "g.missions.prepare(4); g.placeCouple(320,2461,0); g.world.sky.hour=17.9; for (const [k,x,z] of [['grunt',312,2482],['grunt',320,2488],['brute',328,2494],['drone',316,2490],['walker',326,2502]]) g.aliens.spawn(k,x,z); g.settings.difficulty='story'; g.cam.yaw=.02; g.cam.pitch=-.03; i.buttons=5; i.locked=true;",
    );
    await page.waitForTimeout(1300);
    await page.evaluate(() => {
      const g = window.__game;
      g.combat.explode(
        g.player.pos.clone().set(330, g.player.pos.y + 1, 2487),
        6,
        0,
        true,
      );
    });
    await page.waitForTimeout(160);
  },
  spire: async () => {
    await go(
      5,
      "g.world.sky.hour=19.3; g.placeCouple(-3215,285,-2.36); g.aliens.spawn('walker',-3235,262); g.aliens.spawn('grunt',-3228,270); g.cam.pitch=.12;",
    );
    await page.waitForTimeout(1200);
  },
  arrival: async () => {
    await go(
      3,
      "g.missions.active=false; g.placeCouple(-1138,362,0); g.world.sky.hour=17.4; void g.playScene('arrival');",
    );
    await page.waitForTimeout(3000);
    await shot('arrival1');
    await page.waitForTimeout(6500);
    await shot('arrival2');
    await page.waitForTimeout(5000);
  },
  titan: async () => {
    await go(
      6,
      "g.world.sky.hour=20; g.placeCouple(2850,-2085,0); g.aliens.spawn('titan',2852,-2060); g.cam.pitch=.06;g.settings.difficulty='story';",
    );
    await page.waitForTimeout(1300);
  },
  nightdrive: async () => {
    await go(
      4,
      "g.world.sky.hour=21.6; g.placeCouple(120,2550,1.57); const v=g.callVehicle('van'); v.s.x=130; v.s.z=2553; v.s.yaw=Math.PI/2; g.player.enter(v,'driver'); g.partner.enter(v,'passenger'); g.cam.yaw=1.4; i.keys.add('KeyW')",
    );
    await page.waitForTimeout(2200);
  },
  finale: async () => {
    await go(
      7,
      "g.missions.active=false; g.world.sky.hour=6; g.placeCouple(1450,720,-1.6); void g.playScene('finale');",
    );
    await page.waitForTimeout(8500);
    await shot('finale1');
    await page.waitForTimeout(6000);
  },
  map: async () => {
    await go(5, 'return 0');
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__ui.show('map'));
    await page.waitForTimeout(400);
  },
  shop: async () => {
    await go(8, "g.useMailbox({id:'hq',name:'Pelekanos HQ'})");
    await page.waitForTimeout(500);
  },
  about: async () => {
    await page.evaluate(() => window.__ui.show('about'));
    await page.waitForTimeout(500);
  },
  settings: async () => {
    await page.evaluate(() => window.__ui.show('settings'));
    await page.waitForTimeout(500);
  },
};
for (const [n, f] of Object.entries(S))
  if (!only.length || only.includes(n)) {
    try {
      await page.evaluate(() => {
        const i = window.__input;
        i.keys.clear();
        i.buttons = 0;
        i.locked = false;
      });
      await f();
      await shot(n);
    } catch (e) {
      console.log('ERR', n, String(e).slice(0, 300));
    }
  }
console.log(
  [...new Set(errors)].slice(0, 5).join('\n---\n') || 'no page errors',
);
await b.close();
process.exit(0);
