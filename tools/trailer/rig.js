// Runs inside the page before the game. After take(), time only moves when step() is called, so every frame is drawn, however long it takes.
(() => {
  const realNow = performance.now.bind(performance),
    realRaf = window.requestAnimationFrame.bind(window);
  let vt = null,
    queue = [],
    id = 1;
  performance.now = () => vt ?? realNow();
  window.requestAnimationFrame = f => {
    if (vt === null) return realRaf(f);
    queue.push(f);
    return id++;
  };
  let seed = 7,
    timers = [];
  const realTimeout = window.setTimeout.bind(window);
  window.setTimeout = (f, ms = 0, ...a) => {
    if (vt === null || typeof f !== 'function') return realTimeout(f, ms, ...a);
    timers.push({at: vt + ms, f, a});
    return 0;
  };
  const css = dt => {
    for (const a of document.getAnimations()) {
      if (a.playState === 'running') {
        a.pause();
        a.currentTime ??= 0;
      }
      if (a.playState !== 'paused') continue;
      const end = a.effect.getComputedTiming().endTime,
        t = Number(a.currentTime) + dt * 1000;
      if (t >= end) a.finish();
      else a.currentTime = t;
    }
  }; // HUD transitions follow the same clock
  const random = Math.random;
  const R = (window.rig = {
    log: null,
    t: 0,
    pre: null,
    clips: {},
    muteVoice: false,
    mouths: [],
    take() {
      vt = realNow();
      Math.random = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const g = window.__game,
        a = g.audio,
        recent = new Map();
      let ear = {x: 0, y: 0, z: 0, rx: 1, rz: 0};
      g.renderer.scale = 1;
      g.renderer.adapt = () => {};
      g.renderer.resize();
      a.playMusic = () => {};
      a.hush = () => {};
      a.setListener = (p, rx, rz) => {
        ear = {x: p.x, y: p.y, z: p.z, rx, rz};
      };
      a.play = (n, o = {}) => {
        if (
          R.t - (recent.get(n) ?? -9) < (o.gap ?? 0.03) &&
          R.t >= (recent.get(n) ?? -9)
        )
          return;
        let vol = o.vol ?? 1,
          pan = 0;
        if (o.at) {
          const dx = o.at.x - ear.x,
            dz = o.at.z - ear.z,
            d = Math.hypot(dx, dz, o.at.y - ear.y),
            r = o.range ?? 140;
          if (d > r) return;
          vol *= (1 - d / r) ** 2;
          pan =
            Math.max(-1, Math.min(1, (dx * ear.rx + dz * ear.rz) / (d + 4))) *
            0.8;
        }
        recent.set(n, R.t);
        R.log?.sfx.push([
          +R.t.toFixed(4),
          n,
          +vol.toFixed(3),
          +((o.rate ?? 1) * (0.95 + Math.random() * 0.1)).toFixed(3),
          +pan.toFixed(2),
        ]);
      };
      a.say = async f => {
        R.log?.voice.push([+R.t.toFixed(4), f]);
        return R.clips[f] ?? 0;
      };
      a.setEngine = (rpm, load = 0, bike = false, skid = 0) => {
        R.now.engine =
          rpm === null
            ? null
            : [
                +rpm.toFixed(3),
                +load.toFixed(2),
                bike ? 1 : 0,
                +Math.max(0, Math.min(1, skid)).toFixed(2),
              ];
      };
      a.setJet = k => {
        R.now.jet = k === null ? null : +k.toFixed(3);
      };
      a.mouth = () => {
        let v = 0;
        for (const m of R.mouths)
          v = Math.max(v, m.open[Math.round((R.t - m.at) * 60)] ?? 0);
        return v;
      };
      Object.defineProperty(g.voice, 'speaking', {
        get: () =>
          R.mouths.find(m => R.t >= m.at && R.t < m.at + m.open.length / 60)
            ?.role ?? null,
      }); // the voices of the film, not of the game: see capture.mjs
      const say = g.voice.say.bind(g.voice);
      g.voice.say = ids => {
        if (!R.muteVoice) say(ids);
      };
      const bark = g.voice.bark.bind(g.voice);
      g.voice.bark = (...x) => {
        if (R.barks) bark(...x);
      };
      g.voice.civilian = () => {};
    },
    now: {engine: null, jet: null},
    step(dt) {
      vt += dt * 1000;
      R.t += dt;
      R.pre?.(R.t);
      const due = timers.filter(x => x.at <= vt);
      timers = timers.filter(x => x.at > vt);
      for (const x of due) x.f(...x.a);
      const q = queue;
      queue = [];
      for (const f of q) f(vt);
      css(dt);
      R.log?.engine.push([R.now.engine, R.now.jet]);
    },
    begin(s) {
      seed = s;
      R.staged = false;
      timers = [];
      document.getElementById('toasts').replaceChildren();
      for (const id of ['banner', 'place', 'promo', 'hint'])
        document.getElementById(id).className = '';
      R.t = 0;
      R.log = {sfx: [], voice: [], engine: []};
    },
  });

  // ---------- helpers for the shot list ----------
  const L = (a, b, k) => a + (b - a) * k,
    wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  window.kit = {
    L,
    wrap,
    save: m => ({
      v: 2,
      hero: 'danae',
      mission: m,
      x: -290,
      z: 2440,
      hour: 10,
      cash: 1240,
      health: 100,
      armor: 60,
      ammo: {pistol: 90, rifle: 400, shotgun: 60, launcher: 40, arc: 200},
      weapons: ['pistol', 'rifle', 'shotgun', 'launcher', 'arc'],
      grenades: 6,
      upgrades: {},
      visited: ['hq', 'coral'],
      stats: {},
      savedAt: 1,
      xp: m > 3 ? 1700 : 0,
    }),
    /** Fresh session. `free` keeps the story out of the way. */
    start(m, free = true, hero = 'danae') {
      const g = window.__game,
        i = window.__input;
      window.__game.scenes.setSpace(false); // a shot from space may have come before
      R.pre = null;
      R.muteVoice = false;
      R.barks = false;
      g.marker.material.visible = true;
      delete g.career.add;
      delete g.cam.update;
      delete g.missions.update;
      for (const h of [g.player, g.partner]) {
        delete h.hurt;
        h.rig.root.visible = true;
      }
      i.keys.clear();
      i.buttons = 0;
      i.queued.clear();
      i.locked = true;
      g.settings.difficulty = 'normal';
      window.__start(
        hero,
        m >= 14 && kit.practice
          ? {...kit.practice(m, hero), stats: {}}
          : {...kit.save(m), hero},
        m >= 14,
      );
      i.enabled = true;
      i.lock = () => {};
      if (free) {
        g.scenes.abort();
        g.missions.active = false;
        g.missions.update = () => {};
        g.missions.markers = [];
      }
      g.voice.clear();
      g.encounters.update = () => {};
      delete g.human.update;
      delete g.world.sky.sun.intensity; // set again by the next frame
      for (const o of R.extras ?? []) o.removeFromParent();
      R.extras = [];
      delete g.pedestrians.update;
      delete g.vehicles.spawn;
      const spawn = g.vehicles.spawn.bind(g.vehicles);
      g.vehicles.spawn = (...a) => {
        const v = spawn(...a);
        v.warm = 99;
        return v;
      };
      /* the engine is running before the camera is */ return g;
    },
    tough(g) {
      g.career.add = () => {};
      for (const h of [g.player, g.partner]) {
        const hurt = Object.getPrototypeOf(h).hurt.bind(h);
        h.hurt = n => {
          hurt(Math.min(n, h.health > 60 ? 6 : 0));
        };
      }
    },
    /** Jumps to shot `n` of a cutscene; earlier shots run instantly. */
    scene(id, n, mute = true) {
      const g = window.__game,
        s = g.scenes;
      R.muteVoice = n ? true : mute;
      void g.playScene(id);
      for (let k = 0; k < n; k++) {
        const q = s.queue.shift();
        if (k) q.begin?.();
        q.run(1, 0);
      }
      R.muteVoice = mute;
      g.renderer.set('fade', 0);
      if (n)
        s.cue(); /* playScene has begun the first shot already: twice would put everybody there twice */
    },
    /** Moves the camera by hand while the game runs. */
    cam(f) {
      const g = window.__game,
        V = g.camera.position.constructor,
        to = new V();
      g.cam.update = dt => {
        const [x, y, z, tx, ty, tz, fov = 50, roll = 0] = f(R.t, dt),
          c = g.camera;
        c.position.set(x, y, z);
        if (g.fx.shake > 0.01) {
          c.position.x += (Math.random() - 0.5) * g.fx.shake * 0.09;
          c.position.y += (Math.random() - 0.5) * g.fx.shake * 0.09;
        }
        c.lookAt(to.set(tx, ty, tz));
        if (roll) c.rotateZ(roll);
        if (c.fov !== fov) {
          c.fov = fov;
          c.updateProjectionMatrix();
        }
        g.world.prewarmAt?.(c.position);
      };
    },
    /** Turns the view towards a point the way a hand on a mouse would. */
    turn(x, y, z, speed = 7, dt = 1 / 60) {
      const g = window.__game,
        c = g.camera.position,
        k = 1 - Math.exp(-speed * dt),
        yaw = Math.atan2(x - c.x, z - c.z),
        pitch = Math.atan2(y - c.y, Math.hypot(x - c.x, z - c.z));
      g.cam.yaw += wrap(yaw - g.cam.yaw) * k;
      g.cam.pitch += (pitch - g.cam.pitch) * k;
      return Math.hypot(wrap(yaw - g.cam.yaw), pitch - g.cam.pitch);
    },
    foe(far = 90, kinds) {
      const g = window.__game,
        p = g.player.pos;
      let best = null,
        bd = far;
      for (const a of g.aliens.list)
        if (a.alive && (!kinds || kinds.includes(a.kind))) {
          const d = a.pos.distanceTo(p);
          if (d < bd) {
            bd = d;
            best = a;
          }
        }
      return best;
    },
    /** Plays like a player: turns to the nearest alien, holds aim, fires when on target. */
    fight({speed = 7, loose = 0.09, kinds, strafe = 0.6} = {}) {
      const g = window.__game,
        i = window.__input,
        a = kit.foe(90, kinds);
      i.keys.delete('KeyA');
      i.keys.delete('KeyD');
      if (!a) {
        i.buttons = 4;
        return;
      }
      const q = a.aimPoint(a.pos.clone()),
        off = kit.turn(q.x, q.y, q.z, speed);
      i.buttons = off < loose ? 5 : 4;
      if (strafe) i.keys.add(Math.sin(R.t * strafe * 3) > 0 ? 'KeyA' : 'KeyD');
    },
    /** Runs f a moment into the warm-up, once the story has caught up. */
    later(f, then) {
      let done = false;
      R.pre = t => {
        if (!done && t > 0.15) {
          done = true;
          f();
        } else if (done) then?.(t);
      };
    },
    /** Couple in a vehicle on the road nearest to a point; the partner drives to a target by the GPS route. */
    ride(kind, x, z, back, goal, speed = 14, tag = 'van') {
      const g = window.__game,
        r = g.world.roads.nearestPoint(x, z),
        yaw = r.yaw + (back ? Math.PI : 0);
      g.placeCouple(r.x, r.z, yaw);
      const hx = Math.cos(yaw) * r.edge.half * -0.45,
        hz = -Math.sin(yaw) * r.edge.half * -0.45,
        old = g.vehicles.byTag(tag);
      if (old) g.vehicles.remove(old);
      if (goal)
        g.missions.markers = [{x: goal[0], z: goal[1], r: 10, kind: 'goal'}];
      const v = g.vehicles.spawn(kind, r.x + hx, r.z + hz, yaw, tag);
      g.partner.enter(v, 'driver');
      g.player.enter(v, 'passenger');
      v.s.vx = Math.sin(yaw) * speed;
      v.s.vz = Math.cos(yaw) * speed;
      g.cam.yaw = yaw;
      g.cam.snap();
      return v;
    },
  };
})();
