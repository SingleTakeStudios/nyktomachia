// Runs inside the page. Plays missions through the public game state, stepping the simulation faster than real time.
window.bot = async (mission, {limit = 700, invulnerable = false} = {}) => {
  const g = window.__game,
    i = window.__input,
    log = [],
    STEP = 1 / 30,
    D = Math.hypot;
  let sim = 0,
    fails = 0,
    last = '',
    stuckAt = 0,
    minHp = 100;
  const athens = /region=athens/.test(location.search),
    city = /region=/.test(location.search),
    save = city
      ? (await import('/src/story/missions.ts')).practice(mission, 'danae')
      : mission
        ? {
            v: 2,
            hero: 'danae',
            mission,
            x: -290,
            z: 2430,
            hour: 9,
            cash: 500,
            health: 100,
            armor: 50,
            ammo: {pistol: 90, rifle: 300, launcher: 24, shotgun: 40},
            weapons:
              mission > 5
                ? ['pistol', 'rifle', 'shotgun', 'launcher', 'arc']
                : mission > 4
                  ? ['pistol', 'rifle', 'shotgun', 'launcher']
                  : ['pistol', 'rifle'],
            grenades: 4,
            upgrades: {},
            visited: ['hq'],
            stats: {},
            savedAt: 0,
          }
        : null;
  window.__start('danae', save, city);
  const realUi = g.ui.failed;
  g.borders.go = () => {};
  /* the page stays */ g.ui.failed = why => {
    fails++;
    log.push(`FAIL ${why} at step ${g.missions.step}`);
    stuckAt = sim;
    g.retry();
  };
  const step = Object.getPrototypeOf(g).update.bind(g);
  g.update = () => {}; // the bot, not requestAnimationFrame, advances time
  const hop = (x, z) => {
      g.player.teleport(x, z);
      if (!g.partner.vehicle) g.partner.teleport(x + 2, z);
    },
    moveCar = (v, x, z) => {
      v.s.x = x;
      v.s.z = z;
      v.s.y = g.world.height(x, z);
      v.s.vx = v.s.vz = 0;
    };
  const fight = () => {
    const p = g.player,
      e = p.eye();
    let t = null,
      bd = g.heights ? 60 : 90;
    for (const a of g.aliens.list)
      if (a.alive && g.still.rate(a.pos.x, a.pos.y, a.pos.z) > 0.5) {
        const d = a.pos.distanceTo(p.pos),
          q = a.aimPoint(a.pos.clone());
        if (d < bd && g.world.collision.clear(e.x, e.y, e.z, q.x, q.y, q.z)) {
          bd = d;
          t = q;
        }
      }
    const st = g.aliens.structures.find(
      s => s.health > 0 && s.pos.distanceTo(p.pos) < 60,
    );
    if (!t && st) t = st.pos.clone().setY(st.pos.y + 6);
    if (!t) return false;
    const c = g.camera.position;
    g.cam.yaw = Math.atan2(t.x - c.x, t.z - c.z);
    g.cam.pitch = Math.atan2(t.y - c.y, D(t.x - c.x, t.z - c.z));
    i.aim = true;
    i.fire = Math.floor(sim * 10) % 3 !== 0;
    i.moveX = Math.sin(sim * 0.9) * 0.8;
    if (
      st &&
      bd > 40 &&
      g.still.rate(st.pos.x, st.pos.y, st.pos.z) > 0.5 &&
      g.arsenal.reserve.launcher + g.arsenal.loaded.launcher > 0
    )
      g.arsenal.select('launcher');
    else if (g.arsenal.current === 'launcher') g.arsenal.select('rifle');
    if (g.bond >= 100) g.startOverdrive();
    return true;
  };
  const start = performance.now();
  const at = g.missions.index,
    id = g.missions.mission?.id;
  while (g.missions.index === at && sim < limit) {
    i.moveX = i.moveY = i.throttle = i.steer = 0;
    i.fire = i.aim = false;
    const m = g.missions,
      s = m.current,
      p = g.player,
      key = `${m.step}:${s?.do ?? 'start'}`;
    if (key !== last) {
      log.push(`${sim.toFixed(0)}s ${key}`);
      last = key;
      stuckAt = sim;
    }
    if (
      sim - stuckAt >
      (s?.do === 'destroy' || s?.do === 'sabotage' || s?.do === 'airstrike'
        ? 480
        : 160)
    ) {
      const t0 = m.goal ?? p.pos;
      log.push(
        `STUCK ${key} at ${p.pos.x | 0},${p.pos.z | 0} health ${g.aliens.structures.map(s => `${s.id}:${s.health | 0}`)}: ${m.objective} foes=${g.aliens.list.filter(a => a.alive).map(a => a.kind + a.pos.distanceTo(p.pos).toFixed(0))} beside=${g.vehicles.list.filter(v => D(v.s.x - p.pos.x, v.s.z - p.pos.z) < 8).map(v => `${v.kind ?? v.tag} ${D(v.s.x - p.pos.x, v.s.z - p.pos.z).toFixed(1)}m, ${D(v.s.x - t0.x, v.s.z - t0.z).toFixed(1)}m from the goal`)} in=${!!p.vehicle} prompt=${g.prompt}`,
      );
      break;
    }
    if (g.cinematic) {
      if (sim - stuckAt > 25) g.scenes.skip();
    } else if (!m.active && m.mission?.start)
      hop(m.mission.start.at[0], m.mission.start.at[1] + 2);
    else if (!p.down && s) {
      if (invulnerable) p.health = p.maxHealth;
      minHp = Math.min(minHp, p.health);
      const t = m.goal ?? {x: p.pos.x, z: p.pos.z};
      const C = g.world.collision,
        top = C.roofs && !p.vehicle ? C.perch(t.x, t.z) : 0,
        roof =
          C.roofs && !p.vehicle && s.at && top > g.world.height(t.x, t.z) + 3; // up there: the way is a jump
      if (roof && s.do !== 'waves' && s.do !== 'defend') {
        const d = D(t.x - p.pos.x, t.z - p.pos.z),
          to =
            s.do === 'deliver'
              ? (g.customers.list.find(q => !q.served)?.pos ?? t)
              : t;
        if (sim - stuckAt > 60 && sim - (window.lifted ?? -99) > 30) {
          window.lifted = sim;
          log.push(`lifted onto ${t.x},${t.z}`);
          hop(t.x, t.z);
        }
        g.cam.yaw = Math.atan2(to.x - p.pos.x, to.z - p.pos.z);
        if (d > 0.8) i.moveY = 1;
        const wall = C.top(
          p.pos.x + Math.sin(g.cam.yaw) * 3,
          p.pos.z + Math.cos(g.cam.yaw) * 3,
          0.5,
        );
        if (
          p.grounded &&
          d > 3 &&
          ((top > p.pos.y + 1 && d < 60) ||
            C.floor(
              p.pos.x + Math.sin(g.cam.yaw) * 1.2,
              p.pos.z + Math.cos(g.cam.yaw) * 1.2,
              p.pos.y,
            ) <
              p.pos.y - 2 ||
            wall > p.pos.y + 1)
        )
          i.hit.add('jump');
        i.keys.add('ShiftLeft');
      } else if (s.do === 'leap') {
        const v = g.vehicles.byTag('van'),
          R = {x: -872, z: -339.5, dx: 0.949, dz: -0.316};
        if (v && !p.vehicle) p.enter(v, 'driver');
        if (v && v.s.grounded && !g.drift.flight && !g.drift.across) {
          if (
            (v.s.x > -860 && Math.abs(v.speed) < 3) ||
            v.s.x < -1100 ||
            v.s.x > -800
          ) {
            moveCar(v, -968, -307);
            v.s.yaw = Math.atan2(R.dx, R.dz);
          }
          const a =
              Math.max(0, (v.s.x - R.x) * R.dx + (v.s.z - R.z) * R.dz) + 18,
            w =
              Math.atan2(R.x + R.dx * a - v.s.x, R.z + R.dz * a - v.s.z) -
              v.s.yaw;
          i.throttle = 1;
          i.steer = Math.max(
            -1,
            Math.min(1, -Math.atan2(Math.sin(w), Math.cos(w)) * 3),
          );
          i.keys.add('ShiftLeft');
        }
      } else if (s.do === 'light') {
        if (p.vehicle) p.leaveSeat();
        const l = g.stars,
          n = l.near,
          q = l.target,
          e = g.camera.position;
        if (D(n.x - p.pos.x, n.z - p.pos.z) > 1.8) {
          l.release();
          hop(n.x + 1, n.z + 1);
        } else if (
          l.held < 0 &&
          g.aliens.list.some(
            a => a.alive && D(a.pos.x - p.pos.x, a.pos.z - p.pos.z) < 45,
          ) &&
          sim - (window.shot ??= sim) < 12
        )
          fight();
        else {
          if (l.held < 0) l.take();
          window.shot = undefined;
          g.cam.yaw = Math.atan2(q.x - e.x, q.z - e.z);
          g.cam.pitch = Math.atan2(q.y - e.y, D(q.x - e.x, q.z - e.z));
        }
      } else if (s.do === 'enter') {
        const v = g.vehicles.byTag(s.tag);
        if (v && !p.vehicle) p.enter(v, 'driver');
      } else if (s.do === 'goto') {
        const d = D(t.x - p.pos.x, t.z - p.pos.z);
        if (sim - stuckAt > 2 && d > (p.vehicle ? s.r : 30)) {
          if (p.vehicle) moveCar(p.vehicle, t.x, t.z);
          else hop(t.x + 4, t.z + 4);
        } else if (p.vehicle && s.onFoot) p.leaveSeat();
        else if (d > 1 && !p.vehicle) {
          g.cam.yaw =
            Math.atan2(t.x - p.pos.x, t.z - p.pos.z) +
            (sim - stuckAt > 12 && d < 30 && Math.floor(sim / 2) % 3 === 0
              ? 1.4
              : 0);
          /* round a parked car */ i.moveY = 1;
        }
      } else if (s.do === 'deliver') {
        const d = D(t.x - p.pos.x, t.z - p.pos.z);
        if (sim - stuckAt > 2 && d > 40 && p.vehicle)
          moveCar(p.vehicle, t.x + 6, t.z - 7);
        else if (p.vehicle) p.leaveSeat();
        else if (d > 60) hop(t.x + 14, t.z);
        else {
          const c = g.customers.list.find(
            q => !q.served && D(q.pos.x - t.x, q.pos.z - t.z) < 6,
          ) ?? {pos: t};
          g.cam.yaw =
            Math.atan2(c.pos.x - p.pos.x, c.pos.z - p.pos.z) +
            (sim - stuckAt > 8 && Math.floor(sim / 3) % 2 ? 1.3 : 0);
          i.moveY = 1;
        }
      } else if (s.do === 'waves') {
        if (p.vehicle) p.leaveSeat();
        if (fight()) window.saw = sim;
        else if (roof && Math.abs(p.pos.y - top) > 4) hop(s.at[0], s.at[1]);
        else if (sim - Math.max(window.saw ?? 0, stuckAt) > 30) {
          window.saw = sim;
          hop(t.x + 32, t.z + 10);
        } /* its nose against a wall */ else if (
          t &&
          D(t.x - p.pos.x, t.z - p.pos.z) > 12
        ) {
          g.cam.yaw =
            Math.atan2(t.x - p.pos.x, t.z - p.pos.z) +
            (Math.floor(sim / 4) % 3 === 2 ? 1.2 : 0);
          g.cam.pitch = 0;
          i.moveY = 1;
          i.keys.add('ShiftLeft');
        }
      } else if (s.do === 'defend') {
        if (p.vehicle) p.leaveSeat();
        if (
          D(s.at[0] - p.pos.x, s.at[1] - p.pos.z) > s.r ||
          (roof && Math.abs(p.pos.y - C.perch(...s.at)) > 4)
        )
          hop(s.at[0], s.at[1]);
        fight();
      } else if (s.do === 'destroy') {
        if (p.vehicle) p.leaveSeat();
        if (D(t.x - p.pos.x, t.z - p.pos.z) > 160) hop(t.x + 32, t.z + 10);
        if (g.arsenal.reserve.rifle < 40) g.arsenal.refill(1);
        if (fight()) window.saw = sim;
        else if (sim - Math.max(window.saw ?? 0, stuckAt) > 25) {
          window.saw = sim;
          hop(t.x + Math.sin(sim) * 30, t.z + Math.cos(sim) * 30);
        } /* a house in between */ else if (
          D(t.x - p.pos.x, t.z - p.pos.z) > 26
        ) {
          g.cam.yaw = Math.atan2(t.x - p.pos.x, t.z - p.pos.z);
          i.moveY = 1;
        }
      } else if (s.do === 'unwind') {
        if (p.vehicle) p.leaveSeat();
        if (D(t.x - p.pos.x, t.z - p.pos.z) > 45) hop(t.x + 24, t.z - 10);
        if (g.arsenal.reserve.rifle < 40) g.arsenal.refill(1);
        if (fight()) window.saw = sim;
        else if (sim - Math.max(window.saw ?? 0, stuckAt) > 20) {
          window.saw = sim;
          hop(t.x + Math.sin(sim) * 14, t.z + Math.cos(sim) * 14);
        } else {
          g.cam.yaw = Math.atan2(t.x - p.pos.x, t.z - p.pos.z);
          i.moveY = 1;
        }
      } else if (s.do === 'sabotage') {
        if (g.arsenal.reserve.rifle < 40) g.arsenal.refill(1);
        const d = D(t.x - p.pos.x, t.z - p.pos.z);
        if (d > 30) hop(t.x + Math.sign(4650 - t.x) * 12, t.z - 5);
        if (!fight()) {
          g.cam.yaw = Math.atan2(t.x - p.pos.x, t.z - p.pos.z);
          i.moveY = d > 9 ? 1 : 0;
        }
      } else if (s.do === 'climb') {
        if (p.vehicle) p.leaveSeat();
        if (g.arsenal.reserve.rifle < 40) g.arsenal.refill(1);
        fight();
      } else if (s.do === 'train') {
        const c = g.heights.train.left[0];
        if (g.arsenal.reserve.rifle < 60) g.arsenal.refill(1);
        if (c && D(c.pos.x - p.pos.x, c.pos.z - p.pos.z) > 60) {
          if (p.vehicle) p.leaveSeat();
          hop(t.x + 14, t.z + 14);
        }
        if (c) {
          const e = g.camera.position,
            dx = c.pos.x - e.x,
            dz = c.pos.z - e.z;
          if (p.vehicle) p.leaveSeat();
          g.cam.yaw = Math.atan2(dx, dz);
          g.cam.pitch = Math.atan2(c.pos.y + 1.6 - e.y, D(dx, dz));
          i.aim = true;
          i.fire = Math.floor(sim * 10) % 3 !== 0;
        }
      } else if (s.do === 'take') {
        if (D(t.x - p.pos.x, t.z - p.pos.z) > 2) hop(t.x, t.z);
        else i.hit.add('use');
      } else if (s.do === 'land') {
        const j = g.air.jet;
        if (j) {
          if (window.lined !== m.step) {
            window.lined = m.step;
            Object.assign(j.s, {
              x: 2800,
              y: g.world.height(2050, -1950) + 45,
              z: -1950,
              yaw: -Math.PI / 2,
              grounded: false,
              pitch: 0,
            });
            j.flight.speed = 100;
          }
          i.moveY = -1;
          g.cam.yaw = -Math.PI / 2;
          g.cam.pitch = j.s.grounded ? 0 : -0.075;
        }
      } else if (s.do === 'airstrike' && s.stage === 'fighters') {
        const j = g.air.jet;
        if (j) {
          const near = g.air.targets
              .filter(x => x.kind === 'fighter' && !x.dead)
              .sort(
                (a, b) =>
                  a.pos.distanceTo(j.root.position) -
                  b.pos.distanceTo(j.root.position),
              )[0],
            e = g.camera.position,
            floor =
              g.world.height(j.s.x + j.s.vx * 3, j.s.z + j.s.vz * 3) + 220;
          g.air.select('Cannon');
          const to =
            j.s.y < floor
              ? {x: j.s.x + j.s.vx * 3, y: j.s.y + 400, z: j.s.z + j.s.vz * 3}
              : near?.pos;
          if (to) {
            g.cam.yaw = Math.atan2(to.x - e.x, to.z - e.z);
            g.cam.pitch = Math.atan2(to.y - e.y, D(to.x - e.x, to.z - e.z));
          }
          i.fire = true;
          if (
            g.air.lock &&
            Math.floor(sim * 2) !== Math.floor((sim - STEP) * 2)
          )
            i.hit.add('grenade');
        }
      } else if (s.do === 'airstrike') {
        const j = g.air.jet,
          c = g.scenes.ship.position;
        if (j) {
          const o = g.air.goals,
            near = o
              .slice()
              .sort(
                (a, b) =>
                  a.pos.distanceTo(j.root.position) -
                  b.pos.distanceTo(j.root.position),
              )[0],
            sauc = g.air.targets.find(
              x =>
                x.kind === 'saucer' && x.pos.distanceTo(j.root.position) < 700,
            ),
            d = near ? near.pos.distanceTo(j.root.position) : 0;
          g.air.select(
            near?.kind === 'generator' && g.air.fitted ? 'Laser' : 'Cannon',
          );
          window.away =
            d < (near?.kind === 'generator' ? 750 : 420)
              ? 5
              : Math.max(0, (window.away ?? 0) - STEP);
          const out = D(j.s.x - c.x, j.s.z - c.z),
            R = g.scenes.hull.r,
            under = near?.kind === 'core',
            wrong = near && (under ? j.s.y > c.y - 80 : j.s.y < c.y + 60),
            far = (r, y) => ({
              x: c.x + ((j.s.x - c.x) / out) * r,
              y,
              z: c.z + ((j.s.z - c.z) / out) * r,
            }); // the rim is the only way from one side of the ship to the other
          const to = wrong
            ? out < R + 200
              ? far(R + (city ? 330 : 900), j.s.y + (under ? 120 : -60))
              : far(
                  out + 60,
                  under ? c.y - (city ? 440 : 700) : c.y + (city ? 700 : 900),
                )
            : window.away > 0
              ? {
                  x: j.s.x + j.s.vx * 3,
                  y: under
                    ? c.y - (city ? 380 : 520)
                    : c.y + (city ? 700 : 900),
                  z: j.s.z + j.s.vz * 3,
                }
              : (sauc && Math.floor(sim / 6) % 2 ? sauc : near)?.pos;
          if (to) {
            const e = g.camera.position;
            g.cam.yaw = Math.atan2(to.x - e.x, to.z - e.z);
            g.cam.pitch = Math.atan2(to.y - e.y, D(to.x - e.x, to.z - e.z));
          }
          i.fire = window.away <= 0;
          if (
            g.air.lock &&
            g.air.weapon !== 'Laser' &&
            Math.floor(sim * 2) !== Math.floor((sim - STEP) * 2)
          )
            i.hit.add('grenade');
        }
      } else if (s.do === 'escape') {
        g.cam.yaw = athens
          ? Math.atan2(-716 - p.pos.x, 474 - p.pos.z)
          : /serres/.test(location.search)
            ? Math.atan2(809 - p.pos.x, -1187 - p.pos.z)
            : /xanthi/.test(location.search)
              ? Math.atan2(239 - p.pos.x, -780 - p.pos.z)
              : /istanbul/.test(location.search)
                ? Math.atan2(-250 - p.pos.x, 219 - p.pos.z)
                : /cairo/.test(location.search)
                  ? Math.atan2(-560 - p.pos.x, -20 - p.pos.z)
                  : /nairobi/.test(location.search)
                    ? Math.atan2(300 - p.pos.x, -420 - p.pos.z)
                    : /capetown/.test(location.search)
                      ? Math.atan2(150 - p.pos.x, -593 - p.pos.z)
                      : /paris/.test(location.search)
                        ? Math.atan2(931 - p.pos.x, 694 - p.pos.z)
                        : /london/.test(location.search)
                          ? Math.atan2(-985 - p.pos.x, 100 - p.pos.z)
                          : /newyork/.test(location.search)
                            ? Math.atan2(-700 - p.pos.x, 600 - p.pos.z)
                            : /sanfrancisco/.test(location.search)
                              ? Math.atan2(1200 - p.pos.x, 480 - p.pos.z)
                              : /rio/.test(location.search)
                                ? Math.atan2(-1000 - p.pos.x, 1700 - p.pos.z)
                                : /antarctica/.test(location.search)
                                  ? Math.atan2(-900 - p.pos.x, 1500 - p.pos.z)
                                  : /sydney/.test(location.search)
                                    ? Math.atan2(500 - p.pos.x, 1700 - p.pos.z)
                                    : /tokyo/.test(location.search)
                                      ? Math.atan2(
                                          400 - p.pos.x,
                                          -900 - p.pos.z,
                                        )
                                      : /shanghai/.test(location.search)
                                        ? Math.atan2(
                                            -300 - p.pos.x,
                                            500 - p.pos.z,
                                          )
                                        : /mumbai/.test(location.search)
                                          ? Math.atan2(
                                              900 - p.pos.x,
                                              300 - p.pos.z,
                                            )
                                          : /dubai/.test(location.search)
                                            ? Math.atan2(
                                                900 - p.pos.x,
                                                700 - p.pos.z,
                                              )
                                            : /tbilisi/.test(location.search)
                                              ? Math.atan2(
                                                  1290 - p.pos.x,
                                                  -190 - p.pos.z,
                                                )
                                              : /moscow/.test(location.search)
                                                ? Math.atan2(
                                                    -420 - p.pos.x,
                                                    420 - p.pos.z,
                                                  )
                                                : city
                                                  ? Math.atan2(
                                                      -600 - p.pos.x,
                                                      160 - p.pos.z,
                                                    )
                                                  : Math.PI / 2;
        i.moveY = 1;
        i.keys.add('ShiftLeft');
      }
    } else if (p.down) {
      /* wait for the partner */
    }
    i.held.clear();
    for (const k of i.keys)
      if (k === 'ShiftLeft') {
        i.held.add('run');
        i.held.add('nitro');
      }
    i.enabled = true;
    step(STEP);
    i.keys.clear();
    i.hit.clear();
    sim += STEP;
    if (Math.round(sim * 30) % 20 === 0) await new Promise(r => setTimeout(r));
    else await null;
  }
  g.ui.failed = realUi;
  return {
    id,
    done: g.missions.index !== at,
    fails,
    sim: Math.round(sim),
    minHp: Math.round(minHp),
    wall: Math.round(performance.now() - start),
    cash: g.cash,
    log,
    bad: [g.player.pos, g.partner.pos].some(
      v => !Number.isFinite(v.x + v.y + v.z),
    ),
  };
};
