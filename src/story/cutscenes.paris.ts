import * as THREE from 'three';
import {lerp, smoothstep} from '../core/math.ts';
import {
  COLETTE,
  FIELD,
  MARCEL,
  NORTH_END,
  SOUTH,
  OBELISK,
  TOWER,
} from './missions.paris.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [SX, SZ] = OBELISK,
  [CX, CZ] = COLETTE,
  [MX, MZ] = MARCEL,
  [TX, TZ] = TOWER,
  [HX, HZ] = FIELD,
  BX = 1264,
  BZ = 244,
  ALONG = Math.atan2(NORTH_END[0] - BX, NORTH_END[1] - BZ),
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
const curtain = (r: number, h: number, c: number) => {
  const o = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 48, 1, true).translate(0, h / 2, 0),
    new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  return o;
};

/** What happens in Paris. */
export const RENDEZVOUS: Record<
  'lonely' | 'apart' | 'again' | 'lamps' | 'toast',
  (s: Scenes) => Cutscene
> = {
  /** Everybody walks past the one they are looking for. */
  lonely(s) {
    const g = s.game;
    let a: ReturnType<Scenes['extra']>[] = [],
      passers = a,
      col: ReturnType<Scenes['extra']>,
      mar: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 11,
          say: 'pa_1',
          begin: () => {
            s.haze(0.35);
            g.world.prewarm(v.set(-1500, 0, -200));
          },
          run: t => {
            glide(
              s,
              [-700, 60, -520],
              [-1150, 90, -350],
              [TX, 130, TZ],
              [TX, 170, TZ],
              46,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 9.5,
          say: 'pa_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(SX, 0, SZ));
            a = Array.from({length: 12}, (_, i) => {
              const e = s.extra(
                CROWD[i % 8]!,
                SX - 8 + (i % 6) * 3,
                SZ + 6 + Math.floor(i / 6) * 3.4,
                i % 2 ? 1.6 : -1.6,
              );
              e.clip = i % 3 ? 'Walk' : 'Look';
              return e;
            });
            passers = a;
          },
          run: (t, dt) => {
            a.forEach((e, i) => {
              if (i % 3) e.npc.pos.x += (i % 2 ? 1 : -1) * dt * 1.2;
            });
            const y = g.world.height(SX, SZ);
            s.look(
              v.set(SX - 10 + t * 5, y + 1.8, SZ + 15),
              w.set(SX + 1, y + 1.3, SZ + 6),
              40,
            );
          },
        },
        {
          s: 9,
          say: 'pa_3',
          begin: () => {
            a = [];
            g.world.prewarm(v.set(CX, 0, CZ));
            col = s.extra('ped_green_f', CX + 1.6, CZ + 1.6, -0.6);
            col.clip = 'Idle';
          },
          run: t => portrait(s, col.npc, 3.8 - t * 1.2, 0.45, 1.45, 42)(t),
        },
        {
          s: 7,
          say: 'pa_4',
          begin: () => {
            g.world.prewarm(v.set(MX, 0, MZ));
            mar = s.extra('ped_tweed_m', MX + 1.6, MZ + 1.6, -0.6);
            mar.clip = 'Idle';
          },
          run: t => portrait(s, mar.npc, 3.8 - t * 1.2, -0.45, 1.45, 42)(t),
        },
        {
          s: 5,
          card: ['Paris', 'City of two, one at a time.'],
          begin: () => {
            for (const e of passers) e.npc.pos.x += 400;
            g.placeCouple(SX, SZ, 1.2);
            g.world.prewarm(g.player.pos);
          },
          run: t => {
            const p = g.player.pos,
              k = g.player.yaw + 0.95 + t * 0.25;
            s.look(
              v.set(
                p.x + Math.sin(k) * (7.5 - t * 1.5),
                p.y + 1.6,
                p.z + Math.cos(k) * (7.5 - t * 1.5),
              ),
              w.set(p.x + 0.9, p.y + 1.7, p.z + 0.3),
              50,
            );
            g.renderer.set('fade', smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(SX, SZ, 1.2);
        g.callVehicle('van');
      },
    };
  },
  /** A line of light, no wider than a hand. */
  apart(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      light = curtain(5, 400, 0xc88cff);
    let gone = 0;
    const y = () => g.world.height(BX, BZ),
      px = Math.sin(ALONG),
      pz = Math.cos(ALONG);
    return {
      shots: [
        {
          s: 8.5,
          say: 'pb_1',
          begin: () => {
            s.haze(0.6);
            g.world.sky.fill = 1;
            g.aliens.clear();
            g.world.prewarm(v.set(BX, 0, BZ));
            me.teleport(BX - px * 0.8, BZ - pz * 0.8, ALONG);
            you.teleport(BX + px * 0.8, BZ + pz * 0.8, ALONG + Math.PI);
          },
          run: t => {
            s.look(
              v.set(
                BX + pz * (6 - t * 1.6),
                y() + 1.6,
                BZ - px * (6 - t * 1.6),
              ),
              w.set(BX, y() + 1.35, BZ),
              40,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 4.5,
          say: 'pb_2',
          run: t => portrait(s, you, 2.3 - t * 0.4, 0.4, 1.55, 34)(t),
        },
        {
          s: 5.5,
          begin: () => {
            light.position.set(BX + px * 0.8, y() - 2, BZ + pz * 0.8);
            s.add(light);
            g.audio.play('alien_call', {vol: 1, rate: 0.6});
            g.fx.shake = 1;
          },
          run: t => {
            const u = smoothstep(0, 0.2, t);
            (light.material as THREE.MeshBasicMaterial).opacity =
              0.75 * u * (1 - smoothstep(0.75, 1, t));
            light.scale.set(1 - t * 0.7, 1, 1 - t * 0.7);
            if (!gone && t > 0.45) {
              gone = 1;
              you.teleport(NORTH_END[0] + 300, NORTH_END[1] - 200, 0);
            }
            s.look(
              v.set(BX + pz * 9 - px * 5, y() + 2.4, BZ - px * 9 - pz * 5),
              w.set(BX, y() + 1.6 + t * 2, BZ),
              52,
            );
          },
        },
        {
          s: 8.5,
          say: 'pb_3',
          run: t => {
            portrait(s, me, 2.6 + t * 4, 0.3, 1.6, 40)(t);
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        if (!gone) gone = 1;
        me.teleport(SOUTH[0], SOUTH[1], 2.7);
        g.cam.yaw = 2.7;
        g.cam.snap();
        g.parted?.split(1645, -41, 0.6);
      },
    };
  },
  /** Nobody searched. Both came. */
  again(s) {
    const g = s.game,
      me = g.player,
      you = g.partner;
    const y = () => g.world.height(TX, TZ);
    return {
      shots: [
        {
          s: 9,
          say: 'pc_1',
          begin: () => {
            s.haze(0.5);
            g.world.sky.fill = 1.1;
            g.aliens.clear();
            g.world.prewarm(v.set(TX, 0, TZ));
            me.teleport(TX - 9, TZ - 1, Math.PI / 2 + 2.4);
            you.teleport(TX + 9, TZ + 1, -Math.PI / 2 + 2.4);
          },
          run: t => {
            s.look(
              v.set(TX - 4 + t * 3, y() + 1.5, TZ + 26 - t * 6),
              w.set(TX, y() + 14 - t * 9, TZ),
              52,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {s: 5, say: 'pc_2', run: t => portrait(s, me, 2.6, 0.4, 1.55, 36)(t)},
        {s: 5, say: 'pc_3', run: t => portrait(s, you, 2.6, -0.4, 1.55, 36)(t)},
        {
          s: 7.5,
          begin: () => {
            me.teleport(TX - 0.42, TZ, Math.PI / 2);
            you.teleport(TX + 0.42, TZ, -Math.PI / 2);
            me.rig.play('Interact', 0.3);
          },
          run: t => {
            const k = 0.5 + t * 1.4;
            s.look(
              v.set(
                TX + Math.sin(k) * (3.4 + t * 5),
                y() + 1.5 + t * 1.2,
                TZ + Math.cos(k) * (3.4 + t * 5),
              ),
              w.set(TX, y() + 1.35 + t * 1.2, TZ),
              42,
            );
          },
        },
        {
          s: 7,
          say: 'pc_4',
          run: t => {
            portrait(s, you, 2.2, 0.55, 1.55, 36)(t);
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        g.parted?.join();
        g.placeCouple(TX, TZ, 2.3);
        g.callVehicle('van');
      },
    };
  },
  /** The tower says one thing, to everybody: here. */
  lamps(s) {
    const g = s.game,
      n = 2600,
      pos = new Float32Array(n * 3),
      seed = new Float32Array(n),
      R = (y: number) => 78 * Math.exp(-y / 78) + 6 * (1 - y / 330);
    for (let i = 0; i < n; i++) {
      const y = 324 * Math.pow(Math.random(), 1.5),
        r = R(y) + (Math.random() - 0.5) * Math.max(3, 15 * Math.exp(-y / 105)),
        a =
          0.79 +
          (Math.floor(Math.random() * 4) * Math.PI) / 2 +
          (Math.random() - 0.5) * (y > 60 ? 0.35 : 0.16);
      pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
      seed[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
        uniforms: {t: {value: 0}, up: {value: 0}},
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'attribute float seed; uniform float t, up; varying float a; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); a = step(position.y, up) * (0.25 + 0.75 * step(0.72, fract(seed * 17.0 + t * (1.2 + seed)))); gl_PointSize = clamp(4600.0 / -q.z, 3.5, 16.0); gl_Position = projectionMatrix * q; }',
        fragmentShader:
          'varying float a; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 0.86, 0.55, 1.0) * a * smoothstep(0.5, 0.0, d); }',
      }),
      stars = new THREE.Points(geo, mat);
    stars.frustumCulled = false;
    let time = 0;
    return {
      shots: [
        {
          s: 5,
          say: 'pd_1',
          begin: () => {
            s.haze(0.5);
            g.world.sky.fill = 1.1;
            g.aliens.clear();
            g.world.prewarm(v.set(TX, 0, TZ));
            stars.position.set(TX, g.world.height(TX, TZ), TZ);
            s.add(stars);
            const c = s.extra('ped_green_f', TX + 6, TZ + 4, 0.6, 'colette');
            c.clip = 'Talk';
            g.placeCouple(TX, TZ, 0.6);
          },
          run: t => {
            const y = g.world.height(TX, TZ);
            s.look(
              v.set(TX + 9, y + 1.5, TZ + 8.5),
              w.set(TX + 5.6, y + 1.5, TZ + 3.6),
              42,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 11.5,
          say: 'pd_2',
          begin: () => {
            s.haze(0.3);
            g.world.prewarm(v.set(-2000, 0, 0));
            g.audio.play('ward', {vol: 0.9, rate: 0.7});
          },
          run: (t, dt) => {
            time += dt;
            mat.uniforms.t!.value = time * 2;
            mat.uniforms.up!.value = smoothstep(0, 0.35, t) * 340;
            glide(
              s,
              [-2300, 40, -230],
              [-2520, 120, -430],
              [TX, 130, TZ],
              [TX, 150, TZ],
              48,
            )(t);
          },
        },
        {
          s: 7.5,
          begin: () => {
            g.world.prewarm(v.set(TX, 0, TZ));
            for (let i = 0; i < 14; i++) {
              const e = s.extra(
                CROWD[i % 8]!,
                TX - 12 + Math.floor(i / 2) * 4 + (i % 2) * 0.8,
                TZ + 9 + (i % 4),
                i % 2 ? -Math.PI / 2 : Math.PI / 2,
              );
              e.clip = i % 4 < 2 ? 'Cheer' : 'Talk';
            }
          },
          run: (t, dt) => {
            time += dt;
            mat.uniforms.t!.value = time * 2;
            const y = g.world.height(TX, TZ);
            s.look(
              v.set(TX - 12 + t * 20, y + 2, TZ + 22 - t * 3),
              w.set(TX - 3 + t * 5, y + 3 + t * 5, TZ + 6),
              46,
            );
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(TX, TZ, 2.3);
      },
    };
  },
  /** Two plates, and now somebody sits at both. */
  toast(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = HX,
      z = HZ;
    let col: ReturnType<Scenes['extra']>, mar: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 11,
          say: 'pe_1',
          begin: () => {
            s.haze(0.6);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 18.9;
            g.world.sky.invasionTarget = 0;
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(x, 0, z));
            for (let i = 0; i < 16; i++) {
              const e = s.extra(
                CROWD[i % 8]!,
                x - 11 + Math.floor(i / 2) * 3.2 + (i % 2) * 0.85,
                z - 7 - (i % 3) * 2,
                i % 2 ? -Math.PI / 2 : Math.PI / 2,
              );
              e.clip = i % 5 ? 'Talk' : 'Cheer';
            }
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            const y = g.world.height(x, z);
            s.look(
              v.set(x + lerp(13, -2, ease(t)), y + 2, z + 9),
              w.set(x + lerp(2, -5, ease(t)), y + 5 + t * 4, z - 9),
              48,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 9,
          say: 'pe_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.invasion = 0;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            col = s.extra(
              'ped_green_f',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'colette',
            );
            mar = s.extra('ped_tweed_m', x + 2.6, z - 1.5, 2.2 + Math.PI + 0.5);
            col.clip = 'Talk';
            mar.clip = 'Idle';
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, col.npc, 2.4, -0.5, 1.5, 38)(t),
        },
        {
          s: 5,
          say: 'pe_3',
          begin: () => {
            col.clip = 'Idle';
          },
          run: t => portrait(s, me, 2.4, 0.5, 1.55, 36)(t),
        },
        {s: 5, say: 'pe_4', run: t => portrait(s, you, 2.4, 0.4, 1.55, 36)(t)},
        {
          s: 14,
          say: 'pe_5',
          begin: () => {
            col.clip = 'Talk';
          },
          run: t => portrait(s, col.npc, 2.2 - t * 0.5, 0.35, 1.5, 34)(t),
        },
        {
          s: 7.5,
          card: ['Paris is free', 'Cape Town is next.'],
          begin: () => {
            s.haze(0.25);
            g.world.prewarm(v.set(-900, 0, -200));
          },
          run: t => {
            glide(
              s,
              [-300, 120, 500],
              [300, 200, 900],
              [TX, 150, TZ],
              [TX, 120, TZ],
              46,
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
