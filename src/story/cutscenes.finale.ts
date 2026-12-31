import {AnimalKind} from '../core/enums.ts';
import * as THREE from 'three';
import {lerp, smoothstep} from '../core/math.ts';
import {Ally} from '../entities/ally.ts';
import {Animal} from '../world/nairobi/animals.ts';
import {SHIP} from '../world/mothership.ts';
import {STRIP, onStrip} from '../world/strip.ts';
import {livery} from '../world/livery.ts';
import {slipway} from '../world/theirs/landmarks.ts';
import {
  BELTS,
  FOOT,
  GATE,
  HALL,
  LAMPYARD,
  LANDING,
  OFFICE,
  PARCEL,
  RINGROAD,
  SLIPWAY,
  WAITING,
} from './missions.finale.ts';
import type {Cutscene, Scenes, Shot} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';
import {rockets} from './cutscenes.sydney.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  CROWD = [
    'ped_hoodie_f',
    'ped_worker_m',
    'ped_tee_f',
    'ped_jacket_m',
    'ped_green_f',
    'ped_tee_m',
    'ped_suit_f',
    'ped_suit_m',
  ],
  PARTY: readonly [number, number] = [-767, 1478];
type Spot = readonly [x: number, z: number, yaw: number, scale?: number];
/** Some of their people, standing in the scene. */
const folk = (s: Scenes, at: readonly Spot[]) => {
  const g = s.game,
    l = at.map(([x, z, yaw, k], i) => {
      const a = new Ally(g.assets, k ?? 0.94 + (i % 4) * 0.05);
      s.add(a.rig.root);
      a.place(x, g.world.height(x, z), z, yaw);
      return a;
    });
  return {
    l,
    live: (dt: number) => {
      for (const a of l) a.update(dt);
    },
  };
};
type Folk = ReturnType<typeof folk>;
const face = (s: Scenes, a: Ally, far: number, side: number, fov = 38) => {
  const q = a.yaw + side,
    k = a.rig.root.scale.y / (a.rig.root.scale.y || 1);
  s.look(
    v.set(
      a.pos.x + Math.sin(q) * far,
      a.pos.y + 1.7 * k,
      a.pos.z + Math.cos(q) * far,
    ),
    w.set(a.pos.x, a.pos.y + 1.55 * k, a.pos.z),
    fov,
  );
};
/** A crowd in rows, all looking the same way. */
const rows = (
  x: number,
  z: number,
  n: number,
  wide: number,
  yaw: number,
  gap = 2.6,
): Spot[] =>
  Array.from({length: n}, (_, i): Spot => {
    const a = (i % wide) - (wide - 1) / 2 + ((i * 37) % 10) * 0.04,
      b = Math.floor(i / wide) + ((i * 53) % 10) * 0.05,
      S = Math.sin(yaw),
      C = Math.cos(yaw);
    return [
      x + (C * a - S * b) * gap,
      z + (-S * a - C * b) * gap,
      yaw + (((i * 29) % 10) - 5) * 0.05,
    ];
  });
/** The couple from the side, at the end of an opening scene. */
const pair = (
  s: Scenes,
  at: readonly [number, number],
  yaw: number,
  card: [string, string],
): Shot => {
  const g = s.game;
  return {
    s: 5,
    card,
    begin: () => {
      s.haze(0.7);
      g.placeCouple(at[0], at[1], yaw);
      g.world.prewarm(g.player.pos);
    },
    run: t => {
      const p = g.player.pos,
        a = g.player.yaw - 0.9 - t * 0.25,
        d = 7.5 - t * 1.5;
      s.look(
        v.set(p.x + Math.sin(a) * d, p.y + 1.7, p.z + Math.cos(a) * d),
        w.set(p.x + 0.9, p.y + 1.6, p.z + 0.3),
        50,
      );
      g.renderer.set('fade', smoothstep(0.92, 1, t));
    },
  };
};
const fade = (s: Scenes, k: number) => s.game.renderer.set('fade', k),
  glow = (color: THREE.Color, opacity = 1) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
/** The rebuilt jet, with its fire lit. */
function flyer(s: Scenes) {
  const jet = s.game.air.outfit(s.game.assets.model('jet')),
    gear = jet.getObjectByName('Gear'),
    fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.5, 7, 14, 1, true)
        .rotateX(-Math.PI / 2)
        .translate(0, 1.97, -11),
      glow(new THREE.Color(0.5, 0.75, 1.5), 0.8),
    );
  if (gear) gear.visible = false;
  jet.add(fire);
  jet.traverse(o => {
    o.frustumCulled = false;
  });
  return {jet, gear, fire};
}
/** Stars drawn out into lines, all along +z. */
function streaks() {
  const n = 900,
    p = new Float32Array(n * 6),
    c = new Float32Array(n * 6),
    k = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283,
      r = 7 + Math.random() ** 0.6 * 120,
      z = -400 + Math.random() * 900;
    p.set(
      [
        Math.cos(a) * r,
        Math.sin(a) * r,
        z,
        Math.cos(a) * r,
        Math.sin(a) * r,
        z + 1,
      ],
      i * 6,
    );
    k.setHSL(0.55 + Math.random() * 0.18, 0.7, 0.7).multiplyScalar(
      0.6 + Math.random() * 2.4,
    );
    c.set([k.r, k.g, k.b, 0, 0, 0], i * 6);
  }
  const g = new THREE.BufferGeometry()
      .setAttribute('position', new THREE.BufferAttribute(p, 3))
      .setAttribute('color', new THREE.BufferAttribute(c, 3)),
    l = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    ),
    pos = g.attributes.position as THREE.BufferAttribute;
  l.frustumCulled = false;
  return {
    l,
    run: (len: number, speed: number, dt: number) => {
      for (let i = 0; i < n; i++) {
        let z = pos.getZ(i * 2) - speed * dt;
        if (z < -420) z += 900;
        pos.setZ(i * 2, z);
        pos.setZ(i * 2 + 1, z + len);
      }
      pos.needsUpdate = true;
    },
  };
}
/** One quiet lion, brought by somebody who would not say how. */
/** Lights that come on one by one. */
function lanterns(
  s: Scenes,
  at: readonly [number, number, number][],
  size = 0.7,
) {
  const m = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.4, 1.7, 0.6),
        fog: false,
      }),
      at.length,
    ),
    k = new THREE.Matrix4();
  m.frustumCulled = false;
  s.add(m);
  return (t: number) => {
    at.forEach(([x, y, z], i) => {
      const q = smoothstep(0, 0.05, t - (i / at.length) * 0.8) * size;
      m.setMatrixAt(i, k.makeScale(q, q, q).setPosition(x, y, z));
    });
    m.instanceMatrix.needsUpdate = true;
  };
}

export const HOMEWARD: Record<
  | 'summons'
  | 'lightspeed'
  | 'touchdown'
  | 'strangers'
  | 'catch'
  | 'adrift'
  | 'gifts'
  | 'lanterns'
  | 'boats'
  | 'weather'
  | 'belts'
  | 'whistle'
  | 'boarding'
  | 'scrap'
  | 'rings'
  | 'unspoken'
  | 'signature'
  | 'sunrise'
  | 'party',
  (s: Scenes) => Cutscene
