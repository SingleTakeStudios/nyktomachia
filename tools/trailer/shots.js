// The trailer's shot list. go() sets a shot up, `warm` seconds pass unseen, roll() runs on the first frame, and `s` seconds are recorded.
// hud: true keeps the game's own HUD on screen.
const chase =
  (v, back, side, up, ahead = 6, fov = 46, high = 1.2) =>
  () => {
    const s = v.s,
      S = Math.sin(s.yaw),
      C = Math.cos(s.yaw);
    return [
      s.x - S * back + C * side,
      Math.max(
        s.y + up,
        __game.world.height(
          s.x - S * back + C * side,
          s.z - C * back - S * side,
        ) + 0.4,
      ),
      s.z - C * back - S * side,
      s.x + S * ahead,
      s.y + high,
      s.z + C * ahead,
      fov,
    ];
  };
const scene = (id, n, s, prep, mute = true, m = 1) => ({
  s,
  warm: 0.3,
  go(g, i, k) {
    k.start(m);
    prep?.(g, k);
  },
  roll(g, i, k) {
    k.scene(id, n, mute);
  },
});
const drive = (kind, x, z, back, goal, hour, m, cam, s, more) => ({
  s,
  warm: 1.5,
  go(g, i, k) {
    k.start(m);
    g.world.sky.hour = hour;
    const v = k.ride(kind, x, z, back, goal, 17);
    if (cam) k.cam(cam(v));
    more?.(g, k, v, i);
  },
});
const obs = [-1150, 330],
  land = [1350, 700],
  fort = [2850, -2150];
const battle = (m, x, z, yaw, hour, foes, s, more = {}) => ({
  s,
  warm: more.warm ?? 1.2,
  hud: more.hud,
  seed: more.seed,
  go(g, i, k) {
    k.start(m);
    k.tough(g);
    g.world.sky.hour = hour;
    g.placeCouple(x, z, yaw);
    g.arsenal.current = more.gun ?? 'rifle';
    for (const [kind, a, d] of foes)
      g.aliens.spawn(
        kind,
        x + Math.sin(yaw + a) * d,
        z + Math.cos(yaw + a) * d,
      );
    more.go?.(g, i, k);
    const f = more.fight ?? {};
    rig.pre = t => {
      k.fight(f);
      more.each?.(g, i, k, t);
    };
  },
});
const jet = (stage, s, each, more = {}) => ({
  s,
  warm: more.warm ?? 2,
  hud: more.hud,
  go(g, i, k) {
    k.start(8);
    k.tough(g);
    g.career.add = () => {};
    g.world.sky.hour = 7.4;
    g.air.begin(stage);
    more.go?.(g, i, k);
    const j = g.air.jet;
    if (j) {
      const hp = j.spec.health;
      rig.pre = t => {
        j.health = hp;
        each(g, i, k, t, j);
      };
    }
  },
});
const at = (g, x) => {
  const c = g.camera.position;
  return Math.atan2(x.x - c.x, x.z - c.z);
};

