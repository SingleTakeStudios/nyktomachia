// The shots of the third story trailer that the other films do not have: everybody who answers. Everything else comes from ../shots.js, ../story/shots.js, ../world/shots.js and ../tale/shots.js.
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
/** A scene of the game with a camera of its own: f(game, seconds, the cast) runs after the scene has moved, and may look somewhere else. */
const again = (base, f, first) => ({
  ...base,
  roll(g, i, k) {
    base.roll(g, i, k);
    const S = g.scenes,
      q = S.queue[0],
      old = q.run;
    let t = 0;
    first?.(g, S.cast);
    q.run = (u, dt) => {
      old(u, dt);
      t += dt;
      g.renderer.set('fade', 0);
      f(g, t, S.cast);
    };
  },
});
const look = (g, a, b, fov) => {
  const p = g.camera.position;
  g.scenes.look(p.clone().set(...a), p.clone().set(...b), fov);
};
/** Somebody's face, from `far` metres, seen from `low` and with the sky behind. */
const face = (g, npc, t, far, side, low = 1.5, fov = 32, aim = 1.6) => {
  const p = npc.pos,
    S = Math.sin(npc.yaw),
    C = Math.cos(npc.yaw),
    f = far - t * 0.05,
    a = side + t * 0.04;
  look(
    g,
    [p.x + S * f + C * a, p.y + low, p.z + C * f - S * a],
    [p.x, p.y + aim, p.z],
    fov,
  );
};
const who = (cast, role) => (cast.find(a => a.role === role) ?? cast[0]).npc,
  everybody = clip => (g, cast) => {
    for (const a of cast) a.clip = clip;
  };
/** More people round somebody, all with their hands up. */
const crowd = n => (g, cast) => {
  const p = cast[0].npc.pos,
    yaw = cast[0].npc.yaw;
  for (let i = 0; i < n; i++) {
    const a = yaw + Math.PI + (((i * 7) % n) / n - 0.5) * 3.4,
      r = 3 + (i % 5) * 1.5;
    g.scenes.extra(M[i % 6], p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, yaw);
  }
  for (const a of cast) a.clip = 'Cheer';
};
const M = [
  'ped_suit_m',
  'ped_green_f',
  'ped_denim_m',
  'ped_hoodie_f',
  'ped_tweed_m',
  'ped_worker_m',
];
/** People in the street round the one the scene is about. */
const street = (n, clip) => (g, cast) => {
  const p = cast[0].npc.pos;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      r = 2.2 + (i % 4) * 1.3;
    g.scenes.extra(
      M[i % 6],
      p.x + Math.sin(a) * r,
      p.z + Math.cos(a) * r,
      i * 1.1,
    );
  }
  for (const a of cast) a.clip = clip;
};
const heave = scene('newyork', 'heave', 0, 12, 88),
  up = (g, y) => {
    if (g.ceiling) g.ceiling.y = g.ceiling.force = y;
  };
