// End-to-end checks for systems that cut across missions. Each check gets its own page; two run at a time.
import {launch} from './browser.mjs';
const b = await launch();
let bad = 0;
const manual = () => {
  const g = window.__game;
  window.stepGame = Object.getPrototypeOf(g).update.bind(g);
  g.update = () => {};
  window.run = async (s, each) => {
    for (let t = 0; t < s; t += 1 / 30) {
      if (each?.(t)) return t;
      window.stepGame(1 / 30);
      if (Math.round(t * 30) % 30 === 0) await new Promise(r => setTimeout(r));
    }
    return null;
  };
  window.sv = m => ({
    v: 2,
    hero: 'nikos',
    mission: m,
    x: -290,
    z: 2440,
    hour: 9,
    cash: 2000,
    health: 100,
    armor: 0,
    ammo: {rifle: 200},
    weapons: ['pistol', 'rifle'],
    grenades: 2,
    upgrades: {},
    visited: ['hq', 'coral'],
    stats: {},
    savedAt: 1,
    xp: 0,
  });
};
const T = {
  'after a switch the new hero talks, and a car waits for its engine':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          out = {ok: false, said: [], played: []};
        window.__start('nikos', window.sv(14));
        await window.run(4);
        g.voice.clear();
        g.voice.quiet = 0;
        const V = Object.getPrototypeOf(g.voice),
          was = V.play;
        V.play = function (id) {
          const r = was.call(this, id);
          if (id === 'b_swap') out.said.push(this.speaker, g.player.id);
          return r;
        };
        g.swapHero();
        await window.run(0.2);
        V.play = was;
        const play = g.audio.play.bind(g.audio);
        g.audio.play = (n, o) => {
          if (n === 'ignition') out.played.push(+o.rate.toFixed(2));
          play(n, o);
        };
        const r = g.world.roads.nearestPoint(g.player.pos.x, g.player.pos.z),
          go = async (kind, lane) => {
            const v = g.vehicles.spawn(kind, r.x, r.z, r.yaw, 'test');
            if (lane) v.warm = 1;
            g.player.enter(v, 'driver');
            let t = 0;
            const push = () => {
              v.input = {throttle: 1, steer: 0, handbrake: false};
            };
            const G = g.human;
            G.update = push;
            const moved = await window.run(6, () => {
              t += 1 / 30;
              return Math.abs(v.speed) > 0.5;
            });
            delete G.update;
            const again = v.starting;
            g.player.leaveSeat();
            await window.run(0.5);
            g.player.enter(v, 'driver');
            const warm = v.starting;
            g.player.leaveSeat();
            g.vehicles.remove(v);
            return [moved === null ? null : +moved.toFixed(2), again, warm];
          };
        out.van = await go('van');
        out.bike = await go('bike');
        out.running = await go('sedan', true);
        g.audio.play = play;
        out.ok =
          out.said.length === 2 &&
          out.said[0] === out.said[1] &&
          out.van[0] >= 2 &&
          out.van[0] < 3 &&
          out.bike[0] >= 1.3 &&
          out.bike[0] < 2.2 &&
          out.running[0] < 1 &&
          out.van[2] === 0 &&
          out.played.length === 2;
        return out;
      }),
  'a free city gives a present, and the pause menu lists them': async p => {
    const url = p.url();
    await p.goto(url.split('?')[0] + '?region=xanthi');
    await p.waitForSelector('#s-main.on', {timeout: 60000});
    const r = await p.evaluate(async () => {
      const M = await import('/src/story/missions.ts'),
        wait = n => new Promise(r => setTimeout(r, n));
      window.__start('nikos', M.practice(37, 'nikos'), true);
      await wait(400);
      const g = window.__game,
        m = g.missions,
        list = () => {
          window.__ui.show('gifts');
          const l = [...document.querySelectorAll('#gifts b')].map(
            b => b.textContent,
          );
          window.__ui.show(null);
          return l;
        },
        before = list(),
        hp = g.player.maxHealth;
      m.active = true;
      m.step = m.mission.steps.length - 1;
      m.next();
      await wait(300);
      return {
        before,
        hp,
        after: list(),
        banner: document.getElementById('banner-t').textContent,
        story: g.story,
      };
    });
    const s = await p.evaluate(async () => {
      const M = await import('/src/story/missions.ts'),
        g = window.__game,
        run = n => {
          window.__start('nikos', M.practice(n, 'nikos'), true);
          return [
            g.player.maxHealth,
            g.combat.specs.launcher.mag,
            g.combat.specs.rifle.damage,
          ];
        };
      return [run(37), run(122), run(37)];
    });
    return {
      ok:
        r.before.length === 4 &&
        r.before[0] === 'Green laser' &&
        r.after.length === 5 &&
        r.after[0] === 'Cyan laser' &&
        r.after[1] === r.banner &&
        r.story === 38 &&
        s[1][0] > s[0][0] &&
        s[1][1] === 8 &&
        s[0][1] === 6 &&
        String(s[0]) === String(s[2]),
      ...r,
      s,
    };
  },
  'the jet can be called from the pause menu, with its scene, but not during a mission':
    async p => {
      const go = busy =>
        p.evaluate(async busy => {
          const M = await import('/src/story/missions.ts');
          window.__start('nikos', M.practice(14, 'nikos'), true);
          await new Promise(r => setTimeout(r, 400));
          const g = window.__game;
          if (g.cinematic) g.scenes.skip();
          await new Promise(r => setTimeout(r, 200));
          if (!busy) g.missions.reset();
          window.__ui.show('pause');
          const b = document.querySelector('#pause-nav [data-act=fly]');
          return [g.missions.active, b.disabled];
        }, busy);
      const url = p.url();
      await p.goto(url.split('?')[0] + '?region=athens');
      await p.waitForSelector('#s-main.on', {timeout: 60000});
      const busy = await go(true);
      await p.evaluate(() => window.__ui.show(null));
      const free = await go(false);
      await p.click('#pause-nav [data-act=fly]');
      await p.waitForTimeout(600);
      const scene = await p.evaluate(() => window.__game.cinematic);
      await p.evaluate(() => window.__game.scenes.skip());
      await p.waitForTimeout(600);
      const fly = await p.evaluate(() => window.__game.air.flying);
      return {
        ok: busy[0] && busy[1] && !free[0] && !free[1] && scene && fly,
        busy,
        free,
        scene,
        fly,
      };
    },
  'a scene hides the HUD, and full screen comes back after a reload':
    async p => {
      const full = () => p.evaluate(() => document.fullscreenElement !== null),
        hud = () =>
          p.evaluate(
            () => +getComputedStyle(document.querySelector('#hud')).opacity,
          );
      await p.click('#main-nav [data-act=full]');
      await p.waitForTimeout(400);
      const on = await full();
      await p.reload();
      await p.waitForSelector('#s-main.on', {timeout: 60000});
      const gone = await full();
      await p.click('#main-nav [data-go=hero]');
      await p.click('[data-hero=danae]');
      await p.waitForTimeout(1500);
      const scene = await p.evaluate(() => window.__game.cinematic),
        hidden = await hud(),
        back = await full();
      await p.evaluate(() => window.__game.scenes.skip());
      await p.waitForTimeout(1000);
      const shown = await hud();
      await p.evaluate(() => window.__ui.show('pause'));
      await p.click('#pause-nav [data-act=full]');
      await p.waitForTimeout(400);
      await p.click('#pause-nav [data-act=resume]');
      await p.waitForTimeout(400);
      const off = await full();
      return {
        ok: on && !gone && scene && hidden === 0 && back && shown === 1 && !off,
        on,
        gone,
        scene,
        hidden,
        back,
        shown,
        off,
      };
    },
  'partner drives the GPS route across the island': async p =>
    p.evaluate(async () => {
      const g = window.__game;
      window.__start('danae', window.sv(14));
      const v = g.vehicles.byTag('van');
      g.player.enter(v, 'driver');
      g.partner.enter(v, 'passenger');
      g.swapHero();
      g.hud.map.waypoint = [-2655, 1910];
      const t = await window.run(260, () => g.hud.map.waypoint === null);
      return {
        ok: t !== null && g.player.vehicle === v && g.partner.seat === 'driver',
        t,
        at: [v.s.x | 0, v.s.z | 0],
        hp: v.health | 0,
      };
    }),
  'partner revives a downed player, player revives partner': async p =>
    p.evaluate(async () => {
      const g = window.__game;
      window.__start('danae', window.sv(14));
      await window.run(1);
      g.partner.teleport(g.player.pos.x + 9, g.player.pos.z + 4);
      g.player.hurt(999);
      const downed = g.player.down;
      const t = await window.run(15, () => !g.player.down);
      g.partner.hurt(9999);
      g.player.teleport(g.partner.pos.x + 1, g.partner.pos.z);
      window.__input.enabled = true;
      window.__input.hit.add('use');
      window.stepGame(1 / 30);
      return {ok: downed && t !== null && !g.partner.down, t};
    }),
  'both down fails, retry restores the couple': async p =>
    p.evaluate(async () => {
      const g = window.__game;
      window.__start('danae', window.sv(4));
      await window.run(1);
      g.player.hurt(999);
      g.partner.hurt(9999);
      await window.run(1);
      await new Promise(r => setTimeout(r, 1500));
      const shown = document.querySelector('#s-fail.on') !== null;
      document.querySelector('[data-act=retry]').click();
      await window.run(0.5);
      return {
        ok: shown && !g.player.down && !g.partner.down && g.player.health > 90,
      };
    }),
  'Titan fight: lands clear of the player, retry starts it fresh, patrols stay out':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          m = g.missions;
        window.__start('danae', window.sv(6));
        m.begin();
        const at = m.mission.steps[7].at;
        g.player.teleport(at[0] + 5, at[1] + 60);
        m.step = 7;
        m.next();
        g.aliens.threat = 5;
        const live = () => g.aliens.list.filter(a => a.alive),
          gaps = [],
          seen = [];
        for (let i = 0; i < 3; i++) {
          await window.run(30, () => live().some(a => a.kind === 'titan'));
          const t = live().find(a => a.kind === 'titan');
          gaps.push(Math.round(t?.pos.distanceTo(g.player.pos) ?? 0));
          g.player.health = g.partner.health = 1e6;
          await window.run(20);
          seen.push([
            live().filter(a => a.kind === 'titan').length,
            live().filter(a => !a.wave).length,
          ]);
          g.retry();
        }
        return {
          ok:
            gaps.every(d => d >= 40) &&
            seen.every(([t, w]) => t === 1 && w === 0),
          gaps,
          seen,
        };
      }),
  'only the passenger shoots, and first person stays outside the car':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          out = [];
        let ok = true;
        for (const kind of [
          'van',
          'coupe',
          'sport',
          'suv',
          'pickup',
          'police',
          'bike',
        ])
          for (const seat of ['driver', 'passenger']) {
            window.__start('danae', window.sv(14));
            g.aliens.patrols = false;
            g.arsenal.unarmed = false;
            g.arsenal.select('rifle');
            const r = g.world.roads.nearestPoint(-1500, 2450);
            g.placeCouple(r.x, r.z, r.yaw);
            const v = g.vehicles.spawn(kind, r.x, r.z, r.yaw, 't');
            g.player.enter(v, seat);
            g.partner.enter(v, seat === 'driver' ? 'passenger' : 'driver');
            let mine = 0,
              theirs = 0;
            const shoot = g.combat.shoot.bind(g.combat);
            g.combat.shoot = (who, ...a) => {
              if (who === g.player) mine++;
              else if (who === g.partner) theirs++;
              return shoot(who, ...a);
            };
            g.aliens.spawn(
              'brute',
              r.x + Math.sin(r.yaw) * 25,
              r.z + Math.cos(r.yaw) * 25,
            );
            i.enabled = true;
            let inside = 0;
            for (let k = 0; k < 90; k++) {
              i.aim = i.fire = true;
              g.cam.yaw = v.s.yaw + k * 0.07;
              window.stepGame(1 / 30);
              const l = v.root.worldToLocal(g.camera.position.clone());
              if (
                kind !== 'bike' &&
                Math.abs(l.x) < v.spec.width / 2 &&
                l.y < v.bonnet.y - 0.1 &&
                Math.abs(l.z) < v.spec.length / 2
              )
                inside++;
            }
            g.combat.shoot = shoot;
            g.player.leaveSeat();
            g.partner.leaveSeat();
            const legs = [g.player, g.partner].every(
              h => h.rig.bones.UpperLegL.scale.x === 1,
            );
            const good =
              legs &&
              inside === 0 &&
              (seat === 'driver'
                ? mine === 0 && theirs > 0
                : mine > 0 && theirs === 0);
            if (!good) out.push([kind, seat, {mine, theirs, inside}]);
            ok &&= good;
          }
        i.aim = i.fire = false;
        return {ok, out};
      }),
  'drop box saves, sells upgrades and Continue restores them': async p => {
    const a = await p.evaluate(async () => {
      const g = window.__game;
      window.__start('nikos', window.sv(14));
      g.placeCouple(-2664, 1904, 0);
      await window.run(0.2);
      const box = g.nearMailbox(6);
      g.useMailbox(box);
      document.querySelector('[data-id=engine]').click();
      document.querySelector('[data-id=vest]').click();
      return {cash: g.cash, up: {...g.upgrades}, box: box.id};
    });
    await p.reload();
    await p.waitForSelector('#s-main.on', {timeout: 45000});
    await p.waitForTimeout(900);
    await p.click('[data-act=continue]');
    await p.waitForTimeout(300);
    const c = await p.evaluate(() => {
      const g = window.__game;
      return {
        cash: g.cash,
        up: {...g.upgrades},
        hero: g.player.id,
        d: Math.hypot(g.player.pos.x + 2664, g.player.pos.z - 1904),
        max: g.player.maxHealth,
      };
    });
    return {
      ok:
        a.cash === 1450 &&
        c.cash === 1450 &&
        c.up.engine === 1 &&
        c.max === 120 &&
        c.hero === 'nikos' &&
        c.d < 5,
      a,
      c,
    };
  },
  'side job pays out': async p =>
    p.evaluate(async () => {
      const g = window.__game;
      window.__start('danae', window.sv(14));
      await window.run(0.2);
      g.missions.offerJob();
      const j = g.missions.job,
        before = g.cash;
      g.player.teleport(j.x + 1, j.z);
      await window.run(0.3);
      return {
        ok: g.cash > before && g.missions.job === null,
        paid: g.cash - before,
      };
    }),
  'traffic keeps moving and stays on roads for 60 s': async p =>
    p.evaluate(async () => {
      const g = window.__game;
      window.__start('danae', window.sv(14));
      g.placeCouple(312, 2510, 0);
      await window.run(60);
      const c = g.vehicles.list.filter(v => v.lane),
        off = c.filter(
          v => g.world.roads.nearestPoint(v.s.x, v.s.z).dist > 9,
        ).length,
        moving = c.filter(v => v.lane.speed > 2).length;
      return {
        ok: c.length > 6 && off === 0 && moving > c.length * 0.5,
        cars: c.length,
        off,
        moving,
        peds: g.pedestrians.list.length,
      };
    }),
  'cars can only be borrowed after the attack, and the owner gets out armed':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          out = [];
        for (const m of [1, 4]) {
          window.__start('danae', window.sv(m));
          g.placeCouple(312, 2510, 0);
          await window.run(3);
          g.aliens.patrols = false;
          const v = g.vehicles.list.find(c => c.owned);
          if (!v) return {ok: false, why: 'no traffic'};
          v.lane.speed = 0;
          g.player.teleport(
            v.s.x + Math.cos(v.s.yaw) * 2.2,
            v.s.z - Math.sin(v.s.yaw) * 2.2,
          );
          const before = new Set(g.pedestrians.list);
          i.enabled = true;
          i.hit.add('use');
          window.stepGame(1 / 30);
          const prompt = g.prompt,
            near = g.pedestrians.list.filter(n => !before.has(n));
          out.push({
            m,
            in: g.player.vehicle === v,
            prompt,
            owners: near.length,
            armed: near.filter(n => n.gun).length,
          });
        }
        return {
          ok:
            !out[0].in &&
            out[0].owners === 0 &&
            out[1].in &&
            out[1].owners === 1 &&
            out[1].armed === 1,
          out,
        };
      }),
  'islanders are unarmed before the attack; after it aliens hunt them and they shoot back':
    async p =>
      p.evaluate(async () => {
        const g = window.__game;
        window.__start('danae', window.sv(1));
        g.placeCouple(312, 2510, 0);
        await window.run(4);
        await window.run(25, () => g.pedestrians.list.length > 0);
        const peace = g.pedestrians.list.filter(n => n.gun).length,
          calm = g.pedestrians.list.length;
        window.__start('danae', window.sv(4));
        g.placeCouple(312, 2510, 0);
        await window.run(4);
        await window.run(25, () => g.pedestrians.list.length > 0);
        g.aliens.patrols = false;
        const war = g.pedestrians.list.length,
          armed = g.pedestrians.list.filter(n => n.gun).length;
        const n = g.pedestrians.list[0];
        g.player.teleport(n.pos.x + 70, n.pos.z);
        g.partner.teleport(n.pos.x + 72, n.pos.z);
        let shots = 0,
          hits = 0;
        const shoot = g.combat.shoot.bind(g.combat);
        g.combat.shoot = (who, ...a) => {
          if (who !== g.player && who !== g.partner) shots++;
          return shoot(who, ...a);
        };
        const proto = Object.getPrototypeOf(Object.getPrototypeOf(n)),
          kind = Object.hasOwn(proto, 'hurt')
            ? proto
            : Object.getPrototypeOf(n),
          h = kind.hurt;
        kind.hurt = function (...a) {
          hits++;
          return h.apply(this, a);
        };
        for (let k = 0; k < 3; k++)
          g.aliens.spawn('grunt', n.pos.x + 10 + k * 2, n.pos.z + 9);
        await window.run(14);
        return {
          ok:
            calm > 0 &&
            peace === 0 &&
            war > 0 &&
            armed === war &&
            shots > 0 &&
            hits > 0,
          calm,
          peace,
          war,
          armed,
          shots,
          hits,
        };
      }),
  'soldiers arrive at every spire and at the landing zone': async p =>
    p.evaluate(async () => {
      const g = window.__game,
        m = g.missions,
        out = [];
      for (const idx of [5, 7]) {
        window.__start('danae', window.sv(idx));
        m.begin();
        const k = m.mission.steps.findIndex(s => s.squad);
        m.step = k - 1;
        m.next();
        g.player.health = g.partner.health = 1e6;
        const places =
          idx === 5
            ? g.aliens.structures.map(s => [s.pos.x, s.pos.z])
            : [[g.player.pos.x, g.player.pos.z]];
        for (const [x, z] of places) {
          if (idx === 5) g.player.teleport(x + 90, z + 40);
          await window.run(1.5);
          const q = g.squad.list,
            d = q.map(s => Math.hypot(s.pos.x - x, s.pos.z - z));
          out.push({
            idx,
            n: q.length,
            far: Math.round(Math.max(0, ...d)),
            dry: q.every(s => s.pos.y > 1),
            armed: q.every(s => s.gun),
          });
        }
      }
      return {
        ok:
          out.length === 4 &&
          out.every(o => o.n >= 4 && o.far < 90 && o.dry && o.armed),
        out,
      };
    }),
  'a cutscene that is cut short leaves nothing behind': async p =>
    p.evaluate(async () => {
      const g = window.__game,
        count = () => {
          let n = 0;
          for (const o of g.scene.children)
            if (o.getObjectByName?.('Gear')) n++;
          return n;
        };
      window.__start('danae', window.sv(8));
      g.scenes.abort();
      await window.run(0.3);
      const before = count(),
        seen = [];
      for (let k = 0; k < 3; k++) {
        void g.playScene('departure');
        await window.run(3);
        seen.push(count());
        g.scenes.abort();
      }
      return {
        ok: seen.every(n => n === before + 1) && count() === before,
        before,
        seen,
        after: count(),
      };
    }),
  'every cutscene plays to its end and can be skipped, leaving the game playable':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          out = [];
        for (const [id, m] of [
          ['intro', 0],
          ['signal', 1],
          ['arrival', 2],
          ['recruit', 3],
          ['training', 3],
          ['breach', 7],
          ['landing', 8],
          ['lift', 8],
          ['launch', 8],
          ['shipfall', 8],
          ['debrief', 8],
        ])
          for (const skip of [false, true]) {
            window.__start('nikos', window.sv(m));
            g.missions.active = false;
            await window.run(0.2);
            let over = false;
            void g.playScene(id).then(() => {
              over = true;
            });
            if (skip) {
              await window.run(1);
              g.scenes.skip();
            }
            const t = await window.run(90, () => over || !g.scenes.playing);
            await window.run(1.3);
            const a = g.player.pos,
              b = g.partner.pos;
            out.push({
              id,
              skip,
              t: t === null ? null : Math.round(t),
              ok:
                t !== null &&
                !g.cinematic &&
                !g.scenes.inSpace &&
                g.renderer.get('fade') === 0 &&
                g.renderer.get('veil') === 0 &&
                a.distanceTo(b) < 12 &&
                a.y > 0.5 &&
                Math.abs(a.y - g.world.height(a.x, a.z)) < 3,
              army: g.player.uniformed,
            });
          }
        const army = out
          .filter(o => o.army)
          .map(o => o.id)
          .join();
        return {
          ok:
            out.every(o => o.ok) &&
            army ===
              'training,training,breach,breach,landing,landing,lift,lift,launch,launch,shipfall,shipfall,debrief,debrief',
          out: out.map(
            o =>
              `${o.id}${o.skip ? ' skipped' : ''} ${o.t}s${o.ok ? '' : ' BAD'}`,
          ),
          army,
        };
      }),
  'nobody walks through people, cars or aliens': async p =>
    p.evaluate(async () => {
      const g = window.__game,
        i = window.__input,
        out = {};
      window.__start('danae', window.sv(14));
      g.placeCouple(-3150, 1700, 0);
      await window.run(0.5);
      const walk = async (make, r, setup) => {
        g.player.teleport(-3150, 1690);
        g.partner.teleport(-3180, 1660);
        g.brain.orders = 'stay';
        for (const n of [...g.pedestrians.list]) n.pos.x += 500;
        const thing = make(-3150, 1696);
        setup?.(thing);
        let least = 99,
          end = 0;
        i.enabled = true;
        g.cam.yaw = 0;
        for (let k = 0; k < 75; k++) {
          i.keys.add('KeyW');
          i.moveY = 1;
          g.cam.yaw = 0;
          window.stepGame(1 / 30);
          const q = thing.s ?? thing.pos;
          least = Math.min(
            least,
            Math.hypot(g.player.pos.x - q.x, g.player.pos.z - q.z),
          );
          end = g.player.pos.z;
        }
        i.moveY = 0;
        i.keys.clear();
        return {
          least: +least.toFixed(2),
          need: r,
          moved: +(end - 1690).toFixed(1),
          ok: least >= r - 0.06 && end > 1691,
        };
      };
      out.partner = await walk((x, z) => {
        g.partner.teleport(x, z);
        return g.partner;
      }, 0.72);
      g.partner.teleport(-3180, 1660);
      out.car = await walk(
        (x, z) => g.vehicles.spawn('van', x, z, Math.PI / 2, 'block'),
        1.2,
      );
      g.vehicles.remove(g.vehicles.byTag('block'));
      out.soldier = await walk(
        (x, z) => g.squad.add('soldier_a_m', x, z, 0),
        0.72,
      );
      g.squad.clear();
      g.customers.expect(
        {model: 'ped_suit_f', role: 'civ_f', line: 'd_cake'},
        -3150,
        1696,
        Math.PI,
      );
      out.customer = await walk(() => g.customers.list[0], 0.72);
      g.customers.clear();
      g.player.health = 1e6;
      out.alien = await walk((x, z) => {
        g.aliens.spawn('brute', x, z);
        return g.aliens.list.at(-1);
      }, 1);
      return {ok: Object.values(out).every(o => o.ok), out};
    }),
  'the couple can board a car from any side, with bodies in the way': async p =>
    p.evaluate(async () => {
      const g = window.__game,
        i = window.__input,
        out = [];
      for (const kind of ['van', 'coupe', 'pickup', 'bike'])
        for (let k = 0; k < 4; k++) {
          window.__start('danae', window.sv(14));
          await window.run(0.1);
          const x = -3150,
            z = 1696,
            a = (k * Math.PI) / 2,
            v = g.vehicles.spawn(kind, x, z, 0, 'ride'),
            r =
              Math.abs(Math.cos(a)) > 0.5
                ? v.spec.length / 2 + 0.5
                : v.spec.width / 2 + 0.5;
          g.player.teleport(x + Math.sin(a) * r, z + Math.cos(a) * r);
          g.partner.teleport(x + Math.sin(a) * 9, z + Math.cos(a) * 9);
          g.cameraSees = () => true;
          i.enabled = true;
          i.hit.add('use');
          window.stepGame(1 / 30);
          i.hit.clear();
          const mine = g.player.vehicle === v;
          const t = await window.run(12, () => g.partner.vehicle === v);
          delete g.cameraSees;
          out.push({
            kind,
            k,
            mine,
            t: t && +t.toFixed(1),
            ok: mine && t !== null,
          });
        }
      return {
        ok: out.every(o => o.ok),
        bad: out.filter(o => !o.ok),
        slowest: Math.max(...out.map(o => o.t ?? 99)),
      };
    }),
  'someone waits at every delivery, takes the parcel, thanks you and leaves with it':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          m = g.missions,
          out = [];
        for (const [idx, war] of [
          [0, 0],
          [1, 0],
          [2, 0],
          [9, 0],
        ]) {
          window.__start('danae', window.sv(idx));
          if (idx < 9 && !m.active) m.begin();
          if (idx === 9) m.offerJob();
          await window.run(0.2);
          if (g.scenes.playing) {
            g.scenes.skip();
            await window.run(0.3);
          }
          g.voice.clear();
          const steps =
            idx === 9
              ? [null]
              : m.mission.steps.filter(s => s.do === 'deliver');
          for (const s of steps) {
            if (s) {
              m.step = m.mission.steps.indexOf(s) - 1;
              m.next();
            }
            const at = s ? s.at : [m.job.x, m.job.z],
              f = s?.item === 'beacon' ? 1 : -1;
            g.partner.leaveSeat();
            g.player.teleport(at[0] + 0.3, at[1] + 9 * f);
            g.partner.teleport(at[0] + 3, at[1] + 11 * f);
            await window.run(0.6);
            const c = g.customers.list[0],
              there = !!c && c.pos.distanceTo(g.player.pos) < 12,
              held = g.player.rig.carrying;
            g.player.teleport(at[0], at[1] + 1.6 * f);
            await window.run(0.2);
            const early = c.served;
            g.player.teleport(at[0], at[1] + 0.2 * f);
            let said = null;
            await window.run(
              14,
              () => c.served && (said = g.voice.speaking) === c.who.role,
            );
            const gap = c.pos.distanceTo(g.player.pos);
            await window.run(0.8);
            out.push({
              idx,
              there,
              held,
              served: c.served,
              said,
              gap: +gap.toFixed(2),
              has: idx === 2 ? 'ground' : c.rig.carrying,
              mine: g.player.rig.carrying,
              ok:
                there &&
                held &&
                !early &&
                c.served &&
                said === c.who.role &&
                gap > 0.7 &&
                !g.player.rig.carrying &&
                (idx === 2 || c.rig.carrying),
            });
            await window.run(1);
          }
        }
        return {ok: out.length === 6 && out.every(o => o.ok), out};
      }),
  'ranks: none before training, XP and promotions after it, kept by a save':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          c = g.career;
        window.__start('danae', {...window.sv(2), xp: undefined});
        await window.run(0.2);
        c.add(500);
        const civil = c.xp === 0 && !document.querySelector('#rank.on');
        window.__start('danae', {...window.sv(3), xp: undefined});
        g.missions.active = false;
        void g.playScene('training');
        await window.run(0.5);
        g.scenes.skip();
        await window.run(1.3);
        const fresh = [c.enlisted, c.now.level, g.player.maxHealth];
        g.aliens.spawn('grunt', g.player.pos.x + 8, g.player.pos.z);
        g.aliens.damage(g.aliens.list.at(-1), 1e4, 'player');
        const kill = c.xp;
        c.add(150 + 519 - kill);
        await window.run(0.1);
        if (g.hud.titled) await window.run(6, () => !g.hud.titled);
        await window.run(0.1);
        const up = [
            c.now.level,
            c.now.rank,
            g.player.maxHealth,
            g.partner.maxHealth,
            +c.power.toFixed(2),
          ],
          shown = document.querySelector('#promo.on h2')?.textContent;
        const line = document.querySelector('#rank').innerText;
        g.save();
        const s = JSON.parse(localStorage.getItem('nyktomachia.save'));
        window.__start('danae', {...s, mission: 5});
        return {
          ok:
            civil &&
            fresh.join() === 'true,1,100' &&
            kill === 15 &&
            up.join() === '3,Corporal,108,108,1.04' &&
            shown === 'Corporal' &&
            c.now.level === 3 &&
            g.player.maxHealth === 108,
          civil,
          fresh,
          kill,
          up,
          shown,
          line,
          loaded: c.xp,
        };
      }),
  'nitro works in every car and bike, and never goes through a wall': async p =>
    p.evaluate(async () => {
      const g = window.__game,
        i = window.__input,
        out = [],
        read = i.update;
      let ok = true;
      const TW = g.world.collision;
      for (const k of [
        'van',
        'coupe',
        'sport',
        'suv',
        'pickup',
        'police',
        'bike',
      ]) {
        window.__start('danae', window.sv(14));
        const r = g.world.roads.nearestPoint(-1500, 2450),
          best = {};
        for (const n of [false, true]) {
          for (const c of [...g.vehicles.list]) g.vehicles.remove(c);
          const v = g.vehicles.spawn(k, r.x, r.z, r.yaw, 't' + n),
            h = TW.height,
            res = TW.resolve;
          g.player.leaveSeat();
          g.player.enter(v, 'driver');
          TW.height = () => 5;
          TW.resolve = () => null;
          i.update = function () {
            i.enabled = true;
            i.held = new Set(n ? ['nitro'] : []);
            i.throttle = 1;
            i.steer = 0;
          };
          g.vehicles.traffic = () => {};
          await window.run(4.2);
          best[n] = v.speed;
          if (n) {
            TW.resolve = res;
            TW.height = h;
            const w = 60,
              x = v.s.x + Math.sin(v.s.yaw) * w,
              z = v.s.z + Math.cos(v.s.yaw) * w;
            TW.height = () => 5;
            const wall = {x, z};
            TW.addBox(x, z, 60, 0.5, v.s.yaw, 0, 30);
            v.nitro.tank = 1;
            g.player.health = g.player.maxHealth;
            await window.run(2.5);
            const past =
              (v.s.x - wall.x) * Math.sin(r.yaw) +
              (v.s.z - wall.z) * Math.cos(r.yaw);
            best.past = past;
            best.hp = g.player.health;
          }
          TW.height = h;
          TW.resolve = res;
        }
        i.update = read;
        delete g.vehicles.traffic;
        const good =
          best.true > best.false * 1.35 && best.past < 0 && best.hp > 0;
        ok &&= good;
        out.push(
          `${k} ${Math.round(best.false * 3.6)}>${Math.round(best.true * 3.6)} wall ${best.past.toFixed(1)} hp ${Math.round(best.hp)}${good ? '' : ' BAD'}`,
        );
      }
      i.held = new Set();
      return {ok, out};
    }),
  'the jet: boards both, takes off, ejects both safely, comes back to the runway, and lands':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          out = {};
        window.__start('danae', window.sv(14));
        g.placeCouple(2338, -1970, 0);
        await window.run(1.5);
        const j = g.vehicles.byTag('jet');
        if (!j) return {ok: false, why: 'no jet on the runway'};
        g.player.enter(j, 'driver');
        await window.run(0.3);
        out.both = g.partner.vehicle === j;
        g.swapHero();
        out.noSwap = g.player.driving;
        const pilot = (o = {}) => {
          i.moveY = o.gas ?? 0;
          if (o.pitch !== undefined) g.cam.pitch = o.pitch;
        };
        out.takeoff = +(
          await window.run(12, () => {
            pilot({gas: 1, pitch: 0.4});
            return j.s.y > g.world.height(j.s.x, j.s.z) + 300;
          })
        )?.toFixed(1);
        out.unhurt = j.health === j.spec.health;
        g.cam.yaw = 1.2;
        await window.run(6, () => pilot({pitch: 0}));
        out.turned =
          Math.abs(
            Math.atan2(Math.sin(j.s.yaw - 1.2), Math.cos(j.s.yaw - 1.2)),
          ) < 0.1;
        g.air.eject(j);
        const down = await window.run(
          60,
          () => g.player.grounded && !g.player.canopy,
        );
        out.down = down !== null;
        out.alive = !g.player.down && !g.partner.down && g.player.health > 60;
        out.chute = !g.player.chute && g.player.rig.root.rotation.x === 0;
        const L = await import('/src/world/strip.ts');
        const home = await window.run(170, () => !j.auto);
        out.home =
          home !== null &&
          g.vehicles.byTag('jet') === j &&
          j.s.grounded &&
          j.health > 0 &&
          Math.hypot(
            j.s.x - L.onStrip(L.STRIP.jet)[0],
            j.s.z - L.onStrip(L.STRIP.jet)[1],
          ) < 12;
        g.placeCouple(2338, -1970, 0);
        await window.run(2.5);
        const k = g.vehicles.byTag('jet');
        out.again = !!k;
        g.player.enter(k, 'driver');
        await window.run(0.2);
        Object.assign(k.s, {
          x: 2800,
          y: g.world.height(2050, -1950) + 45,
          z: -1950,
          yaw: -Math.PI / 2,
          grounded: false,
          pitch: 0,
        });
        k.flight.speed = 100;
        g.cam.yaw = -Math.PI / 2;
        await window.run(14, () => {
          pilot({gas: -1, pitch: k.s.grounded ? 0 : -0.075});
          return k.s.grounded && k.flight.speed === 0;
        });
        out.landed = k.s.grounded && k.flight.speed === 0 && k.health > 0;
        out.at = [Math.round(k.s.x), Math.round(k.s.z)];
        i.moveY = 0;
        return {
          ok:
            out.both &&
            out.noSwap &&
            out.takeoff > 0 &&
            out.unhurt &&
            out.turned &&
            out.down &&
            out.alive &&
            out.chute &&
            out.again &&
            out.landed,
          ...out,
        };
      }),
  'the first attack: no laser yet, the shield stops everything, and the jet flies again with one after landing':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          {MISSIONS, practice} = await import('/src/story/missions.ts'),
          steps = MISSIONS[8].steps,
          {PODS} = await import('/src/combat/laserPods.ts'),
          pods = () => !!g.vehicles.byTag('jet')?.root.getObjectByName(PODS),
          at = n => steps.findIndex(n);
        window.__start('danae', window.sv(8));
        const m = g.missions;
        if (!m.active) m.begin();
        g.scenes.abort();
        g.voice.clear();
        m.step = at(s => s.stage === 'probe') - 1;
        m.next();
        await window.run(0.5);
        const out = {fitted: g.air.fitted, pods: pods(), up: g.air.shield.up},
          safe = () => {
            const j = g.air.jet;
            if (j) j.health = j.spec.health;
          };
        g.air.select('Laser');
        out.refused = g.air.weapon !== 'Laser';
        i.hit.add('next');
        await window.run(0.1);
        i.hit.add('next');
        await window.run(0.1);
        out.cycled = g.air.weapon;
        out.left = g.air.generatorsLeft;
        g.air.select('Cannon');
        out.met = await window.run(25, () => {
          safe();
          const e = g.camera.position,
            t = g.air.goals[0]?.pos;
          if (t) {
            g.cam.yaw = Math.atan2(t.x - e.x, t.z - e.z);
            g.cam.pitch = Math.atan2(
              t.y - e.y,
              Math.hypot(t.x - e.x, t.z - e.z),
            );
          }
          i.fire = true;
          return m.current?.do === 'land';
        });
        i.fire = false;
        out.step = m.current?.do;
        out.unhurt = g.air.generatorsLeft === 4;
        out.flying = g.air.flying && !g.air.active;
        const j = g.air.jet,
          {RUNWAY} = await import('/src/world/layout.ts');
        Object.assign(j.s, {
          x: RUNWAY.x,
          z: RUNWAY.z,
          y: g.world.height(RUNWAY.x, RUNWAY.z),
          grounded: true,
          pitch: 0,
        });
        j.flight.speed = 5;
        await window.run(3, () => g.cinematic);
        out.scene = steps[m.step]?.id;
        g.scenes.skip();
        await window.run(3, () => m.current?.stage === 'shield');
        await window.run(0.3);
        out.then = m.current?.stage;
        out.now = {
          fitted: g.air.fitted,
          pods: pods(),
          weapon: g.air.weapon,
          up: g.air.shield.up,
          phase: !!m.place,
        };
        window.__start('danae', practice(8, 'danae', m.place.step));
        await window.run(0.5);
        out.again = g.air.fitted && pods();
        window.__start('danae', window.sv(13));
        out.later = g.air.fitted;
        window.__start('danae', window.sv(8));
        out.before = g.air.fitted;
        return {
          ok:
            !out.fitted &&
            !out.pods &&
            out.up &&
            out.refused &&
            out.cycled !== 'Laser' &&
            out.left === 4 &&
            out.step === 'land' &&
            out.unhurt &&
            out.flying &&
            out.scene === 'refit' &&
            out.then === 'shield' &&
            Object.values(out.now).every(Boolean) &&
            out.now.weapon === 'Laser' &&
            out.again &&
            out.later &&
            !out.before,
          ...out,
        };
      }),
  'the shield: solid to the jet from every side, stops cannon and rockets, lets the laser in, and is gone once the generators are':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          S = await import('/src/combat/shield.ts'),
          M = await import('/src/world/mothership.ts'),
          SHIP = M.SHIP;
        window.__start('danae', window.sv(8));
        const m = g.missions;
        if (!m.active) m.begin();
        g.scenes.abort();
        g.voice.clear();
        m.step = m.mission.steps.findIndex(s => s.stage === 'shield') - 1;
        m.next();
        await window.run(0.5);
        const out = {
            cinematic: g.cinematic,
            up: g.air.shield.up,
            hits: [],
            weapons: {},
          },
          j = g.air.jet;
        if (!j) return {ok: false, why: 'no jet'};
        const clear = () => {
            for (const t of [...g.air.targets])
              if (t.kind === 'saucer') {
                t.dead = true;
                t.mesh.visible = false;
              }
          },
          inside = () =>
            Math.hypot(
              (j.s.x - SHIP.x) / S.SHELL.wide,
              (j.s.y - SHIP.y) / S.SHELL.tall,
              (j.s.z - SHIP.z) / S.SHELL.wide,
            );
        const fly = async (from, to, secs, nitro) => {
            Object.assign(j.s, {
              x: from[0],
              y: from[1],
              z: from[2],
              grounded: false,
            });
            j.health = j.spec.health;
            const dx = to[0] - from[0],
              dy = to[1] - from[1],
              dz = to[2] - from[2];
            g.cam.yaw = j.s.yaw = Math.atan2(dx, dz);
            g.cam.pitch = Math.atan2(dy, Math.hypot(dx, dz));
            j.s.pitch = -g.cam.pitch;
            j.flight.speed = nitro ? 370 : 200;
            j.sync(0);
            g.cam.snap();
            g.air.shield.strike(j.root.position);
            let least = 9;
            await window.run(secs, () => {
              clear();
              if (nitro) i.held.add('nitro');
              least = Math.min(least, inside());
              return false;
            });
            i.held.delete('nitro');
            return {least: +least.toFixed(3), hp: Math.round(j.health)};
          },
          c = [SHIP.x, SHIP.y, SHIP.z];
        for (const [n, from] of [
          ['above', [SHIP.x + 300, SHIP.y + 1000, SHIP.z]],
          ['rim', [SHIP.x - 3900, SHIP.y + 20, SHIP.z]],
          ['slope', [SHIP.x, SHIP.y + 800, SHIP.z - 3000]],
        ])
          for (const nitro of [false, true])
            out.hits.push({n, nitro, ...(await fly(from, c, 5, nitro))});
        const gen = g.air.goals[0],
          shoot = async w => {
            g.air.select(w);
            g.air.charge = 1;
            g.air.missiles = 8;
            const before = gen.health;
            const l = Math.hypot(gen.pos.x - SHIP.x, gen.pos.z - SHIP.z),
              ux = (gen.pos.x - SHIP.x) / l,
              uz = (gen.pos.z - SHIP.z) / l;
            Object.assign(j.s, {
              x: gen.pos.x + ux * 1500,
              y: gen.pos.y + 500,
              z: gen.pos.z + uz * 1500,
              grounded: false,
            });
            j.health = j.spec.health;
            j.flight.speed = 130;
            j.s.yaw = g.cam.yaw = Math.atan2(-ux, -uz);
            g.cam.pitch = -0.3;
            j.s.pitch = 0.3;
            j.sync(0);
            g.cam.snap();
            await window.run(3, () => {
              clear();
              const e = g.camera.position;
              g.cam.yaw = Math.atan2(gen.pos.x - e.x, gen.pos.z - e.z);
              g.cam.pitch = Math.atan2(
                gen.pos.y - e.y,
                Math.hypot(gen.pos.x - e.x, gen.pos.z - e.z),
              );
              i.fire = true;
              return false;
            });
            i.fire = false;
            await window.run(2.5, () => {
              clear();
              return false;
            });
            return Math.round(before - gen.health);
          };
        for (const w of ['Cannon', 'Rockets', 'Laser'])
          out.weapons[w] = await shoot(w);
        out.drained = g.air.charge < 1;
        m.active = false;
        for (const t of [...g.air.targets])
          if (t.kind === 'generator') g.air.damage(t, 1e6, t.pos.clone());
        await window.run(0.3);
        out.down = !g.air.shield.up && g.air.won;
        const free = await fly(
          [SHIP.x - 2300, SHIP.y - 420, SHIP.z],
          [SHIP.x, SHIP.y - 420, SHIP.z],
          5,
          false,
        );
        out.free = free.least < 0.95;
        return {
          ok:
            out.up &&
            out.hits.every(h => h.least > 0.995 && h.hp > 0) &&
            out.weapons.Cannon === 0 &&
            out.weapons.Rockets === 0 &&
            out.weapons.Laser > 300 &&
            out.down &&
            out.free,
          ...out,
        };
      }),
  'talk on the road: also on the way to a parcel, never on a timed run, and it stops for aliens and for the story':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          M = await import('/src/story/missions.ts'),
          out = {};
        localStorage.removeItem('nyktomachia.talks');
        const ride = m => {
          window.__start('danae', window.sv(m));
          if (!g.missions.active) g.missions.begin();
          g.scenes.abort();
          g.missions.step =
            M.MISSIONS[m].steps.findIndex(
              s => s.do === 'deliver' || s.do === 'goto',
            ) - 1;
          g.missions.next();
          g.voice.clear();
          const n = g.world.roads.nearestPoint(
              0,
              0,
            ) /* far from the first door */,
            v = g.vehicles.spawn('van', n.x, n.z, n.yaw, 'ride');
          g.player.enter(v, 'driver');
          g.partner.enter(v, 'passenger');
          g.player.pos.set(n.x, v.s.y, n.z);
          const said = [],
            play = Object.getPrototypeOf(g.voice).play;
          g.voice.play = function (id) {
            said.push(id);
            play.call(this, id);
          };
          return said;
        };
        const hear = s => {
          for (let i = 0; i < s * 30; i++) {
            g.time += 1 / 30;
            g.voice.update(1 / 30);
          }
        };
        let said = ride(0);
        g.voice.turn = 0;
        g.voice.roadT = 14;
        hear(16);
        out.starts = said[0];
        g.voice.talk = ['v_ship2', 'v_ship3'];
        g.voice.busy = 0;
        g.voice.gap = 0;
        g.aliens.spawn('grunt', g.player.pos.x + 60, g.player.pos.z);
        const n = said.length;
        hear(5);
        out.aliens = said.length === n && !g.voice.talk.length;
        for (const a of g.aliens.list) a.alive = false;
        g.voice.talk = ['v_ship2', 'v_ship3'];
        g.voice.say(['m1_done1']);
        hear(8);
        out.story = said.at(-1) === 'm1_done1' && !said.includes('v_ship3');
        out.remembers = (
          localStorage.getItem('nyktomachia.talks') ?? ''
        ).includes(out.starts);
        said = ride(1);
        const timed = !!g.missions.current.timer;
        hear(60);
        out.timed = timed && !said.length;
        delete g.voice.play;
        localStorage.removeItem('nyktomachia.talks');
        return {
          ok:
            !!out.starts &&
            out.aliens &&
            out.story &&
            out.remembers &&
            out.timed,
          ...out,
        };
      }),
  'every door in every town can be reached, and every drop box stands clear':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          L = await import('/src/world/layout.ts'),
          bad = [];
        let doors = 0;
        window.__start('danae', window.sv(14));
        await window.run(0.2);
        for (const t of L.TOWNS)
          for (let c = 0; c < t.cols; c++)
            for (let r = 0; r < t.rows; r++) {
              const [x, z] = L.doorstep(t.id, c, r),
                q = {x, y: g.world.height(x, z), z};
              doors++;
              g.world.collision.resolve(q, 0.36, 1.75);
              if (
                Math.hypot(q.x - x, q.z - z) > 1.2 ||
                L.MAILBOXES.some(m => Math.hypot(m.x - x, m.z - z) < 3)
              )
                bad.push(`${t.id} ${c},${r}`);
            }
        for (const m of L.MAILBOXES) {
          const n = g.world.roads.nearestPoint(m.x, m.z),
            q = {x: m.x + 2, y: g.world.height(m.x + 2, m.z + 3), z: m.z + 3};
          g.world.collision.resolve(q, 0.36, 1.75);
          if (
            n.dist < n.edge.half ||
            Math.hypot(q.x - m.x - 2, q.z - m.z - 3) > 1.5
          )
            bad.push(`box ${m.id} ${n.dist.toFixed(1)}`);
        }
        return {
          ok: !bad.length,
          doors,
          boxes: L.MAILBOXES.length,
          bad: bad.slice(0, 12),
        };
      }),
  'mission list: every entry starts its mission from the menu and from pause, and leaves the save alone':
    async p => {
      const out = [];
      await p.evaluate(() => {
        localStorage.setItem('nyktomachia.save', JSON.stringify(window.sv(2)));
        window.before = localStorage.getItem('nyktomachia.save');
        window.__ui.show('main');
      });
      for (let i = 0; i < 10; i++) {
        await p.evaluate(m => window.__ui.show(m), i % 2 ? 'pause' : 'main');
        await p.click(`#s-${i % 2 ? 'pause' : 'main'} [data-act=missions]`);
        await p.click(`[data-mission="${i}"]`);
        out.push(
          await p.evaluate(async i => {
            const g = window.__game,
              m = g.missions,
              playing = window.__ui.screen === null;
            let began = i === 9 ? m.mission === undefined : false;
            for (let k = 0; k < 40 && !began; k++) {
              await window.run(0.1);
              began = m.index === i && m.active;
            }
            if (g.scenes.playing) g.scenes.skip();
            await window.run(1.5);
            g.save();
            const a = g.player.pos,
              q = {x: a.x, y: a.y, z: a.z};
            g.world.collision.resolve(q, 0.36, 1.75);
            return {
              i,
              ok:
                playing &&
                began &&
                m.index === i &&
                !g.player.down &&
                a.y > 0.5 &&
                Math.hypot(q.x - a.x, q.z - a.z) < 0.3 &&
                localStorage.getItem('nyktomachia.save') === window.before,
              step: m.current?.do,
            };
          }, i),
        );
      }
      return {ok: out.every(o => o.ok), out};
    },
  'inside the mothership: solid walls, a locked door, three generators, the plans, and every phase can be started and resumed':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          M = await import('/src/story/missions.ts'),
          D = await import('/src/world/shipDeck.ts'),
          O = D.ShipDeck.origin,
          last = M.MISSIONS[8],
          out = {phases: {}};
        for (const f of M.phases(last)) {
          window.__start('nikos', M.practice(8, 'nikos', f.step));
          await window.run(0.6);
          out.phases[f.name] = {
            at: g.missions.current?.do,
            deck: g.deck.on,
            ship: g.scenes.ship.visible && g.scenes.ship.position.x > -5000,
            jet: !!g.vehicles.byTag('jet'),
            y: Math.round(g.player.pos.y),
          };
        }
        const f = M.phases(last)[1];
        window.__start('nikos', M.practice(8, 'nikos', f.step));
        await window.run(0.5);
        const p = g.player,
          walk = async (x, z, yaw, s) => {
            p.teleport(O.x + x, O.z + z);
            g.cam.yaw = yaw;
            await window.run(s, () => {
              p.health = p.maxHealth;
              g.partner.health = 1e4;
              i.moveY = 1;
              i.held.add('run');
              return false;
            });
            i.moveY = 0;
            i.held.clear();
            return [p.pos.x - O.x, p.pos.z - O.z];
          };
        out.side = (await walk(18, 0, Math.PI / 2, 4))[0];
        out.back = (await walk(10, -22, Math.PI, 3))[1];
        out.shut = (await walk(0, 113, 0, 3))[1];
        out.feet = Math.abs(p.pos.y - O.y) < 0.2;
        p.teleport(O.x, O.z + 40);
        g.partner.teleport(O.x + 1, O.z + 38);
        await window.run(8, () => g.missions.current.do === 'sabotage');
        for (const s of [...g.aliens.structures])
          if (s.id.startsWith('backup')) g.aliens.damageStructure(s, 1e5);
        await window.run(4);
        out.flags = [...g.flags].filter(x => x.startsWith('backup')).length;
        out.open = (await walk(0, 113, 0, 4))[1];
        g.aliens.clear();
        p.teleport(O.x, O.z + 152);
        await window.run(12, () => {
          i.hit.add('use');
          return g.flags.has('plans');
        });
        out.plans = g.flags.has('plans');
        await window.run(8);
        g.save();
        const sv = JSON.parse(localStorage.getItem('nyktomachia.save'));
        out.saved = sv?.at?.flags?.includes('plans');
        window.__start('nikos', sv);
        await window.run(0.5);
        out.resumed = g.deck.on && g.flags.has('plans') && g.missions.active; // back up in the lift: the jet stands on the hull, the rail holds, and boarding it takes off
        const H = (await import('/src/world/hullPad.ts')).PAD,
          m = g.missions;
        g.aliens.clear();
        p.teleport(...D.DECK.lift);
        await window.run(20, () => m.current?.do === 'enter' && !g.cinematic);
        const j = g.vehicles.byTag('jet');
        out.hull =
          g.deck.place === 'hull' &&
          !!j &&
          Math.hypot(j.s.x - H.x, j.s.z - H.z) < 20 &&
          Math.abs(j.s.y - H.y) < 1 &&
          Math.abs(p.pos.y - H.y) < 1;
        out.foes = g.aliens.list.filter(a => a.alive).length;
        g.aliens.clear();
        let far = 0;
        for (const a of [0.6, 1.57, 2.6, 4, 5.2]) {
          p.teleport(H.x + 6, H.z + 2);
          g.cam.yaw = a;
          await window.run(6, () => {
            p.health = p.maxHealth;
            i.moveY = 1;
            i.held.add('run');
            far = Math.max(far, Math.hypot(p.pos.x - H.x, p.pos.z - H.z));
            return false;
          });
        }
        i.moveY = 0;
        i.held.clear();
        out.rail = far;
        out.stood = Math.abs(p.pos.y - H.y) < 0.5;
        if (j) p.enter(j, 'driver');
        await window.run(
          20,
          () => m.current?.do === 'airstrike' && !g.cinematic,
        );
        out.gone = !g.deck.on && !!g.air.jet;
        window.__start('nikos', window.sv(1));
        await window.run(0.5);
        out.left = !g.deck.on && !g.world.deck && !g.world.sky.indoors;
        const [first, ...ph] = Object.values(out.phases);
        return {
          ok:
            ph.length === 5 &&
            first.at === 'airstrike' &&
            first.jet &&
            !ph[0].jet &&
            !ph[1].jet &&
            ph.slice(2).every(x => x.jet) &&
            ph[0].deck &&
            ph[1].deck &&
            !ph[2].deck &&
            ph[2].ship &&
            !ph[3].ship &&
            !ph[4].ship &&
            out.side < 24 &&
            out.side > 21 &&
            out.back > -30 &&
            out.shut < 118 &&
            out.feet &&
            out.flags === 3 &&
            out.open > 121 &&
            out.plans &&
            out.saved &&
            out.resumed &&
            out.hull &&
            out.foes > 0 &&
            out.rail < 28 &&
            out.stood &&
            out.gone &&
            out.left,
          ...out,
        };
      }),
  'after the victory: uniform and guns kept, the sun still caged, and every kind of random alien mission can be won, missed or left alone':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          e = g.encounters,
          out = {};
        window.__start('danae', window.sv(14));
        await window.run(1);
        out.uniform = g.player.army;
        out.armed = !g.arsenal.unarmed;
        out.cage = +g.world.sky.cage.toFixed(1);
        for (const k of ['nest', 'raid', 'pod', 'ambush']) {
          g.placeCouple(-300, 2440, 0);
          await window.run(0.5);
          if (k === 'ambush') {
            const v = g.callVehicle('van');
            g.player.enter(v, 'driver');
            v.s.vz = 14;
          }
          const began = e.start(k),
            m = e.markers[0],
            text = g.missions.objective,
            cash = g.cash;
          if (!began) {
            out[k] = 'no place';
            continue;
          }
          if (g.player.vehicle) g.player.leaveSeat();
          g.placeCouple(m.x + 60, m.z, 0);
          await window.run(2);
          const n = g.aliens.list.filter(a => a.alive).length,
            dry = g.aliens.list.every(a => a.pos.y > 0.5);
          await window.run(8, () => {
            for (const a of [...g.aliens.list])
              if (a.alive) g.aliens.damage(a, 1e5);
            return !e.active;
          });
          out[k] = n > 0 && dry && !!text && !e.active && g.cash > cash;
        }
        e.start('nest');
        await window.run(1);
        e.now.left = 0.1;
        await window.run(1);
        out.missed = !e.active;
        e.next = 0.2;
        await window.run(2);
        out.byItself = !!e.active;
        window.__start('danae', window.sv(4));
        await window.run(1);
        out.quiet = !e.active && !e.objective;
        return {
          ok:
            out.armed &&
            out.cage === 1 &&
            out.uniform &&
            [
              'nest',
              'raid',
              'pod',
              'ambush',
              'missed',
              'byItself',
              'quiet',
            ].every(k => out[k] === true),
          ...out,
        };
      }),
  'reloading: every gun has its own animation, the hand reaches the gun, parts return home, sounds play, and allies reload too':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          W = (await import('/src/combat/weapons.ts')).WEAPONS,
          R = (await import('/src/entities/reload.ts')).RELOADS,
          out = {};
        window.__start('danae', window.sv(14));
        g.encounters.next = Infinity;
        await window.run(0.5);
        const a = g.arsenal,
          me = g.player;
        a.owned = Object.keys(W);
        a.unarmed = false;
        const heard = [],
          cue = me.rig.cue;
        me.rig.cue = n => {
          heard.push(n);
          cue(n);
        };
        for (const id of Object.keys(W))
          for (const aim of [false, true]) {
            a.current = id;
            a.reloading = 0;
            a.loaded[id] = 0;
            a.reserve[id] = 200;
            const read = i.update;
            i.update = () => {
              i.aim = aim;
              i.hit.clear();
            };
            i.aim = aim;
            await window.run(0.8);
            heard.length = 0;
            const parts = me.rig.parts,
              path = [];
            let gap = 0,
              spin = 0,
              pull = 0,
              bad = false;
            i.hit.add('reload');
            i.enabled = true;
            const v = me.pos.clone(),
              o = me.pos.clone();
            const t = await window.run(5, k => {
              if (me.rig.reload >= 0) {
                const h = me.rig.local(me.rig.bones.WristL);
                path.push(h.toArray());
                bad ||= !Number.isFinite(h.x + h.y + h.z);
                const pt = R[id].hand.find(
                  (q, n) =>
                    q[1] === 'port' && Math.abs(me.rig.reload - q[0]) < 0.009,
                );
                if (pt) {
                  me.rig.gun.object.localToWorld(v.set(...R[id].port));
                  me.rig.bones.WristL.getWorldPosition(o);
                  gap = Math.max(gap, v.distanceTo(o));
                }
              }
              if (parts.slide) pull = Math.max(pull, -parts.slide.position.z);
              if (parts.drum)
                spin = Math.max(spin, Math.abs(parts.drum.rotation.z));
              return k > 0.3 && a.reloading <= 0;
            });
            await window.run(0.2);
            i.update = read;
            let moved = 0;
            for (let n = 1; n < path.length; n++)
              moved += Math.hypot(...path[n].map((x, k) => x - path[n - 1][k]));
            const step = Math.max(
                ...path
                  .slice(1)
                  .map((q, n) =>
                    Math.hypot(...q.map((x, k) => x - path[n][k])),
                  ),
              ),
              home =
                [parts.item, parts.slide].every(
                  q => !q || q.position.length() < 1e-6,
                ) &&
                (!parts.drum || parts.drum.rotation.z === 0) &&
                (!parts.item || parts.item.visible === !!R[id].empty);
            out[`${id}${aim ? ' aiming' : ''}`] = {
              ok:
                t !== null &&
                Math.abs(t - W[id].reload) < 0.2 &&
                a.loaded[id] === W[id].mag &&
                moved > 0.9 &&
                step < 0.3 &&
                gap < 0.115 &&
                home &&
                !bad &&
                heard.length === R[id].cues.length &&
                (!R[id].slide || pull > 0.02) &&
                (!R[id].drum || spin > 1.5),
              t,
              moved: +moved.toFixed(2),
              step: +step.toFixed(2),
              gap: +gap.toFixed(3),
              heard: heard.length,
            };
          }
        a.current = 'rifle';
        a.loaded.rifle = 0;
        i.aim = false;
        await window.run(0.5);
        i.hit.add('reload');
        await window.run(0.6);
        i.hit.clear();
        const busy = a.reloading > 0;
        a.current = 'shotgun';
        a.reloading = 0;
        await window.run(0.3);
        a.current = 'rifle';
        await window.run(0.3);
        out.cut = {
          ok:
            busy &&
            me.rig.parts.item.visible &&
            me.rig.parts.item.position.length() < 1e-6,
        };
        await window.run(7);
        out.litter = {ok: me.rig.loose.length === 0};
        let ally = 0,
          partner = 0;
        g.partner.rig.cue = () => {
          partner++;
        };
        g.brain.rounds = 0;
        await window.run(3);
        g.squad.clear();
        const s = g.squad.add('soldier_a_m', me.pos.x + 4, me.pos.z, 0);
        s.rig.cue = () => {
          ally++;
        };
        s.rounds = 0;
        const foe = g.aliens.spawn('brute', me.pos.x + 16, me.pos.z + 12);
        await window.run(12, () => {
          me.health = 1e4;
          if (foe) foe.health = 1e4;
          return ally >= 3;
        });
        out.allies = {ok: partner >= 3 && ally >= 3, partner, ally};
        return {ok: Object.values(out).every(q => q.ok), ...out};
      }),
  'streets are busy, some people chat, villages and country roads have walkers, fewer in war':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          out = {},
          L = await import('/src/world/layout.ts');
        g.settings.quality = 'high';
        const look = async (m, x, z) => {
          window.__start('danae', window.sv(m));
          g.encounters.next = Infinity;
          g.aliens.patrols = false;
          if (g.scenes.playing) g.scenes.skip();
          const r = g.world.roads.nearestPoint(x, z);
          g.placeCouple(r.x, r.z, 0);
          await window.run(12);
          const l = g.pedestrians.list,
            pairs = l.filter(q => q.mate).length;
          return {
            n: l.length,
            country: l.filter(q => !q.edge.urban).length,
            chat: pairs,
            talk: l.some(q => q.mate && q.rig.clip === 'Talk'),
            wet: l.filter(q => g.world.height(q.pos.x, q.pos.z) < 0).length,
            lost: l.filter(q => q.mate && q.mate.mate !== q).length,
          };
        };
        const v = L.TOWNS.find(t => t.id === 'north'),
          c = g.world.roads.edges.find(
            e =>
              !e.urban &&
              e.len > 150 &&
              L.TOWNS.every(t => L.townDistance(t, e.pts[0], e.pts[1]) > 400),
          ),
          k = (c.pts.length >> 2) * 2;
        out.city = await look(1, 312, 2510);
        const scare = g.pedestrians.list.filter(q => q.mate);
        g.events.emit('explosion', {pos: g.player.pos.clone()});
        await window.run(0.3);
        out.scattered = scare.every(
          q => !q.mate || q.pos.distanceTo(g.player.pos) > 90,
        );
        out.village = await look(1, v.x, v.z);
        out.country = await look(1, c.pts[k], c.pts[k + 1]);
        out.war = await look(4, 312, 2510);
        return {
          ok:
            out.city.n >= 30 &&
            out.city.chat >= 2 &&
            out.city.talk &&
            out.scattered &&
            out.village.n >= 15 &&
            out.country.country >= 3 &&
            out.war.n >= 13 &&
            out.war.n < out.city.n &&
            out.war.chat === 0 &&
            [out.city, out.village, out.country, out.war].every(
              o => o.wet === 0 && o.lost === 0,
            ),
          ...out,
        };
      }),
  'nitro protects nobody, except with the cheat for it: then no damage to car, couple or parcel until it has slowed down':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          read = i.update,
          W = g.world.collision,
          out = {};
        let ok = true;
        const keys = n => {
          i.update = function () {
            i.enabled = true;
            i.held = new Set(n ? ['nitro'] : []);
            i.throttle = n ? 1 : 0;
            i.steer = 0;
          };
          i.update();
        };
        for (const [k, cheat] of [
          ['van', false],
          ['van', true],
          ['bike', true],
        ]) {
          g.settings.cheatNitro = cheat;
          window.__start('danae', window.sv(14));
          g.aliens.patrols = false;
          g.encounters.next = Infinity;
          g.missions.offerJob();
          const r = g.world.roads.nearestPoint(-1500, 2450),
            v = g.vehicles.spawn(k, r.x, r.z, r.yaw, 'n');
          g.player.enter(v, 'driver');
          g.partner.enter(v, 'passenger');
          g.vehicles.traffic = () => {};
          const all = () =>
              [
                v.health,
                g.player.health + g.player.armor,
                g.partner.health,
                g.missions.condition,
              ].map(x => +x.toFixed(1)),
            hit = () => {
              g.vehicles.damage(v, 20);
              g.player.hurt(10);
              g.partner.hurt(10);
            },
            h = W.height,
            res = W.resolve;
          keys(false);
          await window.run(0.3);
          const a = all();
          hit();
          const b = all();
          keys(true);
          W.height = () => 5;
          W.resolve = () => null;
          await window.run(4.5);
          W.resolve = res;
          const fast = v.speed;
          W.addBox(
            v.s.x + Math.sin(v.s.yaw) * 60,
            v.s.z + Math.cos(v.s.yaw) * 60,
            60,
            0.5,
            v.s.yaw,
            0,
            30,
          );
          hit();
          const c = all();
          let crash = 0;
          const off = g.events.on('vehicleCrash', e => {
            crash = Math.max(crash, e.impact);
          });
          await window.run(1.5);
          const d = all();
          v.s.vx = v.s.vz = 0;
          keys(false);
          await window.run(2);
          const e = all();
          hit();
          const f = all();
          W.height = h;
          if (typeof off === 'function') off();
          const same = (x, y) => x.every((q, n) => y[n] >= q - 0.05),
            less = (x, y) => [0, 1, 2].every(n => y[n] < x[n]);
          const good =
            less(a, b) &&
            fast > 60 &&
            (cheat ? same(b, c) : less(b, c)) &&
            crash > 10 &&
            (cheat ? same(c, d) : d[0] < c[0]) &&
            (!cheat || less(e, f));
          ok &&= good;
          out[k + cheat] = {good, a, b, fast, c, crash, d, e, f};
        }
        g.settings.cheatNitro = false;
        window.__start('danae', window.sv(14));
        const j =
          g.vehicles.list.find(v => v.spec.air) ??
          g.vehicles.spawn('jet', 2050, -1950, 1.57, 'jet');
        g.player.enter(j, 'driver');
        keys(true);
        await window.run(1);
        const was = j.health;
        g.vehicles.damage(j, 30);
        out.jet = {on: j.nitro.on, lost: was - j.health};
        i.update = read;
        delete g.vehicles.traffic;
        return {ok: ok && out.jet.on && out.jet.lost > 0, ...out};
      }),
  'dialogue goes on where it stopped after a pause, and says nothing meanwhile':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          ui = window.__ui,
          a = g.audio,
          wait = s => new Promise(r => setTimeout(r, s * 1000)),
          until = async f => {
            for (let i = 0; i < 100 && !f(); i++) await wait(0.05);
            return f();
          },
          at = () => a.ctx.currentTime - a.speaking.at,
          starts = [];
        window.__start('danae', window.sv(14));
        delete g.update; // in real time, as it is played
        g.voice.clear();
        await a.ctx.resume();
        const make = a.ctx.createBufferSource.bind(a.ctx);
        a.ctx.createBufferSource = () => {
          const s = make(),
            own = s.start.bind(s);
          s.start = (t, from) => {
            if (s.buffer === a.speaking?.buffer) starts.push(from);
            own(t, from);
          };
          return s;
        };
        const out = {};
        for (const screen of ['pause', 'map', 'settings']) {
          g.voice.clear();
          starts.length = 0;
          g.voice.say(['m10_last']);
          await until(() => a.speaking?.src);
          await wait(1);
          ui.show(screen);
          await until(() => !a.speaking.src);
          const heard = a.speaking.heard,
            busy = g.voice.busy;
          await wait(1);
          const mute = !a.speaking.src && a.speaking.heard === heard,
            text = document.querySelector('#subs').textContent;
          ui.show(null);
          await until(() => a.speaking.src);
          out[screen] = {
            mute,
            text,
            heard: +heard.toFixed(2),
            from: +starts[1]?.toFixed(2),
            left: +(a.speaking.buffer.duration - at()).toFixed(2),
            busy: +busy.toFixed(2),
          };
        }
        // paused while the clip is still on its way, and cut off for good
        g.voice.clear();
        g.voice.play('m10_last');
        ui.show('pause');
        await wait(0.8);
        out.early = !!a.speaking && !a.speaking.src;
        ui.show(null);
        out.late = await until(() => !!a.speaking?.src);
        g.voice.play('m10_dora');
        g.voice.clear();
        await wait(0.6);
        out.gone = a.speaking === null;
        delete a.ctx.createBufferSource;
        return {
          ok:
            ['pause', 'map', 'settings'].every(k => {
              const r = out[k];
              return (
                r.mute &&
                r.text.length > 20 &&
                r.heard > 0.6 &&
                r.from === r.heard &&
                Math.abs(r.left + 0.25 - r.busy) < 0.3
              );
            }) &&
            out.early &&
            out.late &&
            out.gone,
          ...out,
        };
      }),
  'the jet runs out of afterburner and gathers it again; every cheat does what it says, and nothing when it is off':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          own = i.down.bind(i),
          S = g.settings,
          out = {};
        window.__start('danae', window.sv(14));
        g.aliens.patrols = false;
        const burn = async key => {
          g.air.tour(0, 0, 0, 3000);
          const v = g.player.vehicle;
          i.down = a => a === key || own(a);
          let on = 0;
          await window.run(14, () => {
            g.cam.pitch = 0;
            if (v.nitro.on) on += 1 / 30;
            return false;
          });
          const r = [Math.round(on), v.nitro.on, Math.round(v.flight.speed)];
          i.down = own;
          await window.run(11);
          return [...r, +v.nitro.tank.toFixed(1)];
        };
        out.after = await burn('nitro');
        out.hyper = await burn('hyper');
        S.cheatBoost = true;
        out.endless = await burn('hyper');
        S.cheatBoost = false;
        const hits = () => {
          const j = g.player.vehicle,
            was = j.health;
          g.vehicles.damage(j, 50);
          return was - j.health;
        };
        g.air.tour(0, 0, 0, 3000);
        const jet = [hits()];
        S.cheatHealth = true;
        jet.push(hits());
        g.vehicles.shatter(g.player.vehicle);
        jet.push(!!g.air.jet);
        const rockets = async () => {
          g.air.missiles = 8;
          g.air.fire(g.air.jet);
          return g.air.missiles;
        };
        jet.push(await rockets());
        S.cheatAmmo = true;
        jet.push(await rockets());
        S.cheatAmmo = S.cheatHealth = false;
        out.jet = jet;
        window.__start('danae', window.sv(14));
        g.aliens.patrols = false;
        g.placeCouple(-300, 2440, 0);
        const p = g.player,
          a = g.arsenal,
          foot = async () => {
            p.health = p.maxHealth;
            p.armor = 0;
            p.hurt(30);
            const hp = Math.round(p.maxHealth - p.health);
            a.loaded[a.current] = 10;
            a.cooldown = a.reloading = 0;
            i.fire = false;
            await window.run(0.1);
            i.fire = true;
            await window.run(0.6);
            i.fire = false;
            const shots = 10 - a.loaded[a.current];
            g.bond = 0;
            await window.run(0.1);
            p.teleport(-300, 2440);
            g.cam.yaw = 0;
            let top = 0;
            await window.run(1.5, () => {
              i.moveY = 1;
              i.held.add('run');
              top = Math.max(top, Math.hypot(p.vel.x, p.vel.z));
              return false;
            });
            i.moveY = 0;
            i.held.clear();
            return {
              hp,
              shots,
              bond: g.bond,
              top: +top.toFixed(1),
              power: +g.career.power.toFixed(2),
            };
          };
        out.plain = await foot();
        for (const k of ['Health', 'Ammo', 'Speed', 'Damage', 'Bond'])
          S['cheat' + k] = true;
        out.cheats = await foot();
        for (const k of ['Health', 'Ammo', 'Speed', 'Damage', 'Bond'])
          S['cheat' + k] = false;
        const {plain, cheats} = out;
        return {
          ok:
            Math.abs(out.after[0] - 9) <= 1 &&
            !out.after[1] &&
            out.after[3] === 1 &&
            Math.abs(out.hyper[0] - 6) <= 1 &&
            !out.hyper[1] &&
            out.endless[0] >= 13 &&
            out.endless[1] &&
            out.endless[2] > out.hyper[2] * 2 &&
            jet[0] === 50 &&
            jet[1] === 0 &&
            jet[2] &&
            jet[3] === 7 &&
            jet[4] === 8 &&
            plain.hp > 0 &&
            plain.shots > 0 &&
            plain.bond < 100 &&
            cheats.hp === 0 &&
            cheats.shots === 0 &&
            cheats.bond === 100 &&
            cheats.top > plain.top * 1.8 &&
            Math.abs(cheats.power - plain.power * 10) < 0.2,
          ...out,
        };
      }),
  'cutscenes: no line is cut off, no shot runs out while somebody talks':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          L = (await import('/src/story/lines.json')).default,
          out = {};
        let ok = true;
        const clip = async f => {
          const a = new Audio(`audio/voice/${f}.mp3`);
          a.preload = 'metadata';
          await new Promise((r, x) => {
            a.onloadedmetadata = r;
            a.onerror = () => x(new Error(f));
          });
          return a.duration;
        };
        for (const [id, m] of [
          ['intro', 0],
          ['signal', 1],
          ['recruit', 3],
          ['training', 3],
          ['breach', 7],
          ['landing', 8],
          ['debrief', 8],
        ]) {
          window.__start('danae', window.sv(m));
          g.scenes.abort();
          g.missions.active = false;
          await window.run(0.1);
          const lens = {},
            V = g.voice,
            play = V.play.bind(V),
            s = g.scenes;
          const c = (await import('/src/story/cutscenes.ts')).CUTSCENES;
          for (const line of Object.keys(L))
            if (
              !lens[line] &&
              new RegExp(
                id === 'intro'
                  ? '^in_'
                  : id === 'signal'
                    ? '^sp_'
                    : id === 'recruit'
                      ? '^rc_'
                      : id === 'training'
                        ? '^tr_'
                        : id === 'breach'
                          ? '^br_'
                          : id === 'landing'
                            ? '^ml_'
                            : '^(un_|m9_win)',
              ).test(line)
            ) {
              const r = L[line][0];
              lens[line] = await clip(
                `${line}.${r === 'lead' ? 'danae' : r === 'partner' ? 'nikos' : r}`,
              );
            }
          let now = '',
            cut = [],
            still = 0,
            worst = 0,
            last = -1;
          V.play = x => {
            if (V.busy > 0.35) cut.push(now);
            now = x;
            play(x);
            V.token++;
            V.busy = (lens[x] ?? 3) + 0.25;
          };
          void g.playScene(id);
          let secs = 0;
          while (s.playing && secs < 150) {
            await window.run(1 / 30);
            secs += 1 / 30;
            const q = s.k;
            still =
              q === last && V.busy > 0 && g.renderer.get('fade') < 0.95
                ? still + 1 / 30
                : 0;
            worst = Math.max(worst, still);
            last = q;
          }
          V.play = play;
          delete V.play;
          const good = !s.playing && !cut.length && worst < 1.5;
          ok &&= good;
          out[id] = {
            good,
            secs: +secs.toFixed(1),
            cut,
            still: +worst.toFixed(1),
          };
        }
        return {ok, ...out};
      }),
  'footsteps: each kind of ground has its own sound, feet and sound agree, and everyone with legs is heard':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          i = window.__input,
          {surfaceAt, GROUNDS} = await import('/src/world/surface.ts'),
          L = await import('/src/world/layout.ts'),
          W = g.world,
          r = W.roads,
          out = {found: {}};
        window.__start('danae', window.sv(14));
        g.encounters.next = Infinity;
        await window.run(0.5);
        g.pedestrians.update = () => {};
        const e = r.edges.find(q => q.urban && q.len > 50),
          P = {x: 0, z: 0, dx: 0, dz: 0};
        r.sample(e, e.a, 25, P);
        const c = r.edges.find(q => !q.urban && q.len > 120),
          Q = {x: 0, z: 0, dx: 0, dz: 0};
        r.sample(c, c.a, 60, Q);
        out.places = {
          road: surfaceAt(W, P.x, P.z),
          pavement: surfaceAt(
            W,
            P.x - P.dz * (e.half + 2),
            P.z + P.dx * (e.half + 2),
          ),
          country: surfaceAt(W, Q.x, Q.z),
          verge: surfaceAt(
            W,
            Q.x - Q.dz * (c.half + 1),
            Q.z + Q.dx * (c.half + 1),
          ),
          runway: surfaceAt(W, L.RUNWAY.x, L.RUNWAY.z),
          field: surfaceAt(W, 2400, 900),
        };
        const spots = {};
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < 60000 && Object.keys(spots).length < 7; k++) {
          const x = (rnd() - 0.5) * 8400,
            z = (rnd() - 0.5) * 8400,
            s = surfaceAt(W, x, z),
            h = W.height(x, z);
          if (
            !spots[s] &&
            h > -0.5 &&
            [2, 4, 6, 8].every(
              d => surfaceAt(W, x, z + d) === s && W.height(x, z + d) > -0.7,
            )
          )
            spots[s] = [x, z];
        }
        const names = [];
        const play = g.audio.play.bind(g.audio);
        g.audio.play = (n, o) => {
          names.push(n);
          play(n, o);
        };
        const only = () => names.filter(n => /^step_[a-z]+[123]$/.test(n));
        for (const [s, at] of Object.entries(spots)) {
          g.player.teleport(...at);
          g.partner.teleport(at[0] + 200, at[1]);
          g.brain.orders = 'hold';
          g.cam.yaw = 0;
          await window.run(0.3);
          names.length = 0;
          await window.run(1.4, () => {
            g.cam.yaw = 0;
            i.moveY = 1;
            return false;
          });
          i.moveY = 0;
          out.found[s] = {
            heard: only().length,
            right: only().filter(n => n.startsWith(`step_${s}`)).length,
          };
        }
        g.brain.orders = 'follow';
        const count = async (s, f) => {
          names.length = 0;
          await window.run(s, f);
          return only().length;
        };
        g.placeCouple(-300, 2440, 0);
        g.partner.teleport(-300, 2500);
        g.brain.orders = 'hold';
        await window.run(0.5);
        out.still = await count(2);
        out.jog = await count(3, () => {
          g.cam.yaw = 0;
          i.moveY = 1;
          return false;
        });
        g.placeCouple(-300, 2440, 0);
        g.partner.teleport(-300, 2500);
        await window.run(0.3);
        out.run = await count(3, () => {
          g.cam.yaw = 0;
          i.moveY = 1;
          i.held.add('run');
          i.keys.add('ShiftLeft');
          return false;
        });
        i.moveY = 0;
        i.keys.clear();
        i.held.clear();
        names.length = 0;
        i.queued.add('jump');
        i.hit.add('jump');
        g.player.vel.y = 5.6;
        g.player.grounded = false;
        await window.run(1.5);
        out.landed = names.includes('land');
        g.brain.orders = 'follow';
        g.partner.teleport(g.player.pos.x + 14, g.player.pos.z);
        out.partner = await count(2.5);
        const s = g.squad.add(
          'soldier_a_m',
          g.player.pos.x + 15,
          g.player.pos.z + 3,
          0,
        );
        await window.run(0.2);
        out.soldier = await count(2.5);
        g.squad.clear();
        g.brain.orders = 'hold';
        await window.run(1);
        g.player.health = 1e6;
        g.partner.health = 1e6;
        for (const k of ['grunt', 'brute', 'walker', 'titan', 'drone']) {
          g.aliens.clear();
          g.aliens.spawn(k, g.player.pos.x + 13, g.player.pos.z + 9);
          out[k] = await count(3, () => {
            g.aliens.list.forEach(a => {
              a.health = 1e6;
            });
            return false;
          });
        }
        g.aliens.clear();
        const v = g.callVehicle('van');
        g.player.enter(v, 'driver');
        g.partner.enter(v, 'passenger');
        await window.run(0.5);
        out.car = await count(2);
        const files = await Promise.all(
          [
            ...GROUNDS.flatMap(s => [1, 2, 3].map(n => `step_${s}${n}`)),
            'step_gear',
            'step_heavy',
            'land',
            'roll',
          ].map(n =>
            fetch(`audio/sfx/${n}.mp3`).then(
              q => q.ok && +q.headers.get('content-length') > 900,
            ),
          ),
        );
        g.audio.play = play;
        const q = out.places;
        return {
          ok:
            q.road === 'asphalt' &&
            q.pavement === 'stone' &&
            q.country === 'asphalt' &&
            q.verge === 'dirt' &&
            q.runway === 'asphalt' &&
            q.field === 'dirt' &&
            Object.keys(spots).length >= 7 &&
            Object.values(out.found).every(
              f => f.heard >= 2 && f.right >= f.heard - 1,
            ) &&
            out.still === 0 &&
            out.jog >= 6 &&
            out.jog <= 12 &&
            out.run > out.jog &&
            out.landed &&
            out.partner > 2 &&
            out.soldier > 2 &&
            out.grunt > 2 &&
            out.brute > 2 &&
            out.walker > 2 &&
            out.titan > 0 &&
            out.drone === 0 &&
            out.car === 0 &&
            files.every(Boolean),
          ...out,
          files: files.filter(Boolean).length,
        };
      }),
  'people waiting for a parcel call out when you come near, once, and grow impatient':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          m = g.missions,
          out = {},
          said = [];
        const L = await import('/src/story/missions.ts'),
          play = g.voice.play.bind(g.voice);
        g.voice.play = id => {
          said.push(id);
          play(id);
        };
        for (const mi of [0, 1, 2])
          for (const s of L.MISSIONS[mi].steps) {
            if (s.do !== 'deliver') continue;
            window.__start('danae', window.sv(mi));
            if (!m.active) m.begin();
            await window.run(0.2);
            if (g.scenes.playing) {
              g.scenes.skip();
              await window.run(0.3);
            }
            m.step = m.mission.steps.indexOf(s) - 1;
            m.next();
            g.voice.clear();
            const f = s.item === 'beacon' ? 1 : -1;
            if (g.player.vehicle) {
              g.player.leaveSeat();
              g.partner.leaveSeat();
            }
            g.player.teleport(s.at[0], s.at[1] + 40 * f);
            g.partner.teleport(s.at[0] + 3, s.at[1] + 42 * f);
            said.length = 0;
            await window.run(2);
            const far = said.includes(s.to.hello);
            g.player.teleport(s.at[0], s.at[1] + 8 * f);
            g.voice.clear();
            let mouth = false,
              talk = false;
            await window.run(3, () => {
              const c = g.customers.list[0];
              if (c?.rig.speaking) {
                mouth = true;
                talk ||= c.rig.clip === 'Talk';
              }
              return false;
            });
            const near = said.filter(x => x === s.to.hello).length;
            g.voice.clear();
            await window.run(22);
            const n = said.filter(x => x === 'n_f' || x === 'n_m').length,
              again = said.filter(x => x === s.to.hello).length;
            g.player.teleport(s.at[0], s.at[1]);
            await window.run(9, () => said.includes(s.to.line));
            out[s.to.hello] = {
              ok:
                !far &&
                near === 1 &&
                again === 1 &&
                mouth &&
                talk &&
                n === (s.to.role === 'prof' ? 0 : 1) &&
                said.includes(s.to.line),
              far,
              near,
              again,
              mouth,
              talk,
              n,
              thanks: said.includes(s.to.line),
            };
          }
        window.__start('danae', window.sv(14));
        g.encounters.next = Infinity;
        await window.run(0.3);
        m.offerJob();
        const j = m.job;
        g.player.teleport(j.x, j.z - 8);
        g.voice.clear();
        said.length = 0;
        await window.run(3);
        out.job = {
          ok: said.filter(x => x === j.to.hello).length === 1,
          said: [...said],
        };
        g.voice.play = play;
        return {
          ok:
            Object.keys(out).length === 6 &&
            Object.values(out).every(o => o.ok),
          ...out,
        };
      }),
  'the war zone: there only during the war, never in the way of roads, drop boxes or missions, and gone afterwards, except for the cage round the sun':
    async p =>
      p.evaluate(async () => {
        const g = window.__game,
          w = g.war,
          sky = g.world.sky,
          look = async m => {
            window.__start('danae', window.sv(m));
            await window.run(1);
            return {
              on: w.group.visible,
              solids: w.counts.solids,
              cage: +sky.cage.toFixed(1),
              ship: g.scenes.ship.visible,
              power: g.world.city.power.value,
            };
          },
          before = await look(1),
          war = await look(5),
          after = await look(9),
          net = g.world.roads;
        const lane = w.wrecks.filter(s => {
            const n = net.nearestPoint(s.x, s.z);
            return n.dist < n.edge.half * 0.5 + 1.9;
          }).length,
          night = [];
        window.__start('danae', window.sv(5));
        for (const h of [2, 9, 14, 22]) {
          sky.hour = h;
          await window.run(0.2);
          night.push(+(sky.hemi.intensity + sky.sun.intensity).toFixed(2));
        }
        g.flags.add('spire1');
        await window.run(12);
        const dead = w.spikes.get('spire1').k < 0.1,
          live = w.spikes.get('spire2').k > 0.9;
        const size = {half: 2920 * 2, hits: 0};
        for (let i = 0, n = 0; i < 4000; i++) {
          const x = -4500 + (i % 80) * 115,
            z = -4500 + Math.floor(i / 80) * 180;
          if (g.world.height(x, z) > 1) {
            n++;
            if (Math.hypot(x - 1350, z - 700) < 2920) size.hits++;
            size.part = +(size.hits / n).toFixed(2);
          }
        }
        return {
          ok:
            !before.on &&
            !before.solids &&
            !before.cage &&
            before.power === 1 &&
            war.on &&
            war.solids > 80 &&
            war.cage === 1 &&
            war.ship &&
            war.power < 0.3 &&
            !after.on &&
            !after.solids &&
            after.cage === 1 &&
            after.ship &&
            after.power === 1 &&
            !lane &&
            dead &&
            live &&
            night.every(k => k > 1) &&
            size.part > 0.45,
          before,
          war,
          after,
          lane,
          night,
          dead,
          live,
          covered: size.part,
          counts: w.counts,
        };
      }),
  'difficulty changes damage, wave size and mercy': async p =>
    p.evaluate(async () => {
      const g = window.__game,
        out = {};
      for (const d of ['story', 'normal', 'hard', 'titan']) {
        g.settings.difficulty = d;
        window.__start('danae', window.sv(4));
        const base = g.difficulty.damageTaken;
        g.missions.failures = 3;
        const eased = g.difficulty.damageTaken;
        g.missions.failures = 0;
        g.aliens.clear();
        g.missions.spawnWave({grunt: 4}, g.player.pos.x, g.player.pos.z, 'w');
        await window.run(0.1);
        out[d] = {
          base,
          eased,
          n: g.aliens.list.filter(a => a.wave === 'w').length,
        };
      }
      const o = Object.values(out);
      return {
        ok:
          o.every(
            (x, i) => !i || (x.base > o[i - 1].base && x.n >= o[i - 1].n),
          ) &&
          out.titan.n > out.story.n &&
          out.normal.eased < out.normal.base &&
          out.titan.eased === out.titan.base,
        out,
      };
    }),
  'Greek: menus, objectives and subtitles switch without a reload': async p => {
    await p.click('[data-act=settings]');
    await p.selectOption('[name=language]', 'el');
    await p.waitForTimeout(200);
    return p.evaluate(async () => {
      performance.setResourceTimingBufferSize(2000);
      /* the dev server alone fills the default 250 */ const g = window.__game,
        heads = [...document.querySelectorAll('[data-t], #s-settings label')]
          .map(e => e.textContent.trim())
          .filter(Boolean),
        latin = heads.filter(
          s => /[A-Za-z]{3,}/.test(s) && !/[Α-Ωα-ω]/.test(s),
        );
      window.__start('danae', window.sv(4));
      await window.run(0.5);
      g.voice.clear();
      g.voice.say(['m1_hi']);
      await window.run(0.5);
      const sub = document.querySelector('#subs').textContent,
        goal = g.missions.objective;
      await new Promise(r => setTimeout(r, 800));
      const clip = performance
        .getEntriesByType('resource')
        .some(e => e.name.includes('voice/el/m1_hi.nikos'));
      return {
        clip,
        ok:
          clip &&
          document.documentElement.lang === 'el' &&
          latin.length === 0 &&
          /[α-ω]/.test(sub) &&
          /[α-ω]/.test(goal),
        latin,
        sub,
        goal,
      };
    });
  },
};
// A second argument such as 2/4 runs only that part, each with a browser of its own, which keeps the memory low.
const [part, parts] = (process.argv[3] ?? '1/1').split('/').map(Number),
  names = Object.keys(T)
    .filter(n => !process.argv[2] || n.includes(process.argv[2]))
    .filter((_, i) => i % parts === part - 1);
const worker = async () => {
  for (let n = names.shift(); n; n = names.shift()) {
    const {page, errors, close} = await b.player('/', {
      viewport: {width: 640, height: 360},
      settings: {quality: 'low'},
    });
    try {
      await page.waitForSelector('#s-main.on', {timeout: 45000});
      await page.waitForTimeout(700);
      await page.evaluate(manual);
      const r = await T[n](page);
      if (!r.ok || errors.length) bad++;
      console.log(
        r.ok && !errors.length ? 'PASS' : 'FAIL',
        n,
        JSON.stringify(r),
        errors.slice(0, 2).join('\n'),
      );
    } catch (e) {
      bad++;
      console.log('FAIL', n, String(e).slice(0, 400));
    }
    await close();
  }
};
await Promise.all([worker(), worker()]);
await b.close();
process.exit(bad ? 1 : 0);
