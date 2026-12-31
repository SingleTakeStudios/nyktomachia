import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {Ally} from '../entities/ally.ts';
import {MIRRORS} from '../world/cairo/layout.ts';
import {SHIP} from '../world/mothership.ts';
import {
  BY_SPHINX,
  DUNE,
  PAWS,
  PLATEAU,
  PYRAMIDS_ROAD,
  ROOFTOP,
} from './missions.cairo.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [RX, RZ] = PYRAMIDS_ROAD,
  [LX, LZ] = ROOFTOP,
  [SX, SZ] = BY_SPHINX,
  [PX, PZ] = PAWS,
  [DX, DZ] = DUNE,
  [HX, HZ] = PLATEAU,
  CROWD = [
    'ped_hoodie_f',
    'ped_worker_m',
    'ped_tee_f',
    'ped_jacket_m',
    'ped_green_f',
    'ped_tee_m',
    'ped_suit_f',
    'ped_suit_m',
  ];
const halo = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const p = c.getContext('2d')!,
      g = p.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.08, '#eaf2ff');
    g.addColorStop(0.25, 'rgba(150,190,255,.35)');
    g.addColorStop(1, 'rgba(120,160,255,0)');
    p.fillStyle = g;
    p.fillRect(0, 0, 128, 128);
    p.fillStyle = 'rgba(230,240,255,.5)';
    p.fillRect(4, 63.2, 120, 1.6);
    p.fillRect(63.2, 4, 1.6, 120);
    return (t = new THREE.CanvasTexture(c));
  };
})();
/** A star that somebody knows by name: far away, in the direction of a point. */
const star = (s: Scenes, x: number, y: number, z: number, size: number) => {
  const o = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: halo(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      opacity: 0,
    }),
  );
  o.position.set(x, y, z);
  o.scale.setScalar(size);
  o.renderOrder = 6.5;
  s.add(o);
  return (k: number, t = 0) => {
    o.material.opacity = k * (0.86 + Math.sin(t * 7 + x) * 0.14);
    o.scale.setScalar(size * (0.4 + k * 0.6));
  };
};
const visitors = (
  s: Scenes,
  at: readonly (readonly [number, number, number])[],
) => {
  const g = s.game,
    l = at.map(([x, z, yaw], i) => {
      const a = new Ally(g.assets, 1 + (i % 3) * 0.05);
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
const face = (
  s: Scenes,
  a: Ally,
  d: number,
  side: number,
  up: number,
  fov: number,
) => {
  const q = a.yaw + side;
  s.look(
    v.set(a.pos.x + Math.sin(q) * d, a.pos.y + up, a.pos.z + Math.cos(q) * d),
    w.set(a.pos.x, a.pos.y + 1.55, a.pos.z),
    fov,
  );
};

/** What happens in Cairo. */
export const STARLIT: Record<
  'starless' | 'sirius' | 'riddle' | 'belt' | 'lance' | 'galaxy',
  (s: Scenes) => Cutscene
> = {
  /** The oldest map in the world, wiped clean. */
  starless(s) {
    const g = s.game;
    let lay: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 12,
          say: 'eo_1',
          begin: () => {
            s.haze(0.25);
            g.world.sky.hour = 20.6;
            g.world.sky.stars = 0.01;
            g.world.prewarm(v.set(-1700, 0, 1300));
          },
          run: t => {
            glide(
              s,
              [-2250, 130, 1850],
              [-2050, 150, 1950],
              [-1500, 90, 700],
              [-1420, 100, 700],
              48,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 9.5,
          say: 'eo_2',
          begin: () => {
            s.haze(0.5);
            g.world.sky.fill = 1.2;
            g.world.prewarm(v.set(-960, 0, 850));
          },
          run: t => {
            const y = g.world.height(-940, 850);
            s.look(
              v.set(-944 + t * 3, y + 3, 832),
              w.set(-981, y + 13 + t * 3, 856),
              52,
            );
          },
        },
        {
          s: 9.5,
          say: 'eo_3',
          begin: () => {
            g.world.prewarm(v.set(LX, 0, LZ));
            lay = s.extra('ped_suit_f', LX, LZ, 0.6, 'layla');
            lay.clip = 'Look';
          },
          run: t => portrait(s, lay.npc, 3.4 - t * 0.9, 0.4, 1.5, 42)(t),
        },
        {
          s: 5,
          card: ['Cairo', 'Please turn on a light. Any light.'],
          begin: () => {
            g.placeCouple(RX, RZ, 2.9);
            g.world.prewarm(g.player.pos);
          },
          run: t => {
            const p = g.player.pos,
              a = g.player.yaw - 0.8 - t * 0.25;
            s.look(
              v.set(
                p.x + Math.sin(a) * (7.5 - t * 1.5),
                p.y + 1.4,
                p.z + Math.cos(a) * (7.5 - t * 1.5),
              ),
              w.set(p.x + 0.9, p.y + 1.9, p.z + 0.3),
              50,
            );
            g.renderer.set('fade', smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(RX, RZ, 2.9);
        g.callVehicle('van');
      },
    };
  },
  /** One comes back. */
  sirius(s) {
    const g = s.game;
    let shine: ReturnType<typeof star>,
      lay: ReturnType<Scenes['extra']>,
      time = 0;
    return {
      shots: [
        {
          s: 9,
          say: 'es_1',
          begin: () => {
            s.haze(0.4);
            g.aliens.clear();
            g.world.sky.hour = 21;
            g.world.sky.fill = 1.2;
            g.world.prewarm(v.set(-960, 0, 850));
            shine = star(s, -3000, 690, 1120, 330);
          },
          run: (t, dt) => {
            time += dt;
            shine(smoothstep(0.35, 0.8, t), time);
            const y = g.world.height(-940, 850);
            s.look(
              v.set(-925, y + 2.4, 842 + t * 3),
              w.set(-990, y + 21 + t * 7, 856),
              54,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 10,
          say: 'es_2',
          begin: () => {
            g.placeCouple(SX, SZ, 0.6);
            lay = s.extra('ped_suit_f', SX + 2.2, SZ + 1.6, 3.8, 'layla');
            lay.clip = 'Talk';
            g.world.prewarm(g.player.pos);
          },
          run: (t, dt) => {
            time += dt;
            portrait(s, lay.npc, 2.6 - t * 0.4, 0.4, 1.5, 38)(t);
          },
        },
        {
          s: 5,
          say: 'es_3',
          begin: () => {
            lay.clip = 'Idle';
          },
          run: (t, dt) => {
            time += dt;
            portrait(s, g.partner, 2.5, -0.4, 1.55, 38)(t);
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(SX, SZ, 0.6);
      },
    };
  },
  /** Somebody who came for the map. */
  riddle(s) {
    const g = s.game,
      me = g.player,
      you = g.partner;
    let who: ReturnType<typeof visitors>, lay: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 9.5,
          say: 'er_1',
          begin: () => {
            s.haze(0.6);
            g.aliens.clear();
            g.world.sky.hour = 18.6;
            g.world.sky.fill = 1.2;
            me.teleport(PX + 3, PZ + 4, -1.6);
            you.teleport(PX + 3.4, PZ + 6, -1.6);
            lay = s.extra('ped_suit_f', PX + 3.6, PZ + 2, -1.6, 'layla');
            lay.clip = 'Look';
            who = visitors(s, [
              [PX - 4, PZ + 4.5, 1.55],
              [PX - 6.4, PZ + 6.6, 1.5],
              [PX - 6.2, PZ + 2.2, 1.6],
            ]);
            g.world.prewarm(me.pos);
          },
          run: (t, dt) => {
            who.live(dt);
            const y = g.world.height(PX, PZ);
            s.look(
              v.set(PX + 9 - t * 2, y + 2.2, PZ + 8),
              w.set(PX - 12, y + 5 + t * 2, PZ + 9),
              52,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 13,
          say: 'er_2',
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 4.4, 0.4 - t * 0.1, 1.7, 38);
          },
        },
        {
          s: 7.5,
          say: 'er_3',
          begin: () => {
            lay.clip = 'Talk';
          },
          run: (t, dt) => {
            who.live(dt);
            portrait(s, lay.npc, 2.5, -0.4, 1.5, 38)(t);
          },
        },
        {
          s: 11,
          say: 'er_4',
          begin: () => {
            lay.clip = 'Idle';
          },
          run: (t, dt) => {
            who.live(dt);
            face(s, who.l[0]!, 4, -0.45, 1.7, 36);
            g.renderer.set('fade', smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(PX + 3, PZ + 4, -1.6);
      },
    };
  },
  /** One over each. */
  belt(s) {
    const g = s.game;
    let three: ReturnType<typeof star>[] = [],
      time = 0;
    return {
      shots: [
        {
          s: 13,
          say: 'eb_1',
          begin: () => {
            s.haze(0.25);
            g.aliens.clear();
            g.world.sky.hour = 22;
            g.world.prewarm(v.set(-1700, 0, 1300));
            three = [
              star(s, -380, 640, -1500, 260),
              star(s, -800, 600, -1500, 260),
              star(s, -1190, 520, -1500, 200),
            ];
          },
          run: (t, dt) => {
            time += dt;
            three.forEach((q, i) =>
              q(smoothstep(0.18 + i * 0.2, 0.34 + i * 0.2, t), time + i),
            );
            glide(
              s,
              [-2230, 105, 1960],
              [-2170, 118, 1900],
              [-1500, 170, 700],
              [-1470, 215, 700],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 8,
          say: 'eb_2',
          begin: () => {
            s.haze(0.5);
            three = [
              star(s, -640, 1180, -1300, 210),
              star(s, -1010, 1130, -1400, 210),
              star(s, -1330, 1010, -1500, 150),
            ];
          },
          run: (t, dt) => {
            time += dt;
            three.forEach((q, i) => q(1, time + i));
            s.look(
              v.set(-1100, g.world.height(-1100, 640) + 2, 660),
              w.set(
                -1290 + t * 60,
                g.world.height(-1100, 640) + 90 + t * 40,
                380,
              ),
              58,
            );
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(MIRRORS[3]![0] + 4, MIRRORS[3]![1] + 4, 0);
      },
    };
  },
  /** From the ground up. */
  lance(s) {
    const g = s.game,
      beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, 0.5, 0),
        new THREE.MeshBasicMaterial({
          color: 0xdceaff,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
        }),
      ),
      a = new THREE.Vector3(),
      b = new THREE.Vector3();
    let time = 0,
      fired = false;
    const lay = (k: number) => {
      const d = b.clone().sub(a),
        l = d.length();
      beam.position.copy(a);
      beam.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        d.normalize(),
      );
      beam.scale.set(0.5 + k * 1.3, l * Math.min(1, k * 1.6), 0.5 + k * 1.3);
      beam.material.opacity = 0.5 + 0.3 * Math.sin(time * 30);
    };
    return {
      shots: [
        {
          s: 8,
          say: 'el_1',
          begin: () => {
            s.haze(0.35);
            g.world.sky.fill = 1.1;
            g.aliens.clear();
            g.world.prewarm(v.set(DX, 0, DZ));
            a.set(
              MIRRORS[4]![0],
              g.world.height(...MIRRORS[4]!) + 2.7,
              MIRRORS[4]![1],
            );
            b.set(SHIP.x, SHIP.y - 40, SHIP.z);
            beam.renderOrder = 7;
            beam.frustumCulled = false;
            s.add(beam);
            g.placeCouple(DX, DZ, 0.3);
            g.audio.play('overdrive', {rate: 0.6, vol: 1});
          },
          run: (t, dt) => {
            time += dt;
            lay(smoothstep(0.02, 0.5, t));
            s.look(
              v.set(DX - 13, a.y + 1.2, DZ + 17),
              w.set(DX + 34, a.y + 34 + t * 46, DZ - 90),
              58,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 7,
          begin: () => {
            s.haze(0.2);
          },
          run: (t, dt) => {
            time += dt;
            lay(2.5 + t * 2);
            if (!fired && t > 0.45) {
              fired = true;
              for (let i = 0; i < 5; i++)
                g.combat.explode(
                  new THREE.Vector3(
                    SHIP.x + (i - 2) * 44,
                    SHIP.y - 70,
                    SHIP.z + ((i * 37) % 80) - 40,
                  ),
                  26,
                  0,
                  true,
                  true,
                );
              for (let i = 0; i < 5; i++)
                g.fx.explosion(
                  new THREE.Vector3(
                    SHIP.x + (i - 2) * 420,
                    SHIP.y - 120,
                    SHIP.z + ((i * 37) % 80) * 9 - 360,
                  ),
                  420,
                  true,
                );
              g.fx.shake = 1.2;
            }
            glide(
              s,
              [-2050, 230, 1900],
              [-2000, 330, 1850],
              [SHIP.x, SHIP.y * 0.42, SHIP.z],
              [SHIP.x, SHIP.y * 0.8, SHIP.z],
              62,
            )(t);
          },
        },
        {
          s: 7,
          say: 'el_2',
          begin: () => {
            beam.visible = false;
          },
          run: (t, dt) => {
            time += dt;
            g.world.sky.stars = 0.12 + t * 0.4;
            glide(
              s,
              [-1420, 200, 1650],
              [-1420, 230, 1600],
              [-1300, 420, 300],
              [-1300, 520, 300],
              60,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(DX, DZ, 0.3);
      },
    };
  },
  /** She loses count. */
  galaxy(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = HX,
      z = HZ;
    let lay: ReturnType<Scenes['extra']>,
      who: ReturnType<typeof visitors>,
      home: ReturnType<typeof star>,
      time = 0;
    const N = 9000,
      pos = new Float32Array(N * 3),
      col = new Float32Array(N * 3),
      c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const band = i % 3 > 0,
        a = Math.random() * 6.283,
        h = band
          ? (Math.random() + Math.random() + Math.random() - 1.5) * 0.24
          : Math.random() * 2 - 1,
        r = Math.sqrt(1 - h * h);
      v.set(Math.cos(a) * r, h, Math.sin(a) * r);
      if (band) v.applyAxisAngle(w.set(1, 0, 0.35).normalize(), 1.15);
      pos.set([v.x * 5200, v.y * 5200, v.z * 5200], i * 3);
      c.setHSL(
        band ? 0.6 + Math.random() * 0.12 : Math.random() < 0.3 ? 0.08 : 0.6,
        0.5,
        0.35 + Math.random() ** 3 * 0.6,
      );
      col.set([c.r, c.g, c.b], i * 3);
    }
    const milky = new THREE.Points(
      new THREE.BufferGeometry()
        .setAttribute('position', new THREE.BufferAttribute(pos, 3))
        .setAttribute('color', new THREE.BufferAttribute(col, 3)),
      new THREE.PointsMaterial({
        size: 2.4,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    milky.frustumCulled = false;
    milky.renderOrder = -5;
    const sky = (k: number) => {
      milky.material.opacity = k;
      milky.position.set(x, 0, z);
      g.world.sky.stars = 0.4 + k * 2;
    };
    return {
      shots: [
        {
          s: 12,
          say: 'ee_1',
          begin: () => {
            s.haze(0.3);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 21.5;
            g.world.sky.invasionTarget = 0;
            g.world.sky.fill = 1.2;
            g.world.prewarm(v.set(x, 0, z));
            s.add(milky);
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            for (let i = 0; i < 12; i++) {
              const e = s.extra(
                CROWD[i % 8]!,
                x - 8 + (i % 6) * 2.6,
                z + 6 + Math.floor(i / 6) * 2.8,
                2.6 + (i % 5) * 0.3,
              );
              e.clip = 'Look';
            }
            who = visitors(s, [
              [x + 3.6, z + 2.6, -2.3],
              [x + 5.4, z + 4.2, -2.4],
              [x - 5, z + 4, 2.6],
            ]);
          },
          run: (t, dt) => {
            who.live(dt);
            g.world.sky.invasion = 1 - ease(Math.min(1, t * 1.4));
            sky(smoothstep(0.2, 0.95, t));
            const y = g.world.height(x, z);
            s.look(
              v.set(x + 9 - t * 3, y + 1.8, z + 15),
              w.set(x - 60, y + 24 + t * 42, z - 90),
              60,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 9,
          say: 'ee_2',
          begin: () => {
            s.haze(0.6);
            g.world.sky.invasion = 0;
            lay = s.extra(
              'ped_suit_f',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'layla',
            );
            lay.clip = 'Look';
            g.world.prewarm(me.pos);
          },
          run: (t, dt) => {
            who.live(dt);
            sky(1);
            portrait(s, lay.npc, 2.5, -0.5, 1.4, 38)(t);
          },
        },
        {
          s: 13,
          say: 'ee_3',
          run: (t, dt) => {
            who.live(dt);
            sky(1);
            face(s, who.l[0]!, 4.3, 0.4 - t * 0.1, 1.5, 38);
          },
        },
        {
          s: 8.5,
          say: 'ee_4',
          begin: () => {
            s.haze(0.2);
            home = star(s, -2300, 1700, -2600, 130);
          },
          run: (t, dt) => {
            time += dt;
            who.live(dt);
            sky(1);
            home(smoothstep(0.1, 0.5, t), time);
            s.look(
              v.set(-980, 90, 1150),
              w.set(-1560 - t * 60, 420 + t * 200, -600),
              52,
            );
          },
        },
        {
          s: 4.5,
          say: 'ee_5',
          begin: () => {
            s.haze(0.6);
          },
          run: (t, dt) => {
            who.live(dt);
            sky(1);
            portrait(s, you, 2.4, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 13,
          say: 'ee_6',
          run: (t, dt) => {
            who.live(dt);
            sky(1);
            portrait(s, me, 2.5 - t * 0.5, -0.4, 1.55, 36)(t);
          },
        },
        {
          s: 7.5,
          card: [
            'Cairo is free',
            'The way round the world ends where it began. Athens is next.',
          ],
          begin: () => {
            s.haze(0.15);
            g.world.prewarm(v.set(-1600, 0, 1000));
          },
          run: (t, dt) => {
            who.live(dt);
            sky(1);
            glide(
              s,
              [-2230, 120, 1960],
              [-2130, 200, 2060],
              [-1560, 220, 700],
              [-1500, 320, 700],
              58,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.flags.add('shipdown');
        s.beam.visible = false;
        s.ship.visible = false;
        s.ship.rotation.z = 0;
        g.world.sky.hour = 12;
        g.placeCouple(x, z, 2.2);
        g.callVehicle('van');
      },
    };
  },
};
