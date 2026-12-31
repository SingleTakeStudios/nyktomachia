// The shots of the joke trailer "Does it have brakes?" that the other films do not have.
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
/** Nobody disturbs the two while they talk. */
const alone = g => {
  for (const a of [...g.aliens.list])
    if (a.alive) g.aliens.damage(a, 1e6, 'none');
};
/** The two on the quay on their last quiet evening, with a boat that is not theirs. `who`: 0 looks at the hero, 1 at the other one. */
const quay = (who, s, side, far = 2.3) => ({
  region: 'island',
  s,
  warm: 1.4,
  go(g, i, k) {
    k.start(0);
    rig.muteVoice = true;
    g.world.sky.hour = 18.1;
    g.arsenal.unarmed = true;
    const x = 299,
      z = 3083,
      y = Math.PI;
    g.world.prewarm(g.player.pos.clone().set(x, 0, z));
    g.placeCouple(x, z, y);
    g.player.teleport(x, z, y - 0.4);
    g.partner.teleport(x + 0.95, z + 0.1, y - 0.2);
    g.brain.update = dt => {
      for (const [h, yaw] of [[g.partner, y - 0.2]])
        h.step(dt, {
          mx: 0,
          mz: 0,
          run: false,
          jump: false,
          roll: false,
          aim: false,
          aimYaw: yaw,
          aimPitch: 0,
        });
    };
    k.cam(t => {
      g.world.sky.fill = 1.5;
      const p = g.player.pos.clone().lerp(g.partner.pos, who),
        q = y + side,
        f = far - t * 0.04;
      return [
        p.x + Math.sin(q) * f,
        p.y + 1.5,
        p.z + Math.cos(q) * f,
        p.x,
        p.y + 1.42,
        p.z,
        40,
      ];
    });
  },
});
var SHOTS = {
  // the van leaves the road, over the head of the camera, and comes down again
  leap: {
    region: 'island',
    s: 5,
    warm: 1.2,
    go(g, i, k) {
      k.start(12);
      k.tough(g);
      rig.muteVoice = true;
      g.world.sky.hour = 17.4;
      const v = k.ride('van', -1500, 2450, true, [-2700, 1900], 21);
      let c = null,
        up = false;
      k.cam(() => {
        const q = v.s,
          S = Math.sin(q.yaw),
          C = Math.cos(q.yaw);
        c ??= [q.x, q.z, S, C];
        const x = c[0] + c[2] * 46 + c[3] * 4.6,
          z = c[1] + c[3] * 46 - c[2] * 4.6;
        return [
          x,
          g.world.height(x, z) + 0.7,
          z,
          q.x,
          q.y + 1.2,
          q.z,
          Math.max(9, Math.min(50, 560 / Math.hypot(x - q.x, z - q.z))),
        ];
      });
      rig.pre = t => {
        v.health = v.spec.health;
        if (!c) return;
        const V = Math.hypot(v.s.vx, v.s.vz);
        if (!up && V > 4 && V < 21) {
          v.s.vx *= 21 / V;
          v.s.vz *= 21 / V;
        }
        if (rig.rolling && !up && t > 0.8) {
          up = true;
          v.s.vy = 8.5;
          v.s.y += 0.3;
          v.s.grounded = false;
        }
      };
    },
    roll() {
      rig.rolling = true;
    },
  },
  boat_a: quay(0.5, 9.8, -0.3, 2.9),
  boat_b: quay(0.1, 4, 0.25, 1.9),
  parking: {
    region: 'athens',
    s: 6.6,
    warm: 1.4,
    go(g, i, k) {
      k.start(15);
      k.tough(g);
      rig.muteVoice = true;
      g.world.sky.hour = 10.5;
      alone(g);
      const v = k.ride('van', -300, -1300, false, [152, -2119], 7);
      rig.pre = () => {
        alone(g);
        v.health = v.spec.health;
        const V = Math.hypot(v.s.vx, v.s.vz);
        if (V > 7) {
          v.s.vx *= 7 / V;
          v.s.vz *= 7 / V;
        }
      };
      let c = null;
      k.cam(t => {
        g.world.sky.fill = 2.6;
        const q = v.s,
          S = Math.sin(q.yaw),
          C = Math.cos(q.yaw);
        c ??= [q.x + S * 46 - C * 2, q.z + C * 46 + S * 2];
        return [
          c[0],
          g.world.height(...c) + 7 - t * 0.4,
          c[1],
          q.x,
          q.y + 2.5,
          q.z,
          34,
        ];
      });
    },
  },
  runway: scene('moscow', 'departure', 4, 6, 49),
  gift_all: scene('capital', 'gifts', 0, 8, 120),
  gift_ask: scene('capital', 'gifts', 2, 2.75, 120),
  gift_tak: scene('capital', 'gifts', 3, 2.95, 120),
  gift_up: scene('capital', 'gifts', 4, 9.4, 120),
  gift_gone: scene('capital', 'gifts', 5, 2.55, 120),
};