/** The sky after the war: no wall of light at the edge of the map. */
const clear = g => {
  g.world.sky.invasion = g.world.sky.invasionTarget = 0;
  g.war.set(false);
  g.borders.veiled = true;
  g.borders.hide();
};
/** The couple's van was parked where the camera wants to be. */
const noVan = g => {
  const v = g.vehicles.byTag('van');
  if (v) g.vehicles.remove(v);
};
var SHOTS = {
  // ---- what is slowing down: nearer than in the game, and with more light on it
  fleet: again(
    scene('island', 'signal', 2, 7.6, 0),
    (g, t) => {
      const c = g.camera,
        p = c.position.clone(),
        d = c.getWorldDirection(p.clone());
      p.addScaledVector(d, 34 + t * 8.5);
      p.y -= 5;
      c.position.copy(p);
      c.updateMatrixWorld();
    },
    g => {
      for (const o of g.scenes.space.scene.children)
        if (o.isAmbientLight) o.intensity = 14;
        else if (o.isDirectionalLight) o.intensity = 9;
    },
  ),
  // ---- the war comes
  sgt: scene('island', 'recruit', 6, 6, 3),
  here: scene('island', 'recruit', 5, 4, 3),
  // ---- what they stole
  l_thess: scene('thessaloniki', 'gulf', 0, 7.5, 20),
  l_ser: again(
    scene('serres', 'frost', 2, 5.5, 26),
    (g, t, c) => face(g, c[0].npc, t, 4.2, 1.2, 1.2, 46, 1.7),
    street(9, 'Idle'),
  ),
  l_ist: scene('istanbul', 'fogbound', 1, 7.5, 38),
  l_mos: again(
    scene('moscow', 'frozen', 2, 5, 44),
    (g, t, c) => {
      if (t > 0.7) for (const a of c) a.npc.act = () => {};
      const p = c[0].npc.pos,
        a = 0.4 + t * 0.32;
      look(
        g,
        [p.x + Math.sin(a) * 5.4, p.y + 1.1, p.z + Math.cos(a) * 5.4],
        [p.x, p.y + 1.6, p.z],
        52,
      );
    },
    street(12, 'Walk'),
  ),
  l_tbi: again(
    scene('tbilisi', 'blank', 2, 5, 50),
    (g, t, c) => face(g, c[0].npc, t, 6, 2.5, 1.5, 58, 2.4),
    street(8, 'Look'),
  ),
  l_sha: again(
    scene('shanghai', 'crossing', 0, 5, 62),
    (g, t, c) => {
      const o = g.scenes.spot;
      for (const [i, a] of c.entries()) {
        a.npc.pos.y = o.y + 0.4 + (i % 5) * 1.5 + t * (0.35 + (i % 3) * 0.2);
        a.npc.yaw += 0.004 * (i % 2 ? 1 : -1);
      }
      look(
        g,
        [o.x + 3 - t * 0.2, o.y + 1.1, o.z + 6],
        [o.x, o.y + 3 + t * 0.35, o.z],
        62,
      );
    },
    g => {
      const r = g.world.roads.nearestPoint(-846, 0),
        o = (g.scenes.spot = {x: r.x, y: g.world.height(r.x, r.z), z: r.z});
      g.world.prewarm(g.player.pos.clone().set(o.x, 0, o.z));
      for (let i = 0; i < 14; i++)
        g.scenes.extra(
          M[i % 6],
          o.x - 4 + ((i * 5) % 9),
          o.z - 5 + ((i * 3) % 7),
          i * 1.3,
        ).clip = i % 3 ? 'Look' : 'Cheer';
    },
  ),
  l_syd: again(
    scene('sydney', 'nonorth', 1, 6, 74),
    (g, t, c) => {
      const p = c[2].npc.pos;
      look(
        g,
        [p.x + 3.4 - t * 0.2, p.y + 1.5, p.z + 4.6],
        [p.x, p.y + 1.3, p.z],
        54,
      );
    },
    (g, c) => street(8, 'Walk')(g, [c[2], ...c]),
  ),
  l_par: scene('paris', 'lonely', 1, 7, 94),
  l_lon: scene('london', 'please', 1, 7, 90),
  l_tok: again(scene('tokyo', 'nobody', 1, 7, 68), (g, t, c) => {
    const p = c[3].npc.pos;
    look(
      g,
      [p.x + 5.2 - t * 0.2, p.y + 1.5, p.z + 5.4],
      [p.x, p.y + 1.35, p.z],
      34,
    );
  }),
  // ---- a town without a sound: they look at each other
  hush: {
    region: 'xanthi',
    s: 6.5,
    warm: 1.4,
    go(g, i, k) {
      k.start(32);
      g.world.sky.hour = 9;
      g.placeCouple(54, -263, 0.6);
      g.arsenal.unarmed = true;
      g.partner.teleport(54.85, -263.6, 0.5);
      for (const h of [g.player, g.partner]) {
        let own = 0;
        Object.defineProperty(h.rig, 'gaze', {
          configurable: true,
          get: () => (rig.staged ? h.look : own),
          set: v => {
            own = v;
          },
        });
        h.look = 0;
      }
      rig.staged = true;
      k.cam(t => {
        g.war.group.visible = false;
        const p = g.player.pos,
          q = g.partner.pos,
          x = (p.x + q.x) / 2,
          z = (p.z + q.z) / 2,
          y = 0.55,
          on = t > 1.7 && t < 4.3 ? 1 : 0,
          side =
            Math.sin(y) * (q.z - p.z) - Math.cos(y) * (q.x - p.x) > 0 ? -1 : 1;
        g.player.look = on * side;
        g.partner.look = (t > 2.2 && t < 4.5 ? -1 : 0) * side;
        return [
          x + Math.sin(y) * (2.7 - t * 0.07),
          p.y + 1.62,
          z + Math.cos(y) * (2.7 - t * 0.07),
          x,
          p.y + 1.52,
          z,
          38,
        ];
      });
    },
  },
  // ---- a man who knows about ceilings
  sal: again(heave, (g, t, c) =>
    face(g, who(c, 'sal'), t, 2.3, 0.7, 1.35, 36, 1.68),
  ),
  sal_near: again({...heave, s: 4}, (g, t, c) =>
    face(g, who(c, 'sal'), t, 1.35, -0.35, 1.5, 30, 1.66),
  ),
  hands: again(
    {...heave, s: 5},
    (g, t, c) => face(g, who(c, 'sal'), t, 4.6, 1.6, 0.8, 58, 2.9),
    crowd(26),
  ),
  lift: again(
    {...heave, s: 7},
    (g, t, c) => {
      const u = Math.max(0, t - 0.15);
      up(g, 34 + 26 * Math.min(1, u * 1.6) + 26 * u * u);
      g.fx.shake = Math.max(g.fx.shake, 1.2 - t * 0.2);
      const p = who(c, 'sal').pos;
      look(
        g,
        [p.x - 3 + t * 0.3, p.y + 0.9 + t * 0.25, p.z - 12],
        [p.x + 8, p.y + 7 + t * 3, p.z + 26],
        66,
      );
    },
    crowd(34),
  ),
  rise: scene('newyork', 'heave', 2, 7, 88),
  blue: scene('newyork', 'blue', 0, 9, 89),
  blue_sal: again(
    scene('newyork', 'blue', 1, 7, 89),
    (g, t, c) => {
      clear(g);
      face(g, who(c, 'sal'), t, 1.7, 0.35, 1.0, 46, 1.86);
    },
    everybody('Talk'),
  ),
  blue_her: again(scene('newyork', 'blue', 2, 4, 89), (g, t) => {
    clear(g);
    face(g, g.player, t, 1.7, -0.4, 1.2, 40, 1.75);
  }),
  // ---- who hears him
  vinnie: again(scene('london', 'bell', 0, 7, 92), (g, t, c) =>
    face(g, who(c, 'vinnie'), t, 1.9, 0.45, 1.45, 34),
  ),
  hear_lon: again(
    scene('london', 'bell', 0, 3, 92),
    (g, t, c) => face(g, who(c, 'vinnie'), t, 1.5, -0.6, 1.4, 30),
    everybody('Look'),
  ),
  thandi: again(scene('capetown', 'doctor', 0, 4, 101), (g, t, c) =>
    face(g, who(c, 'thandi'), t, 2.6, 0.9, 1.3, 42, 1.75),
  ),
  hear_cap: again(
    scene('capetown', 'doctor', 0, 3, 101),
    (g, t, c) => face(g, who(c, 'thandi'), t, 1.4, 0.4, 1.4, 30),
    everybody('Look'),
  ),
  hear_par: again(
    scene('paris', 'lamps', 0, 3, 97),
    (g, t, c) => face(g, who(c, 'colette'), t, 1.5, 0.5, 1.4, 30),
    (g, c) => {
      noVan(g);
      everybody('Look')(g, c);
    },
  ),
  hear_nai: again(
    scene('nairobi', 'ranks', 2, 3, 102),
    (g, t, c) => face(g, who(c, 'kamau'), t, 1.5, -0.4, 1.4, 30),
    everybody('Look'),
  ),
  // ---- and what they do about it
  jussara: scene('rio', 'parade', 0, 7, 79),
  harbour: scene('sydney', 'fireworks', 0, 7, 75),
  marcel: again(
    scene('paris', 'lamps', 0, 5, 97),
    (g, t, c) => face(g, who(c, 'colette'), t, 2, -0.5, 1.4, 38),
    noVan,
  ),
  gun: scene('capetown', 'doctor', 1, 3.5, 101),
  cloth: scene('capetown', 'doctor', 2, 8, 101),
  birds: scene('capetown', 'doctor', 3, 7, 101),
  kamau: scene('nairobi', 'stampede', 0, 7, 104),
  herd: scene('nairobi', 'stampede', 2, 7, 104),
  hole: scene('cairo', 'lance', 2, 6, 109),
  belt: scene('cairo', 'belt', 0, 8, 108),
  towers: scene('dubai', 'beacon', 1, 7.5, 56),
  noor: scene('dubai', 'beacon', 2, 5, 56),
  faces: scene('tokyo', 'wall', 0, 7, 71),
  vera: scene('moscow', 'twelve', 0, 8, 49),
  rope: scene('shanghai', 'crossing', 0, 8, 65),
  // ---- the last steps
  deal: scene('athens2', 'summons', 1, 7, 111),
  steps: scene('capital', 'unspoken', 1, 8.5, 118),
};