var SHOTS = {
  // ---- before
  earth: scene('intro', 0, 7.6, null, false, 0),
  dive: scene('intro', 1, 4.2, null, true, 0),
  isle: scene('intro', 2, 8.6, null, false, 0),
  depot: scene('intro', 3, 5, null, true, 0),
  danae: scene('intro', 4, 4, null, true, 0),
  nikos: scene('intro', 5, 5, null, true, 0),
  couple: scene('intro', 6, 5, null, true, 0),
  van_town: drive(
    'van',
    120,
    2553,
    false,
    [900, 2400],
    10,
    1,
    v => chase(v, -6.5, 3.2, 1.3, -2, 44),
    4,
  ),
  van_coast: drive(
    'van',
    -1500,
    2450,
    true,
    [-2700, 1900],
    16.8,
    1,
    v => {
      let c;
      return t => {
        const s = v.s;
        c ??= [
          s.x + Math.sin(s.yaw) * 34 + Math.cos(s.yaw) * 6,
          s.z + Math.cos(s.yaw) * 34 - Math.sin(s.yaw) * 6,
        ];
        return [
          c[0],
          __game.world.height(...c) + 1,
          c[1],
          s.x,
          s.y + 1.2,
          s.z,
          40,
        ];
      };
    },
    4,
  ),
  bike: {
    s: 4,
    warm: 1.2,
    hud: true,
    go(g, i, k) {
      k.start(1);
      g.world.sky.hour = 17.6;
      const r = g.world.roads.nearestPoint(-1500, 2450),
        y = r.yaw + Math.PI;
      g.placeCouple(r.x, r.z, y);
      const v = g.vehicles.spawn('bike', r.x, r.z, y, 't');
      g.player.enter(v, 'driver');
      g.partner.enter(v, 'passenger');
      v.s.vx = Math.sin(y) * 30;
      v.s.vz = Math.cos(y) * 30;
      g.cam.yaw = y;
      i.keys.add('KeyW');
    },
    roll(g, i) {
      i.keys.add('ShiftLeft');
    },
  },
  handover: {
    s: 5,
    warm: 1.2,
    go(g, i, k) {
      k.start(0, false);
      g.scenes.skip();
      const mid = u => {
        const c = g.customers.list[0]?.pos ?? g.player.pos,
          p = g.player.pos,
          x = (c.x + p.x) / 2,
          z = (c.z + p.z) / 2;
        return [x + 3.4 - u * 0.1, p.y + 1.6, z - 0.9, x, p.y + 1.15, z, 42];
      };
      k.later(() => {
        const q = g.missions;
        q.step = q.mission.steps.findIndex(s => s.do === 'deliver') - 1;
        q.next();
        const t = q.current.at;
        g.partner.leaveSeat();
        g.player.teleport(t[0], t[1] - 3.2, 0);
        g.partner.teleport(t[0] - 2, t[1] - 4, 0);
        rig.muteVoice = true;
        g.marker.scale.setScalar(0);
        g.marker.material.visible = false;
        g.voice.clear();
        k.cam(mid);
      });
    },
    roll(g, i) {
      g.cam.yaw = 0;
      i.keys.add('KeyW');
      rig.pre = t => {
        if (t > 1.1) i.keys.delete('KeyW');
      };
    },
  },
  // ---- the crate
  crate: drive(
    'van',
    -560,
    1430,
    true,
    [-1130, 420],
    17.6,
    2,
    v => chase(v, 9, 3.6, 2.3, 10, 44),
    6,
  ),
  crate_front: drive(
    'van',
    -760,
    1130,
    true,
    [-1130, 420],
    17.5,
    2,
    v => chase(v, -7, -2.2, 1.5, 0, 38),
    6,
  ),
  fleet1: scene('signal', 1, 8),
  fleet2: scene('signal', 2, 7.6),
  fleet3: scene('signal', 3, 5),
  arr0: scene(
    'arrival',
    0,
    4.5,
    g => {
      g.world.sky.hour = 17.4;
      g.placeCouple(-1138, 362, 0);
    },
    true,
    3,
  ),
  arr1: scene(
    'arrival',
    1,
    8.5,
    g => {
      g.world.sky.hour = 17.4;
      g.placeCouple(-1138, 362, 0);
    },
    true,
    3,
  ),
  arr2: scene(
    'arrival',
    2,
    7,
    g => {
      g.world.sky.hour = 17.4;
      g.placeCouple(-1138, 362, 0);
    },
    true,
    3,
  ),
  arr3: scene(
    'arrival',
    3,
    5,
    g => {
      g.world.sky.hour = 17.4;
      g.placeCouple(-1138, 362, 0);
    },
    true,
    3,
  ),
  // ---- six months
  sun1: scene('training', 1, 7, null, true, 4),
  sun2: scene('training', 2, 6, null, true, 4),
  sun3: scene('training', 3, 5.5, null, true, 4),
  fortsweep: scene('training', 5, 7, null, true, 4),
  drill: scene('training', 6, 5.4, null, false, 4),
  parking: {
    s: 5,
    warm: 0.3,
    go(g, i, k) {
      k.start(4);
    },
    roll(g, i, k) {
      k.scene('training', 7, true);
      rig.pre = t => {
        if (t > 0.45) {
          rig.pre = null;
          rig.muteVoice = false;
          g.voice.say(['tr_2']);
          rig.muteVoice = true;
        }
      };
    },
  },
  sgt: scene('training', 9, 10, null, false, 4),
  march: scene('training', 10, 4, null, true, 4),
  // ---- the war
  chora: battle(
    4,
    320,
    2461,
    0,
    17.9,
    [
      ['grunt', -0.35, 20],
      ['grunt', 0, 26],
      ['brute', 0.2, 32],
      ['drone', -0.15, 24],
      ['walker', 0.1, 40],
      ['grunt', 0.3, 24],
    ],
    6,
    {hud: true},
  ),
  boom: {
    s: 4,
    warm: 0.8,
    go(g, i, k) {
      k.start(4);
      k.tough(g);
      g.world.sky.hour = 17;
      g.arsenal.current = 'rifle';
      g.placeCouple(320, 2461, Math.PI);
      g.partner.teleport(322, 2462.5, Math.PI);
      k.cam(t => {
        const p = g.player.pos,
          q = g.partner.pos;
        return [
          (p.x + q.x) / 2 + 0.6,
          p.y + 0.75,
          Math.min(p.z, q.z) - 5.2,
          (p.x + q.x) / 2,
          p.y + 1.35,
          p.z,
          32,
        ];
      });
    },
    roll(g, i) {
      g.cam.yaw = Math.PI;
      i.keys.add('KeyW');
      i.keys.add('ShiftLeft');
      let n = 0;
      rig.pre = t => {
        if (t > 0.55 + n * 0.5 && n < 5) {
          const p = g.player.pos.clone();
          p.x += [2, -7, 8, -3, 5][n];
          p.z += 13 + n * 2;
          p.y += 1;
          g.combat.explode(p, 7, 0, true);
          n++;
        }
      };
    },
  },
  squad: {
    s: 6,
    warm: 2.6,
    hud: true,
    go(g, i, k) {
      k.start(7, false);
      k.tough(g);
      const m = g.missions;
      if (!m.active) m.begin();
      g.placeCouple(1350 + 78, 700 + 14, -1.7);
      m.step = m.mission.steps.findIndex(s => s.squad) - 1;
      m.next();
      g.world.sky.hour = 17.2;
      rig.pre = () => k.fight();
    },
  },
  spire: {
    s: 6,
    warm: 1,
    hud: true,
    go(g, i, k) {
      k.start(5, false);
      k.tough(g);
      g.world.sky.hour = 19.3;
      g.placeCouple(-3215, 285, -2.36);
      g.arsenal.current = 'launcher';
      g.arsenal.loaded.launcher = 6;
      const s = g.aliens.structures.find(q => q.id === 'spire1');
      if (s) s.health = 900;
      rig.pre = t => {
        k.turn(-3250, g.world.height(-3250, 250) + 13, 250, 6);
        i.buttons = Math.floor(t * 2.2) % 2 ? 5 : 4;
      };
    },
  },
  titan: battle(6, 2000, -1950, 1.57, 19, [['titan', 0, 24]], 6, {
    fight: {kinds: ['titan'], strafe: 0.4},
    hud: true,
  }),
  titan_low: battle(6, 2000, -1950, 1.57, 19, [['titan', 0, 16]], 5, {
    warm: 0.9,
    fight: {kinds: ['titan'], strafe: 0},
    go(g, i, k) {
      k.cam(t => {
        const a = g.aliens.list[0]?.pos ?? g.player.pos,
          p = g.player.pos;
        return [
          p.x - 3.4 + t * 0.2,
          p.y + 0.5,
          p.z + 3.6,
          a.x,
          p.y + 3.4,
          a.z - 0.5,
          50,
        ];
      });
    },
  }),
  over: battle(
    5,
    320,
    2461,
    0,
    18.6,
    [
      ['grunt', -0.3, 15],
      ['grunt', 0.1, 18],
      ['brute', 0.25, 21],
      ['grunt', -0.1, 22],
      ['drone', 0.2, 17],
    ],
    5,
    {
      hud: true,
      gun: 'shotgun',
      go(g) {
        g.did = 0;
      },
      each(g, i, k, t) {
        if (t > 0.5 && t < 0.6) {
          g.bond = 100;
          g.startOverdrive();
        }
      },
    },
  ),
  night: {
    s: 6,
    warm: 1.5,
    go(g, i, k) {
      k.start(5);
      k.tough(g);
      g.world.sky.hour = 20;
      const v = k.ride('pickup', 700, 1200, false, [1650, 520], 16),
        hp = v.health;
      k.cam(chase(v, 9, 3.2, 2.5, 14, 52, 2.6));
      rig.pre = t => {
        v.health = hp;
        for (const a of g.aliens.list)
          if (a.alive && a.pos.distanceTo(g.player.pos) > 60)
            g.aliens.damage(a, 1e4, 'none');
        if (g.aliens.list.filter(q => q.alive).length < 3) {
          const y = v.s.yaw + (Math.random() - 0.5) * 0.7;
          g.aliens.spawn(
            'drone',
            v.s.x + Math.sin(y) * 40,
            v.s.z + Math.cos(y) * 40,
          );
        }
        k.fight({strafe: 0, loose: 0.2});
      };
    },
  },
  coupe: drive(
    'coupe',
    700,
    1200,
    false,
    [1650, 520],
    18,
    5,
    v => chase(v, 7.5, 2.6, 1.2, 9, 46, 1.4),
    4,
  ),
  hall: {
    s: 6,
    warm: 1.2,
    hud: true,
    go(g, i, k) {
      k.start(8, false);
      k.tough(g);
      const m = g.missions;
      if (!m.active) m.begin();
      g.scenes.skip();
      g.deck.go('inside');
      m.step = m.mission.steps.findIndex(s => s.do === 'sabotage') - 1;
      m.next();
      g.placeCouple(4650, 4300 + 60, 0);
      rig.pre = () => k.fight();
    },
  },
  hall_wide: {
    s: 5,
    warm: 1.6,
    go(g, i, k) {
      SHOTS.hall.go(g, i, k);
      k.cam(t => [
        4650 - 27 + t * 1.5,
        1120 + 11,
        4300 + 57,
        4650 + 4,
        1120 + 1,
        4300 + 82,
        66,
      ]);
    },
  },
  jet_laser: jet(
    'shield',
    6,
    (g, i, k, t, j) => {
      const x = g.air.goals
        .slice()
        .sort(
          (a, b) =>
            a.pos.distanceTo(j.root.position) -
            b.pos.distanceTo(j.root.position),
        )[0];
      if (x) {
        k.turn(x.pos.x, x.pos.y + 20, x.pos.z, 3);
        i.buttons = x.pos.distanceTo(j.root.position) < 2300 ? 1 : 0;
      }
    },
    {hud: true, warm: 1.5},
  ),
  jet_rockets: jet(
    'fighters',
    7,
    (g, i, k, t, j) => {
      const x = g.air.targets
        .filter(q => !q.dead)
        .sort(
          (a, b) =>
            a.pos.distanceTo(j.root.position) -
            b.pos.distanceTo(j.root.position),
        )[0];
      if (x) k.turn(x.pos.x, x.pos.y, x.pos.z, 3.5);
      i.buttons = x ? 1 : 0;
    },
    {
      hud: true,
      warm: 3.5,
      go(g) {
        g.air.weapon = 'Rockets';
      },
    },
  ),
  jet_side: jet(
    'fighters',
    6,
    (g, i, k, t, j) => {
      const x = g.air.targets.filter(q => !q.dead)[0];
      if (x)
        g.cam.yaw +=
          k.wrap(Math.atan2(x.pos.x - j.s.x, x.pos.z - j.s.z) - g.cam.yaw) *
          0.02;
      i.buttons = 1;
    },
    {
      warm: 3,
      go(g, i, k) {
        g.air.weapon = 'Cannon';
        const j = g.air.jet;
        k.cam(t => {
          const s = j.s,
            a = s.yaw + 2.5 + t * 0.12;
          return [
            s.x + Math.sin(a) * 19,
            s.y + 3.5,
            s.z + Math.cos(a) * 19,
            s.x,
            s.y + 1.4,
            s.z,
            52,
          ];
        });
      },
    },
  ),
  landing0: scene('landing', 0, 5, null, true, 8),
  landing1: scene('landing', 1, 4.6, g => g.air.clear(), true, 8),
  landing2: scene('landing', 2, 5.2, null, true, 8),
  launch0: scene(
    'launch',
    0,
    3,
    g => {
      g.world.sky.hour = 7.4;
      g.deck.go('hull');
    },
    true,
    8,
  ),
  launch1: scene(
    'launch',
    1,
    4.2,
    g => {
      g.world.sky.hour = 7.4;
    },
    true,
    8,
  ),
  breach0: scene(
    'breach',
    0,
    4.5,
    g => {
      g.world.sky.hour = 5.6;
      g.placeCouple(1450, 720, -1.6);
    },
    true,
    7,
  ),
  breach1: scene(
    'breach',
    1,
    6,
    g => {
      g.world.sky.hour = 5.6;
      g.placeCouple(1450, 720, -1.6);
    },
    true,
    7,
  ),
  breach2: scene(
    'breach',
    2,
    5.5,
    g => {
      g.world.sky.hour = 5.6;
      g.placeCouple(1450, 720, -1.6);
    },
    true,
    7,
  ),
  // ---- the two of them
  wheel: {
    s: 10,
    warm: 1.5,
    go(g, i, k) {
      k.start(7);
      g.world.sky.hour = 5.6;
      const v = k.ride('van', 560, 1420, false, [1445, 720], 12);
      k.cam(t => chase(v, -6.4 - t * 0.12, 2.3, 1.7, 0, 36, 1.5)());
    },
    roll(g) {
      g.voice.clear();
      g.voice.say(['m8_start', 'm8_love']);
    },
  },
  wheel_beam: drive(
    'van',
    420,
    1650,
    false,
    [1445, 720],
    5.6,
    7,
    v => chase(v, 11, 1.5, 3, 30, 50, 9),
    6,
  ),
  // ---- stills for the presentation
  street: {
    s: 3,
    warm: 5,
    hud: true,
    go(g, i, k) {
      k.start(1);
      g.world.sky.hour = 10;
      g.placeCouple(312, 2520, 0.4);
    },
  },
  // ---- the end
  menu: {
    s: 24,
    warm: 1,
    go(g) {
      rig.pre = null;
      __ui.port?.quit?.();
      document
        .querySelector('#pause-nav [data-act=quit], [data-act=quit]')
        ?.click();
    },
  },
  waiting: {
    s: 6,
    warm: 1.2,
    go(g, i, k) {
      k.start(0, false);
      g.scenes.skip();
      k.later(() => {
        const q = g.missions;
        let seen = 0;
        q.step =
          q.mission.steps.findIndex(s => s.do === 'deliver' && ++seen === 2) -
          1;
        q.next();
        const t = q.current.at;
        g.partner.leaveSeat();
        g.player.teleport(t[0] - 0.9, t[1] - 2.9, 0);
        g.partner.teleport(t[0] + 1.4, t[1] - 3.1, 0);
        rig.muteVoice = true;
        g.marker.material.visible = false;
        g.voice.clear();
        k.cam(u => {
          const p = g.customers.list[0]?.pos ?? g.player.pos;
          return [
            p.x + 0.35,
            p.y + 1.62,
            p.z - 2.5 + u * 0.04,
            p.x,
            p.y + 1.4,
            p.z,
            36,
          ];
        });
      });
    },
    roll(g) {
      rig.pre = null;
      rig.muteVoice = false;
      const c = g.customers.list[0];
      if (c) c.greeted = true;
      g.voice.clear();
      g.voice.say(['n_f']);
    },
  },
};
