// The shots of the teaser "Now in 4K": a graphics card for Heleny in Kypseli, who streams. All in Athens.
const M = 16,
  FROM = [-470.5, -921.2],
  TO = [152.3, -2119.9],
  WHO = {
    model: 'ped_tee_f',
    role: 'heleny',
    line: 'hl_thanks',
    hello: 'hl_hello',
  };
const calm = (g, hero, hour) => {
  const k = kit;
  k.start(M, true, hero);
  rig.muteVoice = true;
  delete g.brain.update;
  k.tough(g);
  g.setInvasion(false, false, true);
  g.borders.veiled = true;
  g.borders.hide();
  for (const h of [g.player, g.partner]) {
    h.dress(false);
  }
  g.arsenal.unarmed = true;
  g.world.sky.hour = hour;
  for (const a of [...g.aliens.list]) g.aliens.damage(a, 1e6, 'none');
};
/** The couple's van in traffic, she drives. `fast` keeps the foot down. */
const van = (
  x,
  z,
  back,
  goal,
  s,
  cam,
  {fast = 0, hour = 11, more, warm = 1.6} = {},
) => ({
  region: 'athens',
  s,
  warm,
  go(g, i, k) {
    calm(g, 'nikos', hour);
    const v = k.ride('van', x, z, back, goal, fast || 11);
    k.cam(cam(v));
    rig.pre = t => {
      v.health = v.spec.health;
      const V = Math.hypot(v.s.vx, v.s.vz);
      if (!fast && V > 11) {
        v.s.vx *= 11 / V;
        v.s.vz *= 11 / V;
      }
      if (fast && V > 6 && V < fast) {
        v.s.vx *= 1.012;
        v.s.vz *= 1.012;
      }
      more?.(g, i, k, t, v);
    };
  },
});
const ride =
  (v, back, side, up, ahead = 6, fov = 46, high = 1.3, roll = 0) =>
  t => {
    const s = v.s,
      S = Math.sin(s.yaw),
      C = Math.cos(s.yaw),
      x = s.x - S * back + C * side,
      z = s.z - C * back - S * side;
    return [
      x,
      Math.max(s.y + up, __game.world.height(x, z) + 0.35),
      z,
      s.x + S * ahead,
      s.y + high,
      s.z + C * ahead,
      fov,
      roll && Math.sin(t * 5) * roll,
    ];
  };
