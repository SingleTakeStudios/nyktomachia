// The shots of the new story trailer that the other films do not have: the couple, what they lose, and what they find. Everything else comes from ../shots.js, ../story/shots.js and ../world/shots.js.
const scene = (region, id, n, s, m, hour, prep) => ({
  region,
  s,
  warm: 0.4,
  go(g, i, k) {
    k.start(m);
    if (hour) g.world.sky.hour = hour;
  },
  roll(g, i, k) {
    prep?.(g);
    k.scene(id, n);
  },
});
var SHOTS = {
  // ---- the news
  envoy: scene('island', 'debrief', 3, 4.4, 10),
  world_map: scene('island', 'debrief', 4, 6, 10),
  when: scene('island', 'debrief', 7, 2.6, 10),
  // ---- Paris: the padlock, the light, and four days
  lock: scene('paris', 'apart', 0, 5, 95),
  lock_him: scene('paris', 'apart', 1, 4, 95),
  alone: scene('paris', 'apart', 3, 8, 95),
  tower: scene('paris', 'again', 0, 8, 98),
  late: scene('paris', 'again', 1, 3, 98),
  late_him: scene('paris', 'again', 2, 5, 98),
  hold: scene('paris', 'again', 3, 7, 98),
  // ---- what the watchers saw
  counted: scene('antarctica', 'elders', 2, 14, 77, 0, g =>
    g.deck.go('inside'),
  ),
  river: scene('moscow', 'twelve', 4, 7, 49),
  sung: scene('xanthi', 'encore', 3, 6, 37),
  // ---- how they fought
  syd_fire: scene('sydney', 'fireworks', 1, 7, 75),
  rio_drums: scene('rio', 'parade', 1, 7, 79),
  cap_kites: scene('capetown', 'kites', 0, 7, 101),
  lon_bell: scene('london', 'bell', 2, 6.5, 92),
  whistle: scene('factory', 'whistle', 0, 7, 116),
  cai_up: scene('cairo', 'lance', 1, 6.5, 109),
  // ---- which of the small lights it is
  road: scene('cairo', 'galaxy', 2, 7, 110),
  // ---- an orange object that does not exist
  way: {
    region: 'capital',
    s: 10.5,
    warm: 1.4,
    go(g, i, k) {
      k.start(118);
      g.world.sky.hour = 13;
      const v = k.ride('van', 40, 420, true, [0, 60], 9);
      k.cam(t => {
        const q = v.s,
          S = Math.sin(q.yaw),
          C = Math.cos(q.yaw);
        return [
          q.x + S * 9 + C * 4,
          q.y + 1.7,
          q.z + C * 9 - S * 4,
          q.x,
          q.y + 1.3,
          q.z,
          50,
        ];
      });
    },
  },
};
