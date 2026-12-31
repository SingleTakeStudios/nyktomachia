// The shots that only the third trailer has: the joke it opens with. The rest comes from ../story/shots.js.
/** Danae drives east through the town, far too fast, and takes the corner at (250, 2550) with the handbrake. */
const corner = (s, warm, cam, hud = false) => ({
  region: 'island',
  s,
  warm,
  hud,
  go(g, i, k) {
    k.start(12);
    k.tough(g);
    g.pedestrians.clear();
    g.pedestrians.update = () => {};
    g.world.sky.hour = 17.7;
    g.placeCouple(96, 2552, Math.PI / 2);
    const v = g.vehicles.spawn('van', 96, 2552, Math.PI / 2, 'van');
    g.player.enter(v, 'driver');
    g.partner.enter(v, 'passenger');
    v.s.vx = 13;
    g.cam.yaw = Math.PI / 2;
    g.cam.snap();
    if (cam) k.cam(cam(v));
    let past = 0;
    const hold = (key, on) => i.keys[on ? 'add' : 'delete'](key);
    rig.pre = () => {
      const q = v.s;
      v.health = v.spec.health;
      past ||= q.x > 232 ? 1 : 0;
      if (past) past += 1 / 60;
      const e = past
        ? k.wrap(Math.PI + 0.12 - q.yaw)
        : k.wrap(Math.PI / 2 + (q.z - 2552) * 0.05 - q.yaw);
      hold('KeyA', e > 0.05);
      hold('KeyD', e < -0.05);
      hold('KeyW', !past || (past > 1.55 && past < 2.4));
      hold('Space', past > 0.75 && past < 1.7);
      hold('KeyS', past > 3 && Math.hypot(q.vx, q.vz) > 1);
      if (!cam) g.cam.yaw += k.wrap(q.yaw - g.cam.yaw) * 0.06;
    };
  },
});
/** Fixed at the roadside, following the van. */
const watch = (x, z, up, fov) => v => () => [
  x,
  __game.world.height(x, z) + up,
  z,
  v.s.x,
  v.s.y + 1,
  v.s.z,
  fov,
];
const beside = (back, side, up, ahead, fov) => v => t => {
  const q = v.s,
    S = Math.sin(q.yaw),
    C = Math.cos(q.yaw),
    b = back + t * 0.12;
  return [
    q.x - S * b + C * side,
    q.y + up,
    q.z - C * b - S * side,
    q.x + S * ahead,
    q.y + 1.3,
    q.z + C * ahead,
    fov,
  ];
};
var SHOTS = {
  joke_side: {
    region: 'island',
    s: 6,
    warm: 1.6,
    go(g, i, k) {
      k.start(12);
      g.world.sky.hour = 17.7;
      const v = k.ride('van', -1500, 2450, true, [-2700, 1900], 12);
      rig.pre = () => {
        v.health = v.spec.health;
        const V = Math.hypot(v.s.vx, v.s.vz);
        if (V > 13) {
          v.s.vx *= 13 / V;
          v.s.vz *= 13 / V;
        }
      };
      k.cam(beside(-7.5, 3.4, 1.7, 0, 40)(v));
    },
  },
  joke_hud: corner(7, 0.5, null, true),
  joke_wide: corner(7.5, 0.5, watch(264, 2537, 1.2, 54)),
  joke_stop: {
    region: 'island',
    s: 5,
    warm: 1.4,
    go(g, i, k) {
      k.start(12);
      g.world.sky.hour = 17.7;
      const x = 242,
        z = 2500,
        y = 0.5;
      g.placeCouple(x, z, y);
      g.arsenal.unarmed = true;
      g.player.teleport(x, z, y);
      g.partner.teleport(x + 1.15, z - 0.5, y - 0.9);
      const v = g.vehicles.spawn('van', x - 1.6, z - 4.6, 2.1, 'van');
      let due = 0;
      rig.pre = () => {
        v.s.vx = v.s.vz = 0;
        for (due += 0.35; due > 1; due--)
          g.fx.emit(
            v.root.position.clone().add({
              x: Math.sin(v.s.yaw) * 2,
              y: 1.5,
              z: Math.cos(v.s.yaw) * 2,
            }),
            v.root.position.clone().set(0.2, 1.3, 0),
            {life: 2.2, s0: 0.4, s1: 1.7, color: 0x9a9a9a, g: -0.1, drag: 0.8},
          );
      };
      k.cam(t => {
        g.world.sky.fill = 1.2;
        const d = 2.75 - t * 0.07,
          a = y + 0.12;
        return [
          x + 0.45 + Math.sin(a) * d,
          g.player.pos.y + 1.55,
          z - 0.2 + Math.cos(a) * d,
          x + 0.45,
          g.player.pos.y + 1.35,
          z - 0.2,
          42,
        ];
      });
    },
  },
};