/** Stands by the road and lets the van go past. */
const pass = (ahead, side, up, fov) => v => {
  let c;
  return () => {
    const s = v.s,
      S = Math.sin(s.yaw),
      C = Math.cos(s.yaw);
    c ??= [s.x + S * ahead + C * side, s.z + C * ahead - S * side];
    return [
      c[0],
      __game.world.height(...c) + up,
      c[1],
      s.x,
      s.y + 1.1,
      s.z,
      fov,
    ];
  };
};
/** Heleny at her door, and Danae `far` metres away with the box in her hands. */
const door = (g, k, far) => {
  calm(g, 'danae', 11);
  g.placeCouple(TO[0], TO[1] - far, 0);
  g.customers.expect(WHO, ...TO, Math.PI);
  g.missions.carry('gpu', true);
};
/** Both look the same way, whatever they were about to do. */
const face = (g, yaw) => {
  const p = g.player.pos;
  g.partner.teleport(
    p.x + Math.cos(yaw) * 0.95,
    p.z - Math.sin(yaw) * 0.95,
    yaw,
  );
  g.brain.update = dt =>
    g.partner.step(dt, {
      mx: 0,
      mz: 0,
      run: false,
      jump: false,
      roll: false,
      aim: false,
      aimYaw: yaw,
      aimPitch: 0,
    });
  rig.pre = () => {
    g.player.yaw = g.partner.yaw = yaw;
  };
};
const her = g => g.customers.list[0];
var SHOTS = {
  box: {
    region: 'athens',
    s: 4,
    warm: 1,
    go(g, i, k) {
      calm(g, 'danae', 11);
      g.placeCouple(...FROM, 0.7);
      g.missions.carry('gpu', true);
      k.cam(t => {
        const p = g.player.pos,
          y = g.player.yaw,
          S = Math.sin(y),
          C = Math.cos(y),
          f = 1.75 - t * 0.1;
        return [
          p.x + S * f + C * 0.35,
          p.y + 1.25,
          p.z + C * f - S * 0.35,
          p.x + S * 0.42,
          p.y + 1.1,
          p.z + C * 0.42,
          34,
        ];
      });
    },
  },
  pair: {
    region: 'athens',
    s: 4.5,
    warm: 1,
    go(g, i, k) {
      calm(g, 'danae', 11);
      g.placeCouple(...FROM, 0.7);
      g.missions.carry('gpu', true);
      face(g, 0.7);
      k.cam(t => {
        const p = g.player.pos.clone().lerp(g.partner.pos, 0.5),
          y = 0.7,
          S = Math.sin(y),
          C = Math.cos(y),
          f = 3.7 - t * 0.12;
        return [
          p.x + S * f - C * 0.5,
          p.y + 1.45,
          p.z + C * f + S * 0.5,
          p.x,
          p.y + 1.38,
          p.z,
          38,
        ];
      });
    },
  },
  careful: van(-468, -918, false, TO, 4, v =>
    ride(v, -6.2, 2.2, 1.6, 0, 36, 1.5),
  ),
  fast1: van(-300, -1300, false, TO, 3, pass(34, 3.4, 0.7, 46), {fast: 25}),
  fast2: van(
    -100,
    -1500,
    false,
    TO,
    3,
    v => ride(v, 6.4, 1.6, 1.1, 14, 66, 1.2, 0.03),
    {fast: 27},
  ),
  fast3: van(
    60,
    -1750,
    false,
    TO,
    3,
    v => ride(v, -5.5, -3.6, 0.8, 0, 50, 1.2, 0.03),
    {fast: 25},
  ),
  drones: van(
    -300,
    -1300,
    false,
    TO,
    6,
    v => ride(v, 9, 3.2, 2.6, 14, 54, 2.8),
    {
      fast: 17,
      hour: 11,
      more(g, i, k, t, v) {
        g.arsenal.unarmed = false;
        g.arsenal.current = 'rifle';
        for (const a of g.aliens.list)
          if (a.alive && a.pos.distanceTo(g.player.pos) > 60)
            g.aliens.damage(a, 1e4, 'none');
        if (g.aliens.list.filter(q => q.alive).length < 3) {
          const y = v.s.yaw + (Math.random() - 0.5) * 0.7;
          g.aliens.spawn(
            'drone',
            v.s.x + Math.sin(y) * 34,
            v.s.z + Math.cos(y) * 34,
          );
        }
        k.fight({strafe: 0, loose: 0.22});
      },
    },
  ),
  hello: {
    region: 'athens',
    s: 4,
    warm: 0.6,
    go(g, i, k) {
      door(g, k, 7);
      g.player.pos.x -= 0.5;
      g.partner.teleport(TO[0] - 7, TO[1] - 9, 0);
      g.cam.yaw = 0;
      k.cam(t => {
        const c = her(g).pos;
        return [
          c.x + 2 - t * 0.1,
          c.y + 1.45,
          c.z - 2.5 + t * 0.08,
          c.x - 0.25,
          c.y + 1.28,
          c.z - 0.6,
          42,
        ];
      });
    },
    roll(g, i) {
      rig.pre = () => {
        g.cam.yaw = 0;
        if (g.player.pos.z < TO[1] - 0.55) i.keys.add('KeyW');
        else i.keys.delete('KeyW');
      };
    },
  },
  // the stream: a handful of pixels, until she says "4K"
  give: {
    region: 'athens',
    s: 4,
    warm: 0.6,
    go(g, i, k) {
      door(g, k, 0.75);
      g.partner.teleport(TO[0] - 7, TO[1] - 9, 0);
      k.cam(t => {
        const c = her(g).pos;
        return [
          c.x + 0.42,
          c.y + 1.62,
          c.z - 1.95 + t * 0.12,
          c.x,
          c.y + 1.33,
          c.z,
          40,
        ];
      });
    },
    roll(g) {
      const R = g.renderer,
        q = document.querySelector('canvas');
      g.missions.handOver(...TO);
      g.player.rig.root.visible = false;
      q.style.imageRendering = 'pixelated';
      R.scale = 0.03 / devicePixelRatio;
      R.resize();
      let sharp = false;
      rig.pre = t => {
        if (!sharp && t > 2.02) {
          sharp = true;
          R.scale = 1;
          R.resize();
          q.style.imageRendering = '';
        }
      };
    },
  },
  who: {
    region: 'athens',
    s: 6.5,
    warm: 1,
    go(g, i, k) {
      calm(g, 'danae', 11);
      g.placeCouple(TO[0] - 1, TO[1] - 5.6, 0.35);
      face(g, 0.35);
      k.cam(t => {
        const p = g.player.pos.clone().lerp(g.partner.pos, 0.5),
          y = 0.35,
          S = Math.sin(y),
          C = Math.cos(y),
          f = 3.3 - t * 0.08;
        return [p.x + S * f, p.y + 1.35, p.z + C * f, p.x, p.y + 1.5, p.z, 38];
      });
    },
  },
  // the audience
  fan: {
    region: 'athens',
    s: 4,
    warm: 1.4,
    go(g, i, k) {
      calm(g, 'danae', 11);
      g.placeCouple(TO[0], TO[1] - 6, Math.PI);
      g.partner.teleport(TO[0] + 3, TO[1] - 4, 0);
      g.aliens.spawn('drone', TO[0] - 9, TO[1] - 8);
      const d = g.aliens.list.at(-1),
        at = d.pos.clone();
      at.y = g.world.height(at.x, at.z) + 2.6;
      g.player.rig.root.visible = false;
      rig.pre = t => {
        d.pos.copy(at);
        d.pos.y += Math.sin(t * 2.4) * 0.07;
        d.vel?.set(0, 0, 0);
        d.cool = d.cooldown = 9;
      };
      k.cam(t => {
        const y = d.yaw ?? 0,
          f = 3.6 - t * 0.35;
        return [
          d.pos.x + Math.sin(y) * f,
          d.pos.y + 0.55,
          d.pos.z + Math.cos(y) * f,
          d.pos.x,
          d.pos.y + 0.75,
          d.pos.z,
          40,
        ];
      });
    },
  },
  away: van(
    -300,
    -1300,
    false,
    TO,
    7,
    v => {
      let c;
      return () => {
        const s = v.s,
          S = Math.sin(s.yaw),
          C = Math.cos(s.yaw);
        c ??= [s.x - S * 5 + C * 1.2, s.z - C * 5 - S * 1.2, S, C];
        return [
          c[0],
          __game.world.height(c[0], c[1]) + 1.1,
          c[1],
          c[0] + c[2] * 20 - c[3] * 3,
          s.y + 3.2,
          c[1] + c[3] * 20 + c[2] * 3,
          50,
        ];
      };
    },
    {
      hour: 17.8,
      warm: 0.3,
      more(g, i, k, t, v) {
        const V = Math.hypot(v.s.vx, v.s.vz);
        if (V > 5) {
          v.s.vx *= 5 / V;
          v.s.vz *= 5 / V;
        }
      },
    },
  ),
};
