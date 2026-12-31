// The shots of the story trailer "The whole way" that no other film has.
const scene = (region, id, n, s, m, hour) => ({
  region,
  s,
  warm: 0.4,
  go(g, i, k) {
    k.start(m);
    if (hour) g.world.sky.hour = hour;
  },
  roll(g, i, k) {
    k.scene(id, n);
  },
});
/** The Earth from space with the ships over it. They go out one after the other from the `from`th second on, if there is one. */
const globe = (lat, lon, far, turn, s, from) => ({
  region: 'island',
  s,
  warm: 0.4,
  go(g, i, k) {
    k.start(7);
    const sc = g.scenes,
      sp = sc.space;
    sc.setSpace(true);
    sp.occupation.visible = true;
    // the couple's own cities in the order of the story, and from the sixth on another front after each
    const ours = k.CITIES.filter(n => !k.FRONTS.includes(n)),
      ships = ours.flatMap((n, j) => [n, k.FRONTS[j - 5]]).filter(Boolean),
      gone = new Set();
    rig.pre = t => {
      g.renderer.set('fade', 0);
      if (from !== undefined)
        ships.forEach((name, n) => {
          if (gone.has(name) || t < from + n * 0.13) return;
          gone.add(name);
          sp.shipOver(name, false);
        });
    };
    k.cam(t => {
      const l = lon + turn * t;
      sp.daylight(k.onEarth(lat + 12, l - 22));
      const p = k.onEarth(lat, l).multiplyScalar(far - t * 3);
      return [p.x, p.y, p.z, 0, 0, 0, 44];
    });
  },
});
var SHOTS = {
  ships: globe(24, 12, 262, 3, 9),
  lights: globe(20, -8, 262, 16, 8, 0.5),
  general: scene('xanthi', 'recruits', 1, 9, 32),
  private_him: scene('xanthi', 'recruits', 6, 5.6, 32),
  private_her: scene('xanthi', 'recruits', 7, 3, 32),
  berets: scene('xanthi', 'recruits', 9, 5.5, 32),
  door: scene('capital', 'doorstep', 2, 4.6, 121),
  opens: scene('capital', 'doorstep', 4, 8.6, 121),
  throne: scene('capital', 'signature', 0, 9, 121),
  paper: scene('capital', 'signature', 6, 7, 121),
};
