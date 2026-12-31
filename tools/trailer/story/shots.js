// The shots of the second trailer. The same form as ../shots.js, plus `region`: the place whose page has to be open.
const chase =
  (v, back, side, up, ahead = 6, fov = 46, high = 1.2) =>
  () => {
    const s = v.s,
      S = Math.sin(s.yaw),
      C = Math.cos(s.yaw),
      x = s.x - S * back + C * side,
      z = s.z - C * back - S * side;
    return [
      x,
      Math.max(s.y + up, __game.world.height(x, z) + 0.4),
      z,
      s.x + S * ahead,
      s.y + high,
      s.z + C * ahead,
      fov,
    ];
  };
const scene = (region, id, n, s, m, prep, mute = true) => ({
  region,
  s,
  warm: 0.4,
  go(g, i, k) {
    k.start(m);
    prep?.(g, k);
  },
  roll(g, i, k) {
    k.scene(id, n, mute);
  },
});
const said = (n, s) => scene('island', 'ferry', n, s, 13, null, false);
const battle = (region, m, [x, z], yaw, hour, foes, s, more = {}) => ({
  region,
  s,
  warm: more.warm ?? 1.2,
  hud: more.hud ?? true,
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
    rig.pre = t => {
      k.fight(more.fight ?? {});
      more.each?.(g, i, k, t);
    };
  },
});
/** Jet over a place, already flying. */
const sky = (region, m, x, z, yaw, up, hour, s, more = {}) => ({
  region,
  s,
  warm: more.warm ?? 1.5,
  hud: more.hud,
  go(g, i, k) {
    k.start(m);
    k.tough(g);
    g.world.sky.hour = hour;
    g.air.tour(x, z, yaw, up);
    const j = g.air.jet;
    if (more.cam) k.cam(more.cam(j));
    more.go?.(g, i, k, j);
    rig.pre = t => {
      j.health = j.spec.health;
      more.each?.(g, i, k, t, j);
    };
  },
  roll: more.roll,
});
const behind = (back, side, up, fov) => j => t => {
  const s = j.s,
    a = s.yaw,
    S = Math.sin(a),
    C = Math.cos(a);
  return [
    s.x - S * back + C * side,
    s.y + up,
    s.z - C * back - S * side,
    s.x + S * 14,
    s.y + 1.5,
    s.z + C * 14,
    fov,
  ];
};
const flame = (key, side) =>
  sky('athens', 20, 700, 1700, -2.7, 420, 18.2, 4, {
    warm: 1.6,
    cam: behind(21, side, 4.5, 50),
    each(g, i) {
      i.keys.clear();
      i.keys.add('KeyW');
      if (key) i.keys.add(key);
    },
  });
const nearest = (g, j, list) =>
  list
    .filter(q => !q.dead)
    .sort(
      (a, b) =>
        a.pos.distanceTo(j.root.position) - b.pos.distanceTo(j.root.position),
    )[0];