> = {
  /** Athens again: one parcel, one sheet of paper. */
  summons(s) {
    const g = s.game,
      [x, z] = PARCEL,
      me = g.player,
      you = g.partner;
    let prof: ReturnType<Scenes['extra']>;
    const talk = (
      say: NonNullable<Shot['say']>,
      who: () => {pos: THREE.Vector3; yaw: number},
      sec: number,
      side: number,
    ): Shot => ({
      s: sec,
      say,
      begin: () => {
        prof.clip = who() === prof.npc ? 'Talk' : 'Idle';
      },
      run: t => portrait(s, who(), 2.4, side, 1.55, 36)(t),
    });
    return {
      shots: [
        {
          s: 11.5,
          say: 'va_1',
          begin: () => {
            s.haze(0.35);
            g.world.sky.hour = 11;
            g.world.prewarm(v.set(-600, 0, 300));
          },
          run: t => {
            glide(
              s,
              [-1500, 330, 1300],
              [-1250, 260, 1000],
              [-700, 130, 300],
              [-500, 260, 0],
              52,
            )(t);
            fade(s, 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 11,
          say: 'va_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1.1;
            me.teleport(x - 0.8, z + 4, 0);
            you.teleport(x + 0.7, z + 4, 0);
            prof = s.extra('ped_tweed_m', x, z + 6.1, Math.PI, 'prof');
            prof.clip = 'Talk';
            for (let i = 0; i < 10; i++) {
              const e = s.extra(
                CROWD[i % 8]!,
                x - 7 + (i % 5) * 3.4,
                z + 10 + Math.floor(i / 5) * 2.4,
                Math.PI + ((i % 3) - 1) * 0.3,
              );
              e.clip = i % 3 ? 'Look' : 'Talk';
            }
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, prof.npc, 2.7 - t * 0.4, 0.55, 1.55, 40)(t),
        },
        talk('va_3', () => you, 4, -0.5),
        talk('va_4', () => prof.npc, 8, -0.5),
        talk('va_5', () => me, 3.6, 0.5),
        {
          s: 5,
          card: ['Athens again', 'One last delivery.'],
          begin: () => {
            prof.clip = 'Idle';
          },
          run: t => {
            const y = me.pos.y;
            s.look(
              v.set(x + 5 - t, y + 1.3, z + 0.4),
              w.set(x, y + 2.6 + t * 2, z + 6),
              56,
            );
            fade(s, smoothstep(0.9, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(x, z + 4, 0);
        g.callVehicle('van');
      },
    };
  },
  /** Up through the clouds, out past the Moon, and then all of it at once. */
  lightspeed(s) {
    const g = s.game,
      sp = s.space,
      {jet, gear, fire} = flyer(s),
      rush = streaks(),
      flash = new THREE.Mesh(
        new THREE.SphereGeometry(1, 24, 16),
        glow(new THREE.Color(4, 5, 8)),
      ),
      J = STRIP.jet,
      OUT = STRIP.yaw;
    const drop = () => {
      for (const o of [jet, rush.l, flash]) o.removeFromParent();
      jet.scale.setScalar(1);
    };
    const fly = (a: number, up: number, pitch: number) => {
      const [x, z] = onStrip(a, 0),
        [gx, gz] = onStrip(Math.max(-STRIP.half, Math.min(STRIP.half, a)), 0);
      jet.position.set(x, g.world.height(gx, gz) + up, z);
      jet.rotation.set(-pitch, OUT, 0, 'YXZ');
      fire.scale.set(1, 1, 1.4 + Math.random() * 0.4);
    };
    return {
      shots: [
        s.leave(1.1),
        {
          s: 7.5,
          say: 'vl_1',
          begin: () => {
            g.aliens.clear();
            g.squad.clear();
            g.combat.clear();
            g.air.clear();
            const old = g.vehicles.byTag('jet');
            if (old) g.vehicles.remove(old);
            for (const h of [g.player, g.partner]) h.rig.root.visible = false;
            s.haze(0.6);
            s.add(jet);
            if (gear) gear.visible = true;
            g.audio.play('missile', {vol: 1.1, rate: 0.6});
          },
          run: t => {
            const a = J + t * 70 + t ** 3 * 420,
              up = Math.max(0, t - 0.5) ** 2 * 260;
            if (gear) gear.visible = up < 5;
            fly(a, 0.02 + up, smoothstep(0.42, 0.95, t) * 0.7);
            const [x, z] = onStrip(J + 70, 24);
            s.look(
              v.set(x, g.world.height(x, z) + 1.7, z),
              w.copy(jet.position).setY(jet.position.y + 1),
              lerp(50, 34, t),
            );
            g.world.prewarmAt(v);
            fade(s, 1 - smoothstep(0, 0.1, t));
            g.fx.shake = 0.3;
          },
        },
        {
          s: 7,
          say: 'vl_2',
          begin: () => {
            s.setSpace(true);
            sp.daylight(new THREE.Vector3(0.75, 0.45, 0.6));
            sp.warmth.value = 0.6;
            jet.removeFromParent();
            jet.scale.setScalar(0.06);
            jet.rotation.set(0, 0, 0);
            if (gear) gear.visible = false;
            sp.scene.add(jet);
          },
          run: t => {
            const k = ease(t);
            jet.position.set(0, lerp(6, 11, k), lerp(112, 168, k));
            jet.rotation.z = Math.sin(t * 4) * 0.2;
            fire.scale.set(1, 1, 1.5 + Math.random() * 0.3);
            s.look(
              v.set(
                1.6 - k * 3,
                jet.position.y + 0.5,
                jet.position.z + 2.6 + k * 0.6,
              ),
              w.copy(jet.position).add(new THREE.Vector3(0, 0.05, 0)),
              46,
            );
          },
        },
        {
          s: 3,
          begin: () => {
            sp.scene.add(rush.l);
            g.audio.play('overdrive', {rate: 0.55, vol: 1.2});
          },
          run: (t, dt) => {
            const k = t ** 4;
            jet.position.set(0, 11, 168 + k * 60);
            rush.l.position.set(0, 11, 168);
            rush.run(1 + k * 260, 20 + k * 1600, dt);
            fire.scale.set(1 + k, 1 + k, 2 + k * 14);
            s.look(
              v.set(0.25, 11.5, 166.4 - k * 1.2),
              w.set(0, 11.1, 190),
              lerp(50, 96, k),
            );
            g.fx.shake = k;
            g.renderer.set('veil', smoothstep(0.9, 1, t));
          },
        },
        {
          s: 9,
          say: 'vl_3',
          card: ['Four light years', 'Delivery between nine and five.'],
          begin: () => {
            jet.scale.setScalar(0.06);
          },
          run: (t, dt) => {
            jet.position.set(
              Math.sin(t * 9) * 0.05,
              5000 + Math.cos(t * 7) * 0.04,
              0,
            );
            rush.l.position.set(0, 5000, 0);
            rush.run(170, 1900, dt);
            jet.rotation.set(0, 0, Math.sin(t * 3) * 0.35);
            fire.scale.set(1.4, 1.4, 9 + Math.random() * 3);
            const a = lerp(0.3, 2.5, ease(t));
            s.look(
              v.set(Math.sin(a) * 1.7, 5000.45, -Math.cos(a) * 1.9),
              w.set(0, 5000.06, 0.4),
              62,
            );
            g.fx.shake = 0.12;
            g.renderer.set('veil', Math.max(1 - t * 9, smoothstep(0.93, 1, t)));
          },
        },
      ],
      end: () => {
        drop();
        for (const h of [g.player, g.partner]) h.rig.root.visible = true;
        g.renderer.set('veil', 0);
        g.fx.shake = 0;
      },
    };
  },
  /** The last ship of the fleet, what it had been standing in front of, and what still guards that. */
  touchdown(s) {
    const g = s.game,
      {jet, fire} = flyer(s),
      nova = new THREE.Mesh(
        new THREE.SphereGeometry(1, 40, 24),
        glow(new THREE.Color(5, 3.2, 2)),
      ),
      wave = new THREE.Mesh(
        new THREE.RingGeometry(0.82, 1, 72).rotateX(-Math.PI / 2),
        glow(new THREE.Color(2.5, 1.6, 5)),
      ),
      heat = new THREE.Group(),
      shells = Array.from({length: 7}, (_, i) => {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(1, 32, 20).scale(
            5.4 - i * 0.55,
            2.6 - i * 0.24,
            9.5 - i * 0.7,
          ),
          glow(new THREE.Color(1, 0.34 + i * 0.05, 0.12), 0),
        );
        heat.add(m);
        return m;
      }),
      bolts = Array.from(
        {length: 6},
        () =>
          new THREE.Mesh(
            new THREE.CapsuleGeometry(0.5, 9, 4, 10),
            glow(new THREE.Color(3.4, 0.7, 4.5)),
          ),
      );
    let next = 0;
    const cruise = (x: number, y: number, z: number, pitch = 0, bank = 0) => {
      jet.position.set(x, y, z);
      jet.rotation.set(pitch, Math.PI, bank, 'YXZ');
      fire.scale.set(0.9, 1, 0.8 + Math.random() * 0.15);
    };
    return {
      shots: [
        {
          s: 11,
          say: 'vt_1',
          begin: () => {
            g.air.clear();
            g.combat.clear();
            const j = g.vehicles.byTag('jet');
            if (j) g.vehicles.remove(j);
            for (const h of [g.player, g.partner]) h.rig.root.visible = false;
            s.ship.visible = true;
            s.add(nova, wave);
            nova.position.set(SHIP.x, SHIP.y, SHIP.z);
            wave.position.copy(nova.position);
          },
          run: (t, dt) => {
            const k = smoothstep(0, 1, (t - 0.55) / 0.45);
            if ((next -= dt) < 0 && dt && t < 0.75) {
              next = 0.12;
              const a = Math.random() * 6.283,
                r = Math.sqrt(Math.random()) * SHIP.r * 0.9;
              g.fx.explosion(
                new THREE.Vector3(
                  SHIP.x + Math.sin(a) * r,
                  s.ship.position.y + (Math.random() - 0.4) * 120,
                  SHIP.z + Math.cos(a) * r,
                ),
                170 + Math.random() * 260 * t,
                Math.random() < 0.3,
              );
            }
            s.ship.rotation.z = t * 0.22;
            s.ship.position.y = SHIP.y - t * t * 260;
            if (t > 0.72) s.ship.visible = false;
            nova.visible = wave.visible = t > 0.55;
            nova.material.opacity = (1 - k) ** 1.4;
            wave.material.opacity = (1 - k) * 0.9;
            nova.scale.setScalar(300 + k * 3400);
            wave.scale.setScalar(600 + k * 9000);
            const a = 0.35 + t * 0.14;
            s.look(
              v.set(
                SHIP.x + Math.sin(a) * 4700,
                SHIP.y + 900,
                SHIP.z + Math.cos(a) * 4700,
              ),
              w.set(SHIP.x, SHIP.y - 100, SHIP.z),
              52,
            );
            fade(s, 1 - smoothstep(0, 0.06, t));
          },
        },
        {
          s: 8.5,
          say: 'vt_2',
          begin: () => {
            nova.removeFromParent();
            wave.removeFromParent();
            s.ship.visible = false;
            s.add(jet);
          },
          run: t => {
            const z = -1500 - t * 2600;
            cruise(-1800, 1200, z, 0, Math.sin(t * 3) * 0.12);
            s.look(
              v.set(-1784 + t * 6, 1206, z + 26 - t * 4),
              w.set(-2300, 1080, z - 700),
              52,
            );
          },
        },
        {
          s: 4.5,
          say: 'vt_3',
          begin: () => {
            s.add(heat);
            g.audio.play('missile', {vol: 1.2, rate: 0.4});
          },
          run: t => {
            const z = -5200 - t * 4200,
              y = 900 - t * 900;
            cruise(-3600, y, z, 0.35, 0);
            heat.position.set(-3600, y - 0.4, z - 3);
            for (const m of shells)
              m.material.opacity = smoothstep(0.1, 0.9, t) * 0.13;
            s.look(
              v.set(-3587, y + 7, z + 21),
              w.set(-3700, y - 40, z - 120),
              58,
            );
            g.fx.shake = t * 0.8;
          },
        },
        {
          s: 4,
          say: 'vt_4',
          begin: () => {
            heat.removeFromParent();
            s.add(...bolts);
            g.audio.play('alien_call', {vol: 1});
          },
          run: t => {
            cruise(-3600, 900, -9400 - t * 900, 0.3, Math.sin(t * 9) * 0.5);
            bolts.forEach((b, i) => {
              const k = Math.min(1, t * 1.25 + i * 0.03),
                a = i * 1.3;
              b.position
                .copy(jet.position)
                .add(
                  w.set(
                    Math.sin(a) * 50 * (1 - k),
                    -150 * (1 - k),
                    -420 * (1 - k) + 4,
                  ),
                );
              b.lookAt(jet.position);
              b.rotateX(Math.PI / 2);
              b.visible = t < 0.78 || i > 1;
            });
            s.look(
              v.set(-3580, 912, jet.position.z + 24),
              w.copy(jet.position).add(new THREE.Vector3(-6, -14, -26)),
              60,
            );
            g.fx.shake = 0.3 + t * 0.5;
          },
        },
        {
          s: 4,
          say: 'vt_5',
          begin: () => {
            for (const b of bolts) b.removeFromParent();
            fire.visible = false;
            next = 0;
            g.audio.play('explosion', {vol: 1.4, rate: 0.6});
          },
          run: (t, dt) => {
            cruise(
              -3600,
              900 - t * t * 160,
              -10400 - t * 620,
              0.25 + t * 0.6,
              t * 5,
            );
            if ((next -= dt) < 0 && dt) {
              next = 0.1;
              g.fx.explosion(
                jet.position
                  .clone()
                  .add(
                    new THREE.Vector3(
                      (Math.random() - 0.5) * 8,
                      Math.random() * 3,
                      6 + Math.random() * 8,
                    ),
                  ),
                7 + Math.random() * 12,
                Math.random() < 0.4,
              );
              g.audio.play('explosion', {vol: 0.6, gap: 0.25});
            }
            s.look(
              v.set(-3576 + t * 6, jet.position.y + 10, jet.position.z + 22),
              jet.position,
              56,
            );
            g.fx.shake = 0.9;
            g.renderer.set('veil', smoothstep(0.8, 0.96, t));
          },
        },
        {
          s: 4.5,
          card: ['Their world', 'No jet. No phone. One parcel.'],
          begin: () => {
            fade(s, 1);
          },
          run: () => {
            g.renderer.set('veil', 0);
            fade(s, 1);
          },
        },
      ],
      end: () => {
        for (const o of [jet, nova, wave, heat, ...bolts]) o.removeFromParent();
        fire.visible = true;
        jet.rotation.set(0, 0, 0);
        s.ship.rotation.z = 0;
        s.ship.position.y = SHIP.y;
        for (const h of [g.player, g.partner]) h.rig.root.visible = true;
        g.flags.add('shipdown');
        g.fx.shake = 0;
      },
    };
  },
  /** A quay, two suns, and somebody who has been waiting without knowing for whom. */
  strangers(s) {
    const g = s.game,
      [x, z] = LANDING,
      box = s.prop('van', x + 9, z - 9),
      chute = g.assets.model('chute');
    let who: Folk;
    livery(box);
    box.visible = false;
    chute.scale.setScalar(1.9);
    box.add(chute);
    return {
      shots: [
        {
          s: 10.5,
          say: 'qo_1',
          begin: () => {
            s.haze(0.4);
            g.world.sky.hour = 10;
            g.world.prewarm(v.set(0, 0, 500));
          },
          run: t => {
            glide(
              s,
              [820, 210, 1750],
              [560, 150, 1480],
              [-60, 40, 380],
              [-120, 55, 260],
              52,
            )(t);
            fade(s, 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 10.5,
          say: 'qo_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x, z, Math.PI);
            who = folk(s, [
              [x + 0.4, z - 4.2, 0, 0.88],
              [x + 3.6, z - 6, -0.3],
              [x - 3.2, z - 6.4, 0.3],
              [x - 5.6, z - 7.8, 0.4],
            ]);
          },
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 4.4 - t * 0.7, 0.45, 38);
          },
        },
        {
          s: 4,
          say: 'qo_3',
          run: (t, dt) => {
            who.live(dt);
            portrait(s, g.player, 2.5, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 9,
          say: 'qo_4',
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 3.4, -0.4 - t * 0.1, 36);
          },
        },
        {
          s: 6,
          say: 'qa_van',
          begin: () => {
            box.visible = true;
            g.audio.play('throw', {rate: 0.4});
          },
          run: (t, dt) => {
            who.live(dt);
            const down = Math.max(0, 1 - t * 1.25),
              y = g.world.height(x + 9, z - 9);
            box.position.set(x + 9, y + down * 26, z - 9);
            box.rotation.set(
              Math.sin(t * 7) * 0.12 * down,
              1 + t * 0.7 * down,
              Math.cos(t * 6) * 0.1 * down,
            );
            chute.visible = down > 0;
            if (down === 0 && t - dt / 6 < 0.8) {
              g.fx.dust(new THREE.Vector3(x + 9, y + 0.3, z - 9));
              g.audio.play('crash', {vol: 0.5, rate: 0.7, gap: 1});
            }
            s.look(
              v.set(x - 3, y + 1.7, z + 3),
              w.set(x + 7, y + 2 + down * 22, z - 8),
              58,
            );
          },
        },
        pair(s, [x, z], Math.PI, [
          'Their harbour',
          'Nobody here has ever had a parcel.',
        ]),
      ],
      end: () => {
        g.placeCouple(x, z, Math.PI);
        g.callVehicle('van');
      },
    };
  },
  /** One light, and then all of them. */
  lanterns(s) {
    const g = s.game,
      [x, z] = LAMPYARD,
      spots: [number, number, number][] = [];
    for (let i = 0; i < 260; i++) {
      const a = -1.6 + (((i * 97) % 260) / 260) * 3.2,
        r = 470 + ((i * 53) % 260) * 1.5,
        px = Math.sin(a) * r,
        pz = 900 - Math.cos(a) * r;
      spots.push([
        px,
        Math.max(1, g.world.collision.top(px, pz, 200)) + 1.6,
        pz,
      ]);
    }
    let on: (t: number) => void, who: Folk;
    return {
      shots: [
        {
          s: 11.5,
          say: 'ql_1',
          begin: () => {
            s.haze(0.3);
            g.aliens.clear();
            g.squad.clear();
            g.world.sky.hour = 20.6;
            g.world.sky.fill = 0.6;
            g.world.prewarm(v.set(0, 0, 500));
            on = lanterns(s, spots, 6);
          },
          run: t => {
            on(t);
            glide(
              s,
              [120, 120, 1650],
              [-60, 190, 1720],
              [0, 40, 420],
              [0, 60, 380],
              60,
            )(t);
            fade(s, 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 7.5,
          say: 'ql_2',
          begin: () => {
            s.haze(0.6);
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x, z, 0.4);
            who = folk(s, [
              [x + 2.6, z + 1.8, -1.2, 0.88],
              ...rows(x - 1, z - 3.6, 8, 4, 0.4),
            ]);
            const l = new THREE.PointLight(0xffa050, 60, 24);
            l.position.set(x + 1, g.world.height(x, z) + 2.4, z + 3);
            s.add(l);
          },
          run: (t, dt) => {
            on(1);
            who.live(dt);
            face(s, who.l[0]!, 4.2 - t * 0.4, 0.5, 38);
            fade(s, smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        g.world.sky.hour = 10;
        g.placeCouple(x, z, 0);
        g.callVehicle('van');
      },
    };
  },
  /** They want to row out. */
  boats(s) {
    const g = s.game,
      [x, z] = RINGROAD;
    let who: Folk;
    return {
      shots: [
        {
          s: 10,
          say: 'qt_1',
          begin: () => {
            s.haze(0.5);
            g.aliens.clear();
            g.squad.clear();
            g.world.sky.hour = 18.7;
            g.world.sky.fill = 1.1;
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x, z, 0);
            who = folk(s, [
              [x, z + 3.6, Math.PI, 0.88],
              ...rows(x, z + 7.5, 15, 5, Math.PI),
            ]);
          },
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 4.6 - t, 0.5 - t * 0.2, 42);
            fade(s, 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 5,
          say: 'qt_2',
          run: (t, dt) => {
            who.live(dt);
            portrait(s, g.player, 2.5, -0.5, 1.55, 36)(t);
          },
        },
        {
          s: 5,
          card: [
            'The towers are blind',
            'Tonight the harbour sleeps badly, in peace.',
          ],
          begin: () => {
            s.haze(0.3);
            g.world.prewarm(v.set(0, 0, 400));
          },
          run: (t, dt) => {
            who.live(dt);
            glide(
              s,
              [-700, 90, 900],
              [-640, 130, 960],
              [-200, 60, 300],
              [-120, 170, 200],
              56,
            )(t);
            fade(s, smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        g.world.sky.hour = 12;
        g.placeCouple(x, z, 0);
        g.callVehicle('van');
      },
    };
  },
  /** Two more crates in the evening's catch. */
  catch(s) {
    const g = s.game,
      [x, z] = RINGROAD,
      wood = new THREE.MeshStandardMaterial({color: 0x7a5a3c, roughness: 0.95}),
      tray = new THREE.Group(),
      disc = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6, 4.2, 0.35, 40),
        new THREE.MeshStandardMaterial({
          color: 0x3a3048,
          metalness: 0.6,
          roughness: 0.4,
        }),
      ),
      rim = new THREE.Mesh(
        new THREE.TorusGeometry(4.6, 0.12, 8, 48).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 0.6, 2.6)}),
      );
    let who: Folk;
    tray.add(disc, rim);
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.1), wood),
        a = i * 0.9;
      c.position.set(
        Math.sin(a) * (i % 3 ? 2.6 : 1),
        0.75 + (i > 6 ? 1.1 : 0),
        Math.cos(a) * (i % 3 ? 2.6 : 1),
      );
      c.rotation.y = a * 1.7;
      tray.add(c);
    }
    return {
      shots: [
        {
          s: 9.5,
          say: 'qc_how',
          begin: () => {
            s.haze(0.6);
            g.aliens.clear();
            g.squad.clear();
            g.combat.clear();
            g.world.sky.hour = 18.4;
            g.world.sky.fill = 1.1;
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x, z, 0);
            who = folk(s, [
              [x + 0.4, z + 3.7, Math.PI, 0.88],
              [x - 2.6, z + 4.6, 2.7],
            ]);
            s.add(tray);
            tray.position.set(
              x + 9,
              g.world.height(x + 9, z + 12) + 0.2,
              z + 12,
            );
          },
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 4.2 - t * 0.6, 0.45, 40);
            fade(s, 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 4.5,
          say: 'qc_fish',
          run: (t, dt) => {
            who.live(dt);
            portrait(s, g.partner, 2.5, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 6.5,
          begin: () => {
            for (const h of [g.player, g.partner]) h.rig.root.visible = false;
            g.audio.play('mothership', {vol: 0.6});
          },
          run: (t, dt) => {
            who.live(dt);
            const y = g.world.height(x + 9, z + 12);
            tray.position.y = y + 0.2 + ease(t) * 120;
            tray.rotation.y = t * 0.8;
            s.look(
              v.set(x - 4, y + 1.8, z + 1),
              w.set(x + 9, y + 2 + ease(t) * 100, z + 12),
              60,
            );
            fade(s, smoothstep(0.84, 1, t));
          },
        },
      ],
      end: () => {
        for (const h of [g.player, g.partner]) h.rig.root.visible = true;
      },
    };
  },
  /** It has hung there for so long. Now it goes out to sea. */
  adrift(s) {
    const g = s.game,
      nova = new THREE.Mesh(
        new THREE.SphereGeometry(1, 40, 24),
        glow(new THREE.Color(5, 3.2, 2)),
      );
    let next = 0;
    const X = SHIP.x,
      Z = SHIP.z;
    return {
      shots: [
        {
          s: 11,
          say: 'qc_fall',
          begin: () => {
            g.aliens.clear();
            g.combat.clear();
            g.air.clear();
            g.deck.go(null);
            for (const h of [g.player, g.partner]) h.rig.root.visible = false;
            s.haze(0.3);
            g.world.sky.hour = 18.6;
            g.world.sky.fill = 1;
            s.beam.visible = false;
            s.ship.visible = true;
            s.add(nova);
            nova.visible = false;
            g.audio.play('mothership', {vol: 1});
          },
          run: (t, dt) => {
            const k = ease(t),
              z = Z + k * 2600,
              y = SHIP.y - k * k * (SHIP.y + 60);
            s.ship.position.set(X, y, z);
            s.ship.rotation.x = k * 0.3;
            if ((next -= dt) < 0 && dt && t < 0.92) {
              next = 0.12;
              const a = Math.random() * 6.283,
                r = Math.sqrt(Math.random()) * SHIP.r * 0.85;
              g.fx.explosion(
                new THREE.Vector3(
                  X + Math.sin(a) * r,
                  y + (Math.random() - 0.4) * 60,
                  z + Math.cos(a) * r,
                ),
                60 + Math.random() * 130,
                Math.random() < 0.3,
              );
              g.audio.play('explosion', {vol: 0.6, gap: 0.25, rate: 0.6});
            }
            const b = (t - 0.8) / 0.2;
            nova.visible = b > 0;
            nova.position.set(X, Math.max(0, y), z);
            nova.scale.setScalar(200 + Math.max(0, b) * 1500);
            nova.material.opacity = Math.max(0, 1 - b) ** 1.4;
            if (b > 0.4) s.ship.visible = false;
            s.look(
              v.set(-1700, 420, -500 + t * 200),
              w.set(X, Math.max(40, y * 0.8), Z + k * 2200),
              62,
            );
            g.world.prewarmAt(v);
            g.fx.shake = 0.3 + (b > 0 ? 0.6 * (1 - b) : 0);
            fade(
              s,
              Math.max(1 - smoothstep(0, 0.06, t), smoothstep(0.93, 1, t)),
            );
          },
        },
      ],
      end: () => {
        nova.removeFromParent();
        s.ship.visible = false;
        s.ship.rotation.x = 0;
        s.ship.position.set(X, SHIP.y, Z);
        g.fx.shake = 0;
        g.flags.add('shipdown');
        for (const h of [g.player, g.partner]) h.rig.root.visible = true;
      },
    };
  },
  /** What the children thought was weather. */
  weather(s) {
    const g = s.game,
      [x, z] = LANDING;
    let who: Folk;
    return {
      shots: [
        {
          s: 11,
          say: 'qw_1',
          begin: () => {
            s.haze(0.35);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = s.ship.visible = false;
            g.world.sky.hour = 16.4;
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x - 0.7, z, 0);
            who = folk(s, [
              [x + 3, z + 1.5, -1.9, 0.88],
              ...Array.from({length: 14}, (_, i): Spot => [
                x - 9 + (i % 7) * 2.7,
                z - 3 - Math.floor(i / 7) * 2.6,
                0.2,
                0.5 + (i % 3) * 0.12,
              ]),
            ]);
          },
          run: (t, dt) => {
            who.live(dt);
            const y = g.world.height(x, z);
            s.look(
              v.set(x + 10 - t * 4, y + 1.2, z + 8),
              w.set(x - 1, y + 1.4 + t * 9, z - 5 - t * 12),
              58,
            );
            fade(s, 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 8,
          say: 'qw_2',
          begin: () => {
            s.haze(0.6);
          },
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 4 - t * 0.5, 0.4, 38);
          },
        },
        {
          s: 6.5,
          card: ['The harbour is free', 'The factory is next.'],
          begin: () => {
            s.haze(0.2);
          },
          run: (t, dt) => {
            who.live(dt);
            glide(
              s,
              [420, 60, 1250],
              [520, 140, 1420],
              [0, 60, 380],
              [0, 150, 200],
              56,
            )(t);
            fade(s, smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.flags.add('shipdown');
        s.beam.visible = s.ship.visible = false;
        s.ship.rotation.z = 0;
        g.world.sky.hour = 12;
        g.placeCouple(x, z, 0);
        g.callVehicle('van');
      },
    };
  },
  /** Where all of them came from. */
  belts(s) {
    const g = s.game,
      [x, z] = GATE;
    let who: Folk;
    return {
      shots: [
        {
          s: 12,
          say: 'zo_1',
          begin: () => {
            s.haze(0.35);
            g.world.sky.hour = 8;
            g.world.prewarm(v.set(0, 0, 300));
          },
          run: t => {
            glide(
              s,
              [760, 330, 1000],
              [420, 260, 760],
              [0, 90, 0],
              [0, 80, 0],
              56,
            )(t);
            fade(s, 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 8.5,
          say: 'zo_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(BELTS[0], 0, BELTS[1]));
            who = folk(s, rows(BELTS[0], BELTS[1], 24, 3, Math.PI / 2, 2.2));
            for (const a of who.l) a.clip = 'Walk';
          },
          run: (t, dt) => {
            for (const a of who.l) a.pos.x += dt * 0.9;
            who.live(dt);
            const y = g.world.height(...BELTS);
            s.look(
              v.set(BELTS[0] + 13, y + 1.7, BELTS[1] + 7 - t * 2),
              w.set(BELTS[0] - 2, y + 1.5, BELTS[1]),
              46,
            );
          },
        },
        {
          s: 4,
          say: 'zo_3',
          begin: () => {
            g.placeCouple(x, z, Math.PI);
            g.world.prewarm(g.player.pos);
          },
          run: t => portrait(s, g.partner, 2.5, 0.5, 1.55, 36)(t),
        },
        pair(s, [x, z], Math.PI, [
          'Their factory',
          'The shift is twenty hours.',
        ]),
      ],
      end: () => {
        g.placeCouple(x, z, Math.PI);
        g.callVehicle('van');
      },
    };
  },
  /** A sound nobody knew. */
  whistle(s) {
    const g = s.game,
      [x, z] = BELTS;
    let who: Folk;
    return {
      shots: [
        {
          s: 11.5,
          say: 'zw_1',
          begin: () => {
            s.haze(0.5);
            g.aliens.clear();
            g.squad.clear();
            g.world.sky.hour = 12;
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x, z, 0);
            who = folk(s, [
              [x + 1, z + 3.8, Math.PI, 1.06],
              ...rows(x, z + 8, 25, 5, Math.PI, 2.4),
            ]);
            g.audio.play('horn', {vol: 1, rate: 0.6});
          },
          run: (t, dt) => {
            who.live(dt);
            const y = g.world.height(x, z);
            s.look(
              v.set(x + 11 - t * 5, y + 4.6 - t * 2, z + 1),
              w.set(x, y + 1.6, z + 12),
              50,
            );
            fade(s, 1 - smoothstep(0, 0.08, t));
          },
        },
        {
          s: 4.5,
          say: 'zw_2',
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 3.8 - t * 0.4, 0.45, 38);
          },
        },
        {
          s: 6,
          say: 'zw_3',
          run: (t, dt) => {
            who.live(dt);
            portrait(s, g.partner, 2.5, -0.5, 1.55, 36)(t);
            fade(s, smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(x, z, 0);
        g.callVehicle('van');
      },
    };
  },
  /** The mark on the inside of the door. */
  boarding(s) {
    const g = s.game,
      [x, z] = SLIPWAY;
    let who: Folk;
    return {
      shots: [
        {
          s: 9.5,
          say: 'zg_1',
          begin: () => {
            s.haze(0.6);
            g.aliens.clear();
            g.squad.clear();
            g.world.sky.fill = 1.1;
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x, z, Math.PI);
            who = folk(s, [[x + 0.6, z - 3.8, 0, 1.06]]);
          },
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 3.9 - t * 0.6, 0.4, 38);
            fade(s, 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 6,
          say: 'zg_2',
          run: (t, dt) => {
            who.live(dt);
            portrait(s, g.player, 2.4, -0.45, 1.55, 35)(t);
          },
        },
        {
          s: 4.5,
          run: (t, dt) => {
            who.live(dt);
            const y = g.world.height(0, 0);
            s.look(
              v.set(60 - t * 30, y + 5 + t * 10, 190 - t * 90),
              w.set(0, y + 104, 0),
              66,
            );
            fade(s, smoothstep(0.8, 1, t));
          },
        },
      ],
    };
  },
  /** It falls before it has ever flown. */
  scrap(s) {
    const g = s.game,
      y = g.world.height(0, 0),
      [x, z] = [0, 470];
    let next = 0,
      who: Folk;
    return {
      shots: [
        {
          s: 11,
          say: 'zs_1',
          begin: () => {
            g.aliens.clear();
            g.combat.clear();
            s.haze(0.35);
            g.world.sky.hour = 17.6;
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(0, 0, 300));
            slipway.show(true);
            g.audio.play('explosion', {vol: 1.5, rate: 0.35});
          },
          run: (t, dt) => {
            const k = smoothstep(0.1, 0.7, t);
            slipway.sink(k);
            if ((next -= dt) < 0 && dt && t < 0.8) {
              next = 0.1;
              const a = Math.random() * 6.283,
                r = Math.random() * 230;
              g.fx.explosion(
                new THREE.Vector3(
                  Math.sin(a) * r,
                  y + 90 * (1 - k) + 8,
                  Math.cos(a) * r,
                ),
                40 + Math.random() * 70,
                Math.random() < 0.3,
              );
              g.audio.play('explosion', {vol: 0.6, gap: 0.25, rate: 0.6});
            }
            if (t > 0.85) slipway.show(false);
            g.fx.shake = Math.max(0, 0.8 - t);
            glide(
              s,
              [620, y + 210, 620],
              [520, y + 260, 720],
              [0, y + 70, 0],
              [0, y + 60, 0],
              56,
            )(t);
            fade(s, 1 - smoothstep(0, 0.06, t));
          },
        },
        {
          s: 5,
          say: 'zs_2',
          begin: () => {
            slipway.show(false);
            s.haze(0.6);
            g.placeCouple(x, z, 0);
            g.world.prewarm(g.player.pos);
            who = folk(s, [
              [x + 0.7, z + 3.8, Math.PI, 1.06],
              [x - 2.4, z + 4, 2.8],
              ...rows(x, z + 8, 15, 5, Math.PI),
            ]);
          },
          run: (_t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 3.8, 0.4, 38);
          },
        },
        {
          s: 7.5,
          say: 'zs_3',
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[1]!, 3.9 - t * 0.4, -0.35, 38);
          },
        },
        {
          s: 6.5,
          card: ['The factory is silent', 'The capital is next.'],
          begin: () => {
            s.haze(0.2);
          },
          run: (t, dt) => {
            who.live(dt);
            glide(
              s,
              [500, 200, 1200],
              [560, 300, 1300],
              [0, 90, 200],
              [0, 220, 0],
              58,
            )(t);
            fade(s, smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        slipway.show(false);
        g.fx.shake = 0;
        g.world.sky.hour = 12;
        g.placeCouple(x, z, 0);
        g.callVehicle('van');
      },
    };
  },
  /** A queue with houses round it. */
  rings(s) {
    const g = s.game,
      [x, z] = WAITING;
    let who: Folk;
    return {
      shots: [
        {
          s: 13.5,
          say: 'oo_1',
          begin: () => {
            s.haze(0.3);
            g.world.sky.hour = 9;
            g.world.prewarm(v.set(0, 0, 300));
          },
          run: t => {
            glide(
              s,
              [-900, 520, 1700],
              [-380, 330, 900],
              [0, 60, 100],
              [0, 130, 0],
              52,
            )(t);
            fade(s, 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 7,
          say: 'oo_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x, z, Math.PI);
            who = folk(s, [
              [x + 2.6, z + 1.4, -2.4, 1.05],
              ...rows(x - 4, z - 4, 26, 1, 0, 1.7).map(([a, b]): Spot => [
                a,
                b,
                Math.PI,
              ]),
            ]);
          },
          run: (t, dt) => {
            who.live(dt);
            const y = g.world.height(x, z - 10);
            s.look(
              v.set(x - 0.5 - t, y + 1.8, z + 1 - t * 4),
              w.set(x - 4, y + 1.5, z - 20),
              48,
            );
          },
        },
        {
          s: 5,
          say: 'oo_3',
          run: (t, dt) => {
            who.live(dt);
            portrait(s, g.partner, 2.5, 0.5, 1.55, 36)(t);
          },
        },
        pair(s, [x, z], Math.PI, ['Their capital', 'Please wait here.']),
      ],
      end: () => {
        g.placeCouple(x, z, Math.PI);
        g.callVehicle('van');
      },
    };
  },
  /** For the first time, nobody tells them anything. */
  unspoken(s) {
    const g = s.game,
      [x, z] = FOOT;
    let who: Folk;
    return {
      shots: [
        {
          s: 11.5,
          say: 'oh_1',
          begin: () => {
            s.haze(0.5);
            g.aliens.clear();
            g.squad.clear();
            g.world.sky.hour = 17;
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(OFFICE[0], 0, OFFICE[1]));
            who = folk(s, rows(OFFICE[0], OFFICE[1], 20, 5, 0.6));
            who.l.forEach((a, i) => {
              if (i % 2) a.yaw += Math.PI / 2;
              else a.yaw -= Math.PI / 2;
            });
          },
          run: (t, dt) => {
            who.live(dt);
            const y = g.world.height(...OFFICE);
            s.look(
              v.set(OFFICE[0] + 9 - t * 3, y + 2.2, OFFICE[1] + 8),
              w.set(OFFICE[0] - 1, y + 1.4, OFFICE[1] - 3),
              46,
            );
            fade(s, 1 - smoothstep(0, 0.08, t));
          },
        },
        {
          s: 8.5,
          say: 'oh_2',
          begin: () => {
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x, z, 0);
            who = folk(s, [
              [x, z + 3.7, Math.PI, 1.05],
              ...rows(x, z + 8, 24, 6, Math.PI),
            ]);
          },
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 4.2 - t * 0.6, 0.4, 38);
            fade(s, smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        g.world.sky.hour = 12;
        g.placeCouple(x, z, 0);
        g.callVehicle('van');
      },
    };
  },
  /** A delivery. */
  signature(s) {
    const g = s.game,
      [x, z] = HALL,
      me = g.player,
      you = g.partner,
      y = () => g.world.height(x, 6) + 1;
    let old: Folk, who: Folk, box: THREE.Object3D;
    const seat = () => old.l[0]!,
      him =
        (far: number, side: number, fov = 36) =>
        (t: number, dt: number) => {
          who.live(dt);
          old.live(dt);
          seat().pos.y = y();
          const a = seat(),
            q = a.yaw + side;
          s.look(
            v.set(
              a.pos.x + Math.sin(q) * (far - t * 0.4),
              a.pos.y + 1.5,
              a.pos.z + Math.cos(q) * (far - t * 0.4),
            ),
            w.set(a.pos.x, a.pos.y + 1.35, a.pos.z),
            fov,
          );
        },
      us =
        (h: {pos: THREE.Vector3; yaw: number}, side: number) =>
        (t: number, dt: number) => {
          who.live(dt);
          old.live(dt);
          seat().pos.y = y();
          portrait(s, h, 2.4, side, 1.55, 36)(t);
        };
    return {
      shots: [
        {
          s: 10.5,
          say: 'os_1',
          begin: () => {
            s.haze(0.6);
            g.aliens.clear();
            g.squad.clear();
            g.world.sky.hour = 17.9;
            g.world.sky.fill = 1.5;
            g.world.prewarm(v.set(x, 0, z));
            for (const h of [me, you]) h.dress(false);
            me.teleport(x - 0.7, 14, Math.PI);
            you.teleport(x + 0.8, 14.4, Math.PI);
            old = folk(s, [[0, 6, 0, 0.84]]);
            who = folk(s, rows(x, 24, 30, 6, Math.PI));
            box = s.prop('parcel', x - 0.1, 12.2);
            const l = new THREE.PointLight(0xffd0a0, 90, 40);
            l.position.set(3, y() + 7, 14);
            s.add(l);
          },
          run: (t, dt) => {
            who.live(dt);
            old.live(dt);
            seat().pos.y = y();
            s.look(
              v.set(7 - t * 3, y() + 2.6, 23 - t * 7),
              w.set(0, y() + 1.6 + (1 - t) * 6, 4),
              54,
            );
            fade(s, 1 - smoothstep(0, 0.1, t));
          },
        },
        {s: 4.5, say: 'os_2', run: us(me, 0.5)},
        {s: 11, say: 'os_3', run: him(4, 0.4)},
        {s: 2.4, say: 'os_4', run: us(me, -0.45)},
        {s: 11, say: 'os_5', run: us(you, 0.5)},
        {s: 8, say: 'os_6', run: him(3.4, -0.35, 34)},
        {
          s: 7,
          say: 'os_7',
          run: (t, dt) => {
            who.live(dt);
            old.live(dt);
            seat().pos.y = y();
            const p = box.position;
            s.look(
              v.set(p.x + 2.2 - t, p.y + 1.7, p.z + 1.7),
              w.set(p.x, p.y + 0.35, p.z - 0.6),
              44,
            );
          },
        },
        {
          s: 9.5,
          say: 'os_8',
          begin: () => {
            s.haze(0.35);
          },
          run: (t, dt) => {
            who.live(dt);
            old.live(dt);
            glide(
              s,
              [26, y() + 8, 60],
              [90, y() + 60, 190],
              [0, y() + 4, 8],
              [0, y() + 60, 0],
              52,
            )(t);
            fade(s, smoothstep(0.9, 1, t));
          },
        },
        {
          s: 5,
          card: ['Delivered', 'Four light years. One signature.'],
          run: () => fade(s, 1),
        },
      ],
      end: () => {
        g.flags.add('shipdown');
        for (const h of [me, you]) h.dress(true);
        g.placeCouple(x, z, 0);
      },
    };
  },
  /** One for their sky, and one for the road between the worlds. */
  gifts(s) {
    const g = s.game,
      [x, z] = FOOT,
      small = g.assets.model('flyer'),
      round = g.assets.model('saucer'),
      lamps = new THREE.Group(),
      y = g.world.height(x, z);
    let who: Folk;
    round.scale.multiplyScalar(1.5);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283,
        l = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.2, 1),
          new THREE.MeshBasicMaterial({color: new THREE.Color(3.4, 1.7, 0.6)}),
        );
      l.position.set(Math.sin(a) * 8.6, 1.8, Math.cos(a) * 8.6);
      lamps.add(l);
    }
    const RX = x + 15,
      RZ = z + 17;
    return {
      shots: [
        {
          s: 9,
          say: 'og_1',
          begin: () => {
            s.haze(0.6);
            g.aliens.clear();
            g.squad.clear();
            g.world.sky.hour = 9;
            g.world.sky.fill = 1.2;
            g.world.prewarm(v.set(x, 0, z));
            g.placeCouple(x, z, 0);
            for (const o of [...g.vehicles.list])
              if (Math.hypot(o.s.x - x, o.s.z - z) < 45) g.vehicles.remove(o);
            s.add(small, round, lamps);
            small.position.set(
              x - 13,
              g.world.height(x - 13, z + 17) + 0.3,
              z + 17,
            );
            small.rotation.y = 2.4;
            round.position.set(RX, g.world.height(RX, RZ) + 1, RZ);
            lamps.position.copy(round.position);
            who = folk(s, [
              [x + 0.8, z + 3.8, Math.PI, 1.06],
              [x - 2.2, z + 4, 2.8],
              ...rows(x, z + 27, 24, 8, Math.PI),
            ]);
          },
          run: (t, dt) => {
            who.live(dt);
            lamps.rotation.y += dt * 0.3;
            s.look(
              v.set(x + 3 - t * 5, y + 3.4 - t * 0.6, z - 9 + t * 1.5),
              w.set(x, y + 1.8, z + 14),
              64,
            );
            fade(s, 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 8.5,
          say: 'og_2',
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[1]!, 3.8 - t * 0.4, -0.4, 38);
          },
        },
        {
          s: 2.8,
          say: 'og_3',
          run: (t, dt) => {
            who.live(dt);
            portrait(s, g.partner, 2.4, 0.45, 1.55, 36)(t);
          },
        },
        {
          s: 3,
          say: 'og_4',
          run: (_t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 3.4, 0.4, 36);
          },
        },
        {
          s: 9.5,
          say: 'og_5',
          card: [
            'Two presents',
            'One for this sky, one for the road between the worlds.',
          ],
          begin: () => {
            for (const h of [g.player, g.partner]) h.rig.root.visible = false;
            g.audio.play('mothership', {vol: 0.6, rate: 1.6});
          },
          run: (t, dt) => {
            who.live(dt);
            const up = smoothstep(0.1, 1, t) ** 2 * 260;
            round.position.y = lamps.position.y =
              g.world.height(RX, RZ) + 1 + up;
            round.rotation.y += dt * (0.4 + t * 5);
            lamps.rotation.y = round.rotation.y;
            s.look(
              v.set(x - 9, y + 2, z + 2),
              w.set(RX, y + 3 + up * 0.92, RZ),
              60,
            );
          },
        },
        {
          s: 2.6,
          say: 'og_6',
          begin: () => {
            g.audio.play('overdrive', {rate: 0.55, vol: 1.1});
          },
          run: t => {
            round.position.y = lamps.position.y = y + 260 + t ** 3 * 5000;
            s.look(
              v.set(x - 9, y + 2, z + 2),
              w.set(RX, y + 260 + t ** 3 * 5000, RZ),
              44,
            );
            g.renderer.set('veil', smoothstep(0.55, 0.9, t));
            fade(s, smoothstep(0.9, 1, t));
          },
        },
      ],
      end: () => {
        for (const o of [small, round, lamps]) o.removeFromParent();
        round.scale.setScalar(1);
        g.renderer.set('veil', 0);
        for (const h of [g.player, g.partner]) h.rig.root.visible = true;
        g.placeCouple(x, z, 0);
      },
    };
  },
  /** The mirrors step aside. */
  sunrise(s) {
    const g = s.game,
      sp = s.space,
      star = sp.star,
      [x, z] = PARCEL,
      round = (a: number, r: number, up: number) =>
        v.set(
          star.at.x + Math.sin(a) * r,
          star.at.y + up,
          star.at.z - Math.cos(a) * r,
        ),
      home = new THREE.Vector3(0.62, 0.62, -0.48).normalize();
    let shine = 1;
    return {
      shots: [
        {
          s: 13,
          say: 'hs_1',
          begin: () => {
            s.setSpace(true);
            star.group.visible = true;
            star.build(1);
          },
          run: t => {
            star.build(1 - ease(t));
            s.look(
              round(0.5 + t * 0.4, 430 + t * 330, 60 + t * 40),
              star.at,
              44,
            );
            fade(s, 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 6,
          begin: () => {
            star.group.visible = false;
            sp.daylight(home);
          },
          run: t => {
            sp.warmth.value = 0.4 + 0.6 * smoothstep(0.1, 0.6, t);
            s.look(
              v
                .copy(home)
                .applyAxisAngle(w.set(0, 1, 0), 0.7)
                .multiplyScalar(262 - t * 16),
              w.set(0, 0, 0),
              44,
            );
            fade(s, smoothstep(0.85, 1, t));
          },
        },
        {
          s: 7,
          say: 'hs_3',
          begin: () => {
            s.setSpace(false);
            s.haze(0.35);
            g.flags.add('sunfree');
            g.world.sky.cageTarget = 0;
            g.world.sky.cage = 1;
            g.world.sky.hour = 7.4;
            shine = 1;
            g.world.prewarm(v.set(-600, 0, 300));
          },
          run: t => {
            shine = 1 - smoothstep(0.05, 0.6, t);
            g.world.sky.cage = shine;
            const d = g.world.sky.sunDir;
            s.look(
              v.set(-700 - d.x * 900, 330, 400 - d.z * 900),
              w.set(-700 + d.x * 500, 240 + t * 90, 400 + d.z * 500),
              56,
            );
            g.world.prewarmAt(v);
            fade(s, 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 5,
          say: 'hs_2',
          begin: () => {
            g.world.sky.cage = 0;
            s.haze(0.7);
            g.world.sky.fill = 0.6;
            g.placeCouple(x, z + 4, 1.4);
            g.world.prewarm(g.player.pos);
          },
          run: t => portrait(s, g.partner, 2.5, 0.5, 1.55, 36)(t),
        },
        {
          s: 5,
          card: ['Home', 'The sun is out.'],
          run: t => {
            const p = g.player.pos,
              d = g.world.sky.sunDir;
            s.look(
              v.set(p.x - d.x * 9 + 2, p.y + 1.3, p.z - d.z * 9),
              w.set(p.x + d.x * 6, p.y + 2.4 + t * 2.5, p.z + d.z * 6),
              56,
            );
            fade(s, smoothstep(0.9, 1, t));
          },
        },
      ],
      end: () => {
        g.flags.add('sunfree');
        g.world.sky.cage = g.world.sky.cageTarget = 0;
        g.world.sky.hour = 9;
        g.placeCouple(x, z + 4, 0);
        g.callVehicle('van');
      },
    };
  },
  /** Everybody. */
  party(s) {
    const g = s.game,
      [x, z] = PARTY,
      me = g.player,
      you = g.partner,
      y = g.world.height(x, z),
      sky = rockets(),
      tame = new Animal(g.assets, AnimalKind.Lion),
      cat = tame.rig.root,
      bulbs: [number, number, number][] = [];
    let who: Folk,
      prof: ReturnType<Scenes['extra']>,
      dora: ReturnType<Scenes['extra']>,
      clock = 0,
      on: (t: number) => void;
    const guests: ReturnType<Scenes['extra']>[] = [];
    for (let k = 0; k < 4; k++)
      for (let i = 0; i <= 16; i++) {
        const a = i / 16;
        bulbs.push([
          x - 16 + a * 32,
          y + 5.4 - Math.sin(a * Math.PI) * 1.5,
          z - 12 + k * 8,
        ]);
      }
    const live = (dt: number) => {
        clock += dt;
        who?.live(dt);
        tame.move(0, dt);
        sky.userData.tick(clock);
        for (const [i, a] of (who?.l ?? []).entries())
          a.yaw += Math.sin(clock * 1.6 + i) * dt * 0.7;
      },
      spin = (r: number) => {
        const a = clock * 0.8;
        me.teleport(x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI);
        you.teleport(x - Math.sin(a) * r, z - Math.cos(a) * r, a);
      };
    return {
      shots: [
        {
          s: 5,
          say: 'hp_1',
          begin: () => {
            s.haze(0.6);
            g.flags.add('sunfree');
            g.world.sky.cageTarget = 0;
            g.world.sky.invasionTarget = 0;
            g.world.sky.invasion = 0;
            g.world.sky.hour = 19.4;
            g.world.sky.fill = 1.3;
            g.world.sky.cage = 0;
            for (const o of [...g.vehicles.list])
              if (Math.hypot(o.s.x - x, o.s.z - z) < 30) g.vehicles.remove(o);
            g.world.prewarm(v.set(x, 0, z));
            sky.position.set(x - 60, y, z - 260);
            s.add(sky, cat);
            tame.held = false;
            cat.position.set(x + 9, g.world.height(x + 9, z - 5), z - 5);
            cat.rotation.y = -0.9;
            on = lanterns(s, bulbs, 0.16);
            on(1);
            for (const [a, b] of [
              [-8, -6],
              [8, 6],
              [-8, 7],
              [7, -8],
            ] as const) {
              const l = new THREE.PointLight(0xffb36a, 70, 26);
              l.position.set(x + a, y + 4.6, z + b);
              s.add(l);
            }
            dora = s.extra('ped_green_f', x - 3, z + 5, 2.6, 'dora');
            prof = s.extra('ped_tweed_m', x + 3.4, z + 4.6, -2.6, 'prof');
            dora.clip = 'Cheer';
            prof.clip = 'Idle';
            for (let i = 0; i < 26; i++) {
              const a = (i / 26) * 6.283 + 0.1,
                r = 8.4 + (i % 3) * 2.2,
                e = s.extra(
                  CROWD[i % 8]!,
                  x + Math.sin(a) * r,
                  z + Math.cos(a) * r,
                  a + Math.PI,
                );
              e.clip = i % 3 ? 'Cheer' : 'Talk';
              guests.push(e);
            }
            who = folk(
              s,
              Array.from({length: 11}, (_, i): Spot => {
                const a = (i / 11) * 6.283 + 0.35,
                  r = 7.2;
                return [x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI];
              }),
            );
            me.teleport(x - 0.7, z, 0.2);
            you.teleport(x + 0.7, z, -0.2);
          },
          run: (t, dt) => {
            live(dt);
            portrait(s, dora.npc, 3 - t * 0.4, 0.5, 1.6, 42)(t);
            fade(s, 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 9,
          say: 'hp_2',
          begin: () => {
            prof.clip = 'Talk';
          },
          run: (t, dt) => {
            live(dt);
            portrait(s, prof.npc, 2.9, -0.5, 1.6, 40)(t);
          },
        },
        {
          s: 5,
          begin: () => {
            prof.clip = 'Cheer';
          },
          run: (t, dt) => {
            live(dt);
            s.look(
              v.set(x + 5.4 - t, y + 1.5, z - 9.6),
              w.set(cat.position.x, cat.position.y + 0.9, cat.position.z),
              44,
            );
          },
        },
        {
          s: 9,
          say: 'hp_3',
          run: (t, dt) => {
            live(dt);
            face(s, who.l[5]!, 3.9 - t * 0.5, 0.25, 38);
          },
        },
        {
          s: 9.5,
          say: 'hc_1',
          run: (t, dt) => {
            live(dt);
            face(s, who.l[5]!, 3.6 - t * 0.7, -0.3, 34);
          },
        },
        {
          s: 9,
          say: 'hc_2',
          begin: () => {
            prof.clip = 'Talk';
          },
          run: (t, dt) => {
            live(dt);
            portrait(s, prof.npc, 2.7 - t * 0.3, 0.5, 1.6, 38)(t);
          },
        },
        {
          s: 3.6,
          say: 'hp_4',
          begin: () => {
            me.teleport(x - 0.7, z, 0.9);
            you.teleport(x + 0.7, z + 0.3, -0.9);
          },
          run: (t, dt) => {
            live(dt);
            portrait(s, you, 2.4, 0.4, 1.55, 36)(t);
          },
        },
        {
          s: 4.4,
          say: 'hp_5',
          run: (t, dt) => {
            live(dt);
            portrait(s, me, 2.3, -0.4, 1.55, 35)(t);
          },
        },
        {
          s: 13,
          say: 'hp_6',
          begin: () => {
            s.haze(0.35);
          },
          run: (t, dt) => {
            live(dt);
            spin(0.55);
            g.world.sky.hour = t < 0.6 ? 21 : 5.6 + (t - 0.6) * 3.4;
            g.world.sky.fill = 1.2;
            glide(
              s,
              [x + 9, y + 3, z + 13],
              [x + 60, y + 70, z + 150],
              [x, y + 1.4, z],
              [x - 80, y + 70, z - 500],
              52,
            )(t);
          },
        },
        {
          s: 7,
          card: ['Nyktomachia', 'The end. Express.'],
          begin: () => {
            g.world.sky.hour = 7;
          },
          run: (t, dt) => {
            live(dt);
            g.world.sky.hour = 7 + t * 0.6;
            const d = g.world.sky.sunDir;
            s.look(
              v.set(x + 60, y + 70 + t * 30, z + 150),
              w.set(x + 60 + d.x * 700, y + 130 + t * 60, z + 150 + d.z * 700),
              52,
            );
            fade(s, smoothstep(0.82, 1, t));
          },
        },
      ],
      end: () => {
        g.world.sky.hour = 9;
        g.placeCouple(x, z, 0);
        g.callVehicle('van');
      },
    };
  },
};
