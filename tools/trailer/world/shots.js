// The shots of the fourth trailer: the rest of the world, and the one behind it. The Greek cities and Istanbul come from ../story/shots.js, the island from ../shots.js.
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
/** A fight of the story as it is played: mission `m` of the whole story, at its `nth` step of kind `what`. The couple stands `back` metres off, facing the middle. */
const fight = (region, m, what, s, more = {}) => ({
  region,
  s,
  warm: more.warm ?? 3,
  hud: true,
  go(g, i, k) {
    k.start(m, false);
    k.tough(g);
    g.scenes.skip();
    const q = g.missions;
    if (!q.active) q.begin();
    g.scenes.skip();
    const all = q.mission.steps
      .map((x, n) => [x, n])
      .filter(([x]) => x.do === what);
    q.step = all[more.nth ?? 0][1] - 1;
    q.next();
    if (more.hour) g.world.sky.hour = more.hour;
    const at = more.at ?? q.current.at,
      yaw = more.yaw ?? 0,
      back = more.back ?? 0;
    g.placeCouple(
      at[0] - Math.sin(yaw) * back,
      at[1] - Math.cos(yaw) * back,
      yaw,
    );
    g.cam.yaw = yaw;
    g.cam.snap();
    g.arsenal.current = more.gun ?? 'rifle';
    g.voice.clear();
    more.go?.(g, i, k);
    for (const [kind, a, d] of more.foes ?? [])
      g.aliens.spawn(
        kind,
        g.player.pos.x + Math.sin(yaw + a) * d,
        g.player.pos.z + Math.cos(yaw + a) * d,
      );
    rig.pre = t => {
      if (g.arsenal.loaded[g.arsenal.current] < 2)
        g.arsenal.loaded[g.arsenal.current] = 6;
      k.fight(more.fight ?? {});
      more.each?.(g, i, k, t);
    };
  },
});
/** A fight set up for the camera: who comes, from where, and how far off. */
const brawl = (region, m, [x, z], yaw, hour, foes, s, more = {}) => ({
  region,
  s,
  warm: more.warm ?? 1.2,
  hud: true,
  go(g, i, k) {
    k.start(m);
    k.tough(g);
    g.world.sky.hour = hour;
    g.placeCouple(x, z, yaw);
    g.cam.yaw = yaw;
    g.cam.snap();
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
const space = g => g.orbit.set(true),
  inside = g => g.deck.go('inside');
const PACK = [
  ['grunt', -0.35, 18],
  ['grunt', 0, 24],
  ['brute', 0.2, 28],
  ['drone', -0.15, 22],
  ['lancer', 0.12, 34],
  ['grunt', 0.3, 20],
];
/** The jet low over a city, seen from close behind. */
const fly = (
  region,
  m,
  x,
  z,
  yaw,
  up,
  hour,
  s,
  back = 23,
  side = 8,
  high = 5,
) => ({
  region,
  s,
  warm: 2.4,
  go(g, i, k) {
    k.start(m);
    k.tough(g);
    g.world.sky.hour = hour;
    g.air.tour(x, z, yaw, up);
    const j = g.air.jet;
    k.cam(() => {
      const q = j.s,
        S = Math.sin(q.yaw),
        C = Math.cos(q.yaw);
      return [
        q.x - S * back + C * side,
        q.y + high,
        q.z - C * back - S * side,
        q.x + S * 14,
        q.y + 1.5,
        q.z + C * 14,
        58,
      ];
    });
    rig.pre = () => {
      j.health = j.spec.health;
      i.keys.clear();
      i.keys.add('KeyW');
    };
  },
});
var SHOTS = {
  // ---- another world, first of all
  two_suns: scene('harbour', 'strangers', 0, 6, 112),
  parcel: scene('harbour', 'strangers', 2, 4, 112),
  ome: scene('harbour', 'strangers', 3, 9, 112),
  van_falls: scene('harbour', 'strangers', 4, 6, 112),
  // ---- what was taken
  mos_snow: scene('moscow', 'frozen', 1, 6, 44),
  mos_vera: scene('moscow', 'frozen', 2, 6, 44),
  tbi: scene('tbilisi', 'blank', 1, 6, 50),
  dub: scene('dubai', 'upstairs', 1, 6, 53),
  mum: scene('mumbai', 'monsoon', 0, 6, 59),
  sha: scene('shanghai', 'weightless', 0, 6, 62),
  tok: scene('tokyo', 'nobody', 1, 6, 68),
  tok_haru: scene('tokyo', 'nobody', 2, 6.5, 68),
  syd: scene('sydney', 'nonorth', 0, 6, 74),
  rio: scene('rio', 'faceless', 1, 6, 78),
  sfo_man: scene('sanfrancisco', 'vertigo', 1, 6, 81),
  nyc: scene('newyork', 'ceiling', 0, 7, 84),
  nyc_sal: scene('newyork', 'ceiling', 2, 6, 84),
  lon: scene('london', 'please', 1, 6, 90),
  par: scene('paris', 'apart', 0, 5, 95),
  par_wall: scene('paris', 'apart', 2, 5.4, 95),
  cap_birds: scene('capetown', 'becalmed', 1, 5, 99),
  nai: scene('nairobi', 'ranks', 1, 6, 102),
  cai: scene('cairo', 'starless', 1, 6, 105),
  // ---- who they met
  ice: scene('antarctica', 'white', 0, 6, 77),
  eldri: scene('antarctica', 'elders', 0, 7.9, 77, 0, inside),
  eldri_near: scene('antarctica', 'elders', 2, 7, 77, 0, inside),
  mercy: scene('tbilisi', 'mercy', 2, 5, 51),
  elephants: scene('nairobi', 'visitors', 4, 7, 102),
  wave: scene('tokyo', 'recalled', 3, 5, 73),
  // ---- how it was given back
  mos_fight: fight('moscow', 47, 'waves', 6),
  mum_train: scene('mumbai', 'lasttrain', 1, 6, 60),
  sha_fight: fight('shanghai', 65, 'waves', 6),
  tok_kaiju: {
    region: 'tokyo',
    s: 6,
    warm: 1,
    go(g, i, k) {
      k.start(71);
      k.tough(g);
      g.world.sky.hour = 18.6;
      const r = g.world.roads.nearestPoint(1935, 700);
      g.placeCouple(r.x, r.z, 0);
      const o = g.aliens.spawn('kaiju', r.x + 14, r.z - 26);
      k.cam(t => {
        const a = o.pos;
        return [
          a.x - 19 + t * 2,
          a.y + 3,
          a.z + 31,
          a.x + 2,
          a.y + 18,
          a.z,
          74,
        ];
      });
      rig.pre = () => {
        i.buttons = 0;
        o.health = 8000;
      };
    },
  },
  syd_arch: scene('sydney', 'fireworks', 2, 4.4, 75),
  rio_fight: brawl(
    'rio',
    79,
    [1331, -59],
    2.12,
    18,
    [['stalker', -0.3, 13], ['stalker', 0.2, 16], ...PACK],
    6,
    {gun: 'shotgun'},
  ),
  sfo_step: scene('sanfrancisco', 'onestep', 1, 8, 82),
  nyc_heave: scene('newyork', 'heave', 1, 9, 88),
  nyc_fight: brawl('newyork', 87, [-60, -870], 0, 18, PACK, 6),
  lon_ring: scene('london', 'bell', 1, 6, 92),
  par_lamps: scene('paris', 'lamps', 1, 8, 97),
  par_fight: fight('paris', 97, 'defend', 6),
  nai_run: scene('nairobi', 'stampede', 1, 6.8, 104),
  cai_lance: scene('cairo', 'lance', 0, 7.5, 109),
  galaxy: scene('cairo', 'galaxy', 3, 7, 110),
  galaxy_him: scene('cairo', 'galaxy', 4, 4.4, 110),
  fly_syd: fly('sydney', 76, 900, -1500, -0.5, 90, 18, 5, 23, -8),
  // ---- the road between the worlds
  earth_up: scene('athens2', 'lightspeed', 1, 6.5, 111),
  stars: scene('athens2', 'lightspeed', 2, 2.9, 111),
  warp: scene('athens2', 'lightspeed', 3, 6, 111),
  planet: scene('athens2', 'touchdown', 0, 9, 111, 0, space),
  hit: scene('athens2', 'touchdown', 3, 4, 111, 0, space),
  out: scene('athens2', 'touchdown', 4, 4, 111, 0, space),
  space: {
    region: 'athens2',
    s: 6,
    warm: 2,
    hud: true,
    go(g, i, k) {
      k.start(111, false);
      k.tough(g);
      g.scenes.skip();
      const q = g.missions;
      if (!q.active) q.begin();
      g.scenes.skip();
      g.orbit.set(true);
      q.step = q.mission.steps.findIndex(x => x.do === 'airstrike') - 1;
      q.next();
      g.voice.clear();
      const j = g.air.jet;
      rig.pre = () => {
        j.health = j.spec.health;
        g.air.weapon = 'Laser';
        const x = g.air.goals
          .filter(o => !o.dead)
          .sort(
            (a, b) =>
              a.pos.distanceTo(j.root.position) -
              b.pos.distanceTo(j.root.position),
          )[0];
        if (x) {
          k.turn(x.pos.x, x.pos.y, x.pos.z, 4);
          i.buttons = x.pos.distanceTo(j.root.position) < 900 ? 1 : 0;
        }
        i.keys.add('KeyW');
      };
    },
  },
  // ---- their world
  their_fall: {
    region: 'harbour',
    s: 5,
    warm: 1.4,
    go(g, i, k) {
      k.start(112);
      g.world.sky.hour = 10;
      const x = g.player.pos.x,
        z = g.player.pos.z;
      g.air.drop(x, z, Math.PI, 700);
      k.cam(t => {
        const p = g.player.pos;
        return [
          p.x + 1.4 - t * 0.1,
          p.y + 1.5,
          p.z + 2.9,
          p.x,
          p.y + 0.1,
          p.z,
          62,
        ];
      });
    },
  },
  har_fight: fight('harbour', 112, 'waves', 6),
  lanterns: scene('harbour', 'lanterns', 0, 8, 112),
  belts: scene('factory', 'belts', 0, 8, 115),
  march: scene('factory', 'belts', 1, 7, 115),
  belts_him: scene('factory', 'belts', 2, 4, 115),
  fac_fight: brawl('factory', 116, [-314, 1079], 2.8, 15, PACK, 6, {
    gun: 'launcher',
    each(g) {
      g.arsenal.loaded.launcher = 6;
    },
  }),
  queue: scene('capital', 'rings', 1, 6.8, 118),
  rings: scene('capital', 'rings', 0, 9, 118),
  queue_him: scene('capital', 'rings', 2, 5, 118),
  cap_fight: brawl(
    'capital',
    119,
    [0, 222],
    Math.PI,
    12,
    [...PACK, ['warden', 0, 30], ['stalker', -0.1, 14]],
    6,
  ),
  // ---- and one more thing
  brake: scene('tbilisi', 'cablecar', 1, 6.4, 51),
};