const assault = (region, m, stage, hour, s, weapon, more = {}) => ({
  region,
  s,
  warm: more.warm ?? 1.6,
  hud: true,
  go(g, i, k) {
    k.start(m);
    k.tough(g);
    g.world.sky.hour = hour;
    g.air.begin(stage);
    if (weapon) g.air.weapon = weapon;
    const j = g.air.jet,
      hp = j.spec.health;
    rig.pre = () => {
      j.health = hp;
      const x = nearest(g, j, g.air.goals);
      if (x) {
        k.turn(x.pos.x, x.pos.y + (more.high ?? 0), x.pos.z, 3);
        i.buttons = x.pos.distanceTo(j.root.position) < 2300 ? 1 : 0;
      }
    };
  },
});
/** The racing car on the track of Serres, driven along the middle of it. */
const racing = (cam, hud) => ({
  region: 'serres',
  s: 5,
  warm: 3.4,
  hud,
  go(g, i, k) {
    k.start(28);
    k.tough(g);
    g.world.sky.hour = 16.4;
    const L = kit.LAP,
      n = L.length,
      at = q => L[((q % n) + n) % n],
      q0 = 3,
      a = at(q0),
      b = at(q0 + 1),
      yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    g.placeCouple(a[0], a[1], yaw);
    const v = g.vehicles.spawn('sport', a[0], a[1], yaw, 'racer');
    g.player.enter(v, 'driver');
    g.partner.enter(v, 'passenger');
    v.s.vx = Math.sin(yaw) * 20;
    v.s.vz = Math.cos(yaw) * 20;
    g.cam.yaw = yaw;
    g.cam.snap();
    if (cam) k.cam(cam(v));
    rig.pre = t => {
      v.health = v.spec.health;
      const s = v.s;
      let near = 0,
        bd = 1e9;
      L.forEach((p, q) => {
        const d = Math.hypot(p[0] - s.x, p[1] - s.z);
        if (d < bd) {
          bd = d;
          near = q;
        }
      });
      const sp = Math.hypot(s.vx, s.vz);
      let q = near,
        left = 12 + sp * 0.5;
      for (;;) {
        const l = Math.hypot(at(q + 1)[0] - at(q)[0], at(q + 1)[1] - at(q)[1]);
        if (left < l) break;
        left -= l;
        q++;
      }
      const l =
          Math.hypot(at(q + 1)[0] - at(q)[0], at(q + 1)[1] - at(q)[1]) || 1,
        x = at(q)[0] + ((at(q + 1)[0] - at(q)[0]) * left) / l,
        z = at(q)[1] + ((at(q + 1)[1] - at(q)[1]) * left) / l,
        e = k.wrap(Math.atan2(x - s.x, z - s.z) - s.yaw);
      i.keys.delete('KeyA');
      i.keys.delete('KeyD');
      if (e > 0.035) i.keys.add('KeyA');
      else if (e < -0.035) i.keys.add('KeyD');
      i.keys[sp < 36 ? 'add' : 'delete']('KeyW');
      if (!cam) {
        g.cam.yaw += k.wrap(s.yaw - g.cam.yaw) * 0.08;
      }
      if (g.aliens.list.filter(o => o.alive).length < 4 && t > 0.3) {
        const y = s.yaw + Math.PI + (Math.random() - 0.5) * 0.8;
        g.aliens.spawn('drone', s.x + Math.sin(y) * 26, s.z + Math.cos(y) * 26);
      }
    };
  },
});
/** The brass band's van among its drones, at an easy pace. */
const parading = cam => ({
  region: 'xanthi',
  s: 5,
  warm: 2.4,
  go(g, i, k) {
    k.start(35);
    k.tough(g);
    g.world.sky.hour = 17.9;
    const v = k.ride('van', 325, 640, false, [372, 1188], 9, 'band');
    v.root.add(kit.horns());
    k.cam(cam(v));
    let due = 0;
    rig.pre = t => {
      v.health = v.spec.health;
      const s = v.s,
        V = Math.hypot(s.vx, s.vz);
      if (V > 11) {
        s.vx *= 11 / V;
        s.vz *= 11 / V;
      }
      if (g.aliens.list.filter(o => o.alive).length < 5) {
        const y = s.yaw + (Math.random() - 0.5) * 5;
        g.aliens.spawn('drone', s.x + Math.sin(y) * 17, s.z + Math.cos(y) * 17);
      }
      for (const o of g.aliens.list)
        if (o.alive && o.pos.distanceTo(g.player.pos) > 60)
          g.aliens.damage(o, 1e4, 'none');
      for (due += 0.8; due > 1; due--)
        g.fx.emit(
          v.root.position.clone().add({
            x: (Math.random() - 0.5) * 9,
            y: 3.5 + Math.random() * 2,
            z: (Math.random() - 0.5) * 9,
          }),
          v.root.position
            .clone()
            .set((Math.random() - 0.5) * 1.6, 0.4, (Math.random() - 0.5) * 1.6),
          {
            life: 4,
            s0: 0.15,
            s1: 0.15,
            color: [0xe8453c, 0xffc83d, 0x35a7e0, 0x5cc45a, 0xf27fc2][
              Math.floor(Math.random() * 5)
            ],
            solid: 1,
            g: 0.25,
            drag: 0.6,
          },
        );
    };
  },
});
/** Out of the jet over Athens. `down` seconds of the fall pass before the camera rolls. */
const jump = (down, s, hud = false) => ({
  region: 'athens',
  s,
  warm: 1.2,
  hud,
  go(g, i, k) {
    k.start(20);
    k.tough(g);
    g.world.sky.hour = 17.6;
    g.air.tour(-900, 900, 2.6, down ? 900 : 1100);
  },
  roll(g, i, k) {
    i.queued.add('use');
    rig.step(1 / 60);
    rig.step(1 / 60);
    for (let n = 0; n < down * 60; n++) rig.step(1 / 60);
    if (rig.log) rig.log = {sfx: [], voice: [], engine: []};
    rig.t = 0;
  },
});
/** Two people at a car window, for a line of talk. */
const window2 = (hour, m, x, z, goal, side) => ({
  region: 'island',
  s: 11,
  warm: 1.6,
  go(g, i, k) {
    k.start(m);
    g.world.sky.hour = hour;
    const v = k.ride('van', x, z, false, goal, 11);
    rig.pre = () => {
      v.health = v.spec.health;
      const V = Math.hypot(v.s.vx, v.s.vz);
      if (V > 12) {
        v.s.vx *= 12 / V;
        v.s.vz *= 12 / V;
      }
    };
    k.cam(t =>
      chase(
        v,
        side ? -5.4 : -6.6 + t * 0.12,
        side ?? 2.4,
        1.75,
        0,
        side ? 30 : 36,
        1.55,
      )(),
    );
  },
});

/** The couple on the hill above the island, close enough to see their faces. */
const close = (who, line, side) => ({
  region: 'island',
  s: 5,
  warm: 1.2,
  go(g, i, k) {
    k.start(10);
    g.world.sky.hour = 18;
    g.placeCouple(-1138, 362, 0.4);
    g.arsenal.unarmed = true;
    g.partner.teleport(-1137.1, 361.6, -0.9);
    g.player.teleport(-1138, 362, 0.9);
    k.cam(t => {
      const p = g[who].pos,
        y = g[who].yaw + side;
      g.world.sky.fill = 2;
      return [
        p.x + Math.sin(y) * (1.7 - t * 0.05),
        p.y + 1.3,
        p.z + Math.cos(y) * (1.7 - t * 0.05),
        p.x,
        p.y + 1.6,
        p.z,
        36,
      ];
    });
  },
  roll(g) {
    rig.muteVoice = false;
    g.voice.clear();
    g.voice.say([line]);
    rig.muteVoice = true;
  },
});

var SHOTS = {
  // ---- the last boat
  sail: scene('island', 'ferry', 8, 7, 13),
  wall: said(9, 6.4),
  bow: scene('island', 'ferry', 10, 3.4, 13),
  shout: said(11, 3.8),
  locked: said(12, 7.2),
  dora: said(16, 3.6),
  thermos: said(17, 3),
  // ---- the sky
  dep_drive: scene('athens', 'departure', 1, 4.2, 20, g => {
    g.world.sky.hour = 17.8;
  }),
  dep_roll: scene('athens', 'departure', 4, 3.9, 20, g => {
    g.world.sky.hour = 17.8;
  }),
  dep_off: scene('athens', 'departure', 5, 3.7, 20, g => {
    g.world.sky.hour = 17.8;
  }),
  dep_climb: scene('athens', 'departure', 6, 4.4, 20, g => {
    g.world.sky.hour = 17.8;
  }),
  red: flame(null, 7),
  cyan: flame('ShiftLeft', -7),
  white: flame('ControlLeft', 5),
  gate: sky('athens', 20, -600, -900, Math.PI, 520, 18.4, 6, {
    warm: 1,
    go(g, i, k, j) {
      g.stats.down_athens_north = 1;
      g.borders.reset();
      k.cam(t => {
        const s = j.s;
        return [
          s.x + 9 - t,
          s.y + 6,
          s.z + 30,
          s.x - 6,
          s.y + 4 + t,
          s.z - 60,
          56,
        ];
      });
    },
    each(g, i) {
      i.keys.add('KeyW');
      i.keys.add('ShiftLeft');
      g.borders.meet = () => {};
    },
  }),
  // ---- what was taken
  athens0: scene('athens', 'athens', 0, 9, 14),
  athens1: scene('athens', 'athens', 1, 7, 14),
  thess0: scene('thessaloniki', 'gulf', 0, 7.5, 20),
  thess1: scene('thessaloniki', 'gulf', 1, 7.5, 20),
  serres0: scene('serres', 'frost', 0, 7.5, 26),
  serres1: scene('serres', 'frost', 1, 7.5, 26),
  xanthi0: scene('xanthi', 'hush', 0, 7.5, 32),
  xanthi1: scene('xanthi', 'hush', 1, 7.5, 32),
  whisper: {
    region: 'xanthi',
    s: 4,
    warm: 1.4,
    go(g, i, k) {
      k.start(32);
      g.world.sky.hour = 9;
      g.placeCouple(54, -263, 0.6);
      g.arsenal.unarmed = true;
      g.partner.teleport(54.75, -263.5, 0.4);
      k.cam(t => {
        const p = g.player.pos,
          y = g.player.yaw;
        return [
          p.x + Math.sin(y + 0.35) * (2.5 - t * 0.05),
          p.y + 1.62,
          p.z + Math.cos(y + 0.35) * (2.5 - t * 0.05),
          p.x + 0.25,
          p.y + 1.5,
          p.z,
          36,
        ];
      });
    },
  },
  // ---- the war
  fight_a: battle(
    'athens',
    17,
    [112, 66],
    1.5,
    18.4,
    [
      ['grunt', -0.35, 18],
      ['grunt', 0, 24],
      ['brute', 0.2, 28],
      ['drone', -0.15, 22],
      ['lancer', 0.12, 34],
      ['grunt', 0.3, 20],
    ],
    5,
  ),
  spire: {
    region: 'thessaloniki',
    s: 5,
    warm: 1,
    hud: true,
    go(g, i, k) {
      k.start(21, false);
      k.tough(g);
      g.scenes.skip();
      g.world.sky.hour = 19.2;
      const s = g.aliens.structures[0],
        x = s.pos?.x ?? s.x,
        z = s.pos?.z ?? s.z;
      const r = g.world.roads.nearestPoint(x + 26, z + 26);
      g.placeCouple(r.x, r.z, Math.atan2(x - r.x, z - r.z));
      g.arsenal.give?.('launcher');
      g.arsenal.current = 'launcher';
      g.arsenal.loaded.launcher = 6;
      s.health = 900;
      rig.pre = t => {
        k.turn(x, g.world.height(x, z) + 13, z, 6);
        i.buttons = Math.floor(t * 2.2) % 2 ? 5 : 4;
      };
    },
  },
  walls: battle(
    'thessaloniki',
    22,
    [122, 868],
    -2.3,
    20,
    [
      ['stalker', -0.3, 16],
      ['grunt', 0.1, 20],
      ['mite', 0.2, 13],
      ['mite', -0.1, 14],
      ['mite', 0, 12],
      ['warden', 0.1, 26],
      ['grunt', 0.3, 22],
    ],
    5,
    {gun: 'shotgun'},
  ),
  snow: battle(
    'serres',
    26,
    [885, -330],
    0.4,
    13,
    [
      ['grunt', -0.3, 18],
      ['grunt', 0.15, 22],
      ['brute', 0.3, 26],
      ['stalker', -0.1, 16],
      ['drone', 0, 20],
    ],
    5,
  ),
  colossus: battle(
    'xanthi',
    36,
    [262, -1000],
    2.9,
    8.4,
    [['colossus', 0, 30]],
    6,
    {
      fight: {kinds: ['colossus'], strafe: 0.4},
      gun: 'launcher',
      each(g) {
        g.arsenal.loaded.launcher = 5;
      },
    },
  ),
  paddock: scene('serres', 'frost', 2, 5.5, 26),
  race_front: racing(v => chase(v, 6.6, -2.9, 0.95, 9, 48, 1.1)),
  race: racing(null, true),
  ask: {
    region: 'xanthi',
    s: 4,
    warm: 1.5,
    go(g, i, k) {
      k.start(35);
      g.world.sky.hour = 17.6;
      const [x, z] = kit.MEET.x4;
      g.placeCouple(x, z, 0);
      g.arsenal.unarmed = true;
      g.partner.teleport(x, z, 1.2);
      g.player.teleport(x + 2.6, z + 1.0, -1.9);
      const v = g.vehicles.spawn('van', x - 5, z - 2, 0.9, 'band');
      v.root.add(kit.horns());
      const m = g.scenes.extra(
        'ped_tweed_m',
        x - 1.6,
        z + 1.6,
        1.9,
        'iordanis',
      );
      m.clip = 'Idle';
      k.cam(t => {
        const p = g.partner.pos,
          y = 1.2 + 0.5;
        return [
          p.x + Math.sin(y) * 2.5,
          p.y + 1.62,
          p.z + Math.cos(y) * 2.5,
          p.x - 0.1,
          p.y + 1.5,
          p.z + 0.15,
          36,
        ];
      });
    },
  },
  parade_front: parading(v => chase(v, -8, 2.8, 1.7, -2, 44, 1.6)),
  parade: parading(v => chase(v, 10, -3.4, 4.2, 10, 52, 1.4)),
  parade_side: parading(v => chase(v, -1.5, -7.2, 1.5, 0, 50, 1.8)),
  // ---- out of the jet
  jump: jump(0, 3),
  fall: jump(2.6, 5),
  chute: {
    ...jump(0, 4),
    roll(g, i, k) {
      jump(0, 4).roll(g, i, k);
      for (let n = 0; n < 3600 && (!g.player.canopy || g.player.diving); n++)
        rig.step(1 / 60);
      for (let n = 0; n < 24; n++) rig.step(1 / 60);
      rig.log = {sfx: [], voice: [], engine: []};
      rig.t = 0;
    },
  },
  autoland: {
    region: 'athens',
    s: 4,
    warm: 0.5,
    go(g, i, k) {
      k.start(20);
      g.world.sky.hour = 17.9;
      g.air.tour(-900, 900, 2.6, 600);
      const j = g.air.jet;
      g.player.leaveSeat();
      g.partner.leaveSeat();
      g.update = null;
      delete g.update;
      for (
        let n = 0;
        n < 9000 &&
        !(
          j.auto?.leg === 'final' &&
          Math.hypot(j.s.x - kit.STRIP.x, j.s.z - kit.STRIP.z) <
            kit.STRIP.half + 95
        );
        n++
      )
        g.vehicles.fly(j, 1 / 60);
      const S = kit.STRIP,
        s = Math.sin(S.yaw),
        c = Math.cos(S.yaw),
        e = Math.sign((j.s.x - S.x) * s + (j.s.z - S.z) * c),
        o = e * S.half * 0.62;
      g.placeCouple(S.x + s * o - c * 24, S.z + c * o + s * 24, 0);
      k.cam(() => [
        S.x + s * (e * S.half * 0.62) + c * 17,
        g.world.height(S.x, S.z) + 1.7,
        S.z + c * (e * S.half * 0.62) - s * 17,
        j.s.x,
        j.s.y + 1.4,
        j.s.z,
        48,
      ]);
    },
  },
  // ---- the two of them
  ask_a: close('partner', 'm10_quiet', 0.55),
  ask_b: close('player', 'm10_next', -0.5),
  talk: window2(21, 12, 560, 1420, [1445, 720]),
  talk2: window2(21, 12, 560, 1420, [1445, 720], -2.2),
  // ---- the ships
  shield: assault('thessaloniki', 25, 'shield', 17.6, 5.5, 'Laser', {high: 20}),
  core: assault('thessaloniki', 25, 'core', 17.6, 5, 'Rockets'),
  inside: {
    region: 'athens',
    s: 5,
    warm: 1.2,
    hud: true,
    go(g, i, k) {
      k.start(19, false);
      k.tough(g);
      g.scenes.skip();
      const m = g.missions;
      if (!m.active) m.begin();
      g.scenes.skip();
      g.deck.go('inside');
      m.step = m.mission.steps.findIndex(s => s.do === 'sabotage') - 1;
      m.next();
      const a = m.current.at;
      g.placeCouple(a[0], a[1], 0);
      rig.pre = () => k.fight();
    },
  },
  cutbeam: scene('thessaloniki', 'severed', 1, 5, 24),
  fallen: scene('athens', 'shipfall', 1, 7.5, 19, g => {
    g.world.sky.hour = 18.6;
  }),
  // ---- and what came back
  lights: scene('athens', 'lights', 2, 8, 15),
  king: scene('xanthi', 'encore', 3, 7, 37),
  horns: scene('thessaloniki', 'horns', 0, 9, 25),
  // ---- Istanbul
  ist_fog: {
    region: 'istanbul',
    s: 6,
    warm: 0.6,
    go(g, i, k) {
      k.start(41);
      g.world.sky.hour = 18.2;
      g.placeCouple(-1120, 972, 0);
      g.world.mist.settle();
      k.cam(t => [-170 + t * 8, 92 - t, 1720 - t * 12, 20, 80, 1290, 54]);
    },
  },
  beacon: {
    region: 'istanbul',
    s: 9,
    warm: 0.4,
    go(g, i, k) {
      k.start(43);
    },
    roll(g, i, k) {
      k.scene('bothshores', 4, true);
      g.world.mist.want = 0;
      g.world.mist.settle();
      g.world.sky.invasion = 0.25;
    },
  },
  ist_q: scene('istanbul', 'bothshores', 2, 3.2, 43, null, false),
  ist_a: scene('istanbul', 'bothshores', 3, 3.4, 43, null, false),
  ist_sky: sky('istanbul', 42, -620, 1900, 2.31, 75, 18.3, 5, {
    warm: 2.6,
    cam: behind(23, 8, 5, 58),
    each(g, i, k, t, j) {
      i.keys.clear();
      i.keys.add('KeyW');
      j.health = j.spec.health;
    },
  }),
  ist_bridge: {
    region: 'istanbul',
    s: 5,
    warm: 1.4,
    go(g, i, k) {
      k.start(41);
      k.tough(g);
      g.world.sky.hour = 18;
      const v = k.ride('van', -429, 31, false, [-200, -400], 17);
      k.cam(chase(v, 9, 3.4, 2.4, 16, 52, 3));
      rig.pre = t => {
        v.health = v.spec.health;
        if (g.aliens.list.filter(o => o.alive).length < 5) {
          const y = v.s.yaw + (Math.random() - 0.5) * 0.7;
          g.aliens.spawn(
            'drone',
            v.s.x + Math.sin(y) * 38,
            v.s.z + Math.cos(y) * 38,
          );
        }
        for (const o of g.aliens.list)
          if (o.alive && o.pos.distanceTo(g.player.pos) > 60)
            g.aliens.damage(o, 1e4, 'none');
        k.fight({strafe: 0, loose: 0.2});
      };
    },
  },
  ist_quay: battle(
    'istanbul',
    42,
    [-78, 352],
    1.35,
    19,
    [
      ['stalker', -0.35, 13],
      ['grunt', -0.2, 19],
      ['brute', 0.15, 20],
      ['grunt', 0.35, 15],
      ['lancer', 0.1, 26],
      ['drone', -0.1, 16],
    ],
    5,
  ),
  fallen_i: scene('island', 'shipfall', 1, 7.5, 8, g => {
    g.world.sky.hour = 7;
  }),
  menu: {
    region: 'island',
    s: 24,
    warm: 1,
    go(g) {
      rig.pre = null;
      document
        .querySelector('#pause-nav [data-act=quit], [data-act=quit]')
        ?.click();
    },
  },
};
