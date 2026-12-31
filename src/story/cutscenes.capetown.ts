import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {kite} from '../world/capetown/calm.ts';
import {EDGE_Z} from '../world/capetown/landmarks.ts';
import {
  GARDEN_PATH,
  HARBOUR,
  KITEMAKER,
  NOON_GUN,
  PARADE_GROUND,
} from './missions.capetown.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [PX, PZ] = PARADE_GROUND,
  [KX, KZ] = KITEMAKER,
  [NX, NZ] = NOON_GUN,
  [WX, WZ] = HARBOUR,
  [HX, HZ] = GARDEN_PATH,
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
/** Kites over a place, and the wind that carries them. */
const flock = (
  s: Scenes,
  n: number,
  x: number,
  y: number,
  z: number,
  wide: number,
) => {
  const l = Array.from({length: n}, (_, i) => {
    const k = kite(i, false);
    k.children[0]!.position.y = 0;
    k.scale.setScalar(1.5 + (i % 3) * 0.5);
    s.add(k);
    return k;
  });
  return (t: number, up: number) =>
    l.forEach((k, i) => {
      k.position.set(
        x +
          Math.sin(i * 2.4) * wide * (0.3 + ((i * 7) % 10) / 12) +
          Math.sin(t * 0.9 + i) * 4,
        y +
          ((i * 13) % 40) * up +
          Math.sin(t * 1.6 + i * 2) * 2 -
          (1 - up) * 60,
        z + Math.cos(i * 2.4) * wide * (0.3 + ((i * 7) % 10) / 12),
      );
      k.rotation.set(0.3, i, Math.sin(t * 1.4 + i) * 0.35);
    });
};

/** The cloud that lies down on the mountain: from far behind the edge, over it, and down the wall. */
const tablecloth = () => {
  const g = new THREE.PlaneGeometry(1, 1, 180, 40),
    p = g.attributes.position as THREE.BufferAttribute,
    q = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = -1650 + q.getX(i) * 2950,
      d = 1 - q.getY(i),
      e = EDGE_Z(x);
    p.setXYZ(
      i,
      x,
      d < 0.4 ? 1130 - d * 40 : 1114 - ((d - 0.4) / 0.6) ** 1.25 * 520,
      d < 0.4 ? e + 700 - d * 1750 : e - ((d - 0.4) / 0.6) ** 0.8 * 210,
    );
  }
  return g;
};

/** What happens in Cape Town. */
export const WINDLESS: Record<
  'becalmed' | 'doctor' | 'kites',
  (s: Scenes) => Cutscene
> = {
  /** The sea like a plate. */
  becalmed(s) {
    const g = s.game;
    let tha: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 11,
          say: 'co_1',
          begin: () => {
            s.haze(0.3);
            g.world.prewarm(v.set(600, 0, -1200));
          },
          run: t => {
            glide(
              s,
              [1500, 60, -2300],
              [1100, 130, -2100],
              [200, 120, 600],
              [0, 260, 1400],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 9.5,
          say: 'co_2',
          begin: () => {
            s.haze(0.6);
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(WX, 0, WZ));
          },
          run: t => {
            const y = g.world.height(WX, WZ);
            s.look(
              v.set(WX - 5 + t * 3, y + 0.75, WZ - 4.5),
              w.set(WX - 8 + t * 2, y + 0.45, WZ - 11),
              40,
            );
          },
        },
        {
          s: 9.5,
          say: 'co_3',
          begin: () => {
            g.world.prewarm(v.set(KX, 0, KZ));
            tha = s.extra('ped_hoodie_f', KX, KZ, 0.6, 'thandi');
            tha.clip = 'Look';
            const k = kite(2, false);
            k.position.set(KX + 1.1, g.world.height(KX, KZ) + 0.7, KZ + 0.4);
            k.children[0]!.position.y = 0;
            k.scale.setScalar(0.42);
            k.rotation.set(0.5, 0.6, 0.4);
            s.add(k);
          },
          run: t => portrait(s, tha.npc, 3.6 - t * 1, 0.4, 1.5, 42)(t),
        },
        {
          s: 5,
          card: ['Cape Town', 'Everything with wings is on foot.'],
          begin: () => {
            g.placeCouple(PX, PZ, 3.4);
            g.world.prewarm(g.player.pos);
          },
          run: t => {
            const p = g.player.pos,
              a = g.player.yaw - 0.95 - t * 0.25;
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
        g.placeCouple(PX, PZ, 3.4);
        g.callVehicle('van');
      },
    };
  },
  /** One shot, at noon. And from behind the mountain, a cloud. */
  doctor(s) {
    const g = s.game,
      cloud = new THREE.Mesh(
        tablecloth(),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: {t: {value: 0}, k: {value: 0}},
          vertexShader:
            'uniform float t; varying vec2 q; void main() { q = uv; vec3 p = position; p.y += (sin(p.x * 0.013 + t * 0.5) + sin(p.x * 0.031 - uv.y * 22.0 + t)) * 9.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
          fragmentShader:
            'uniform float t, k; varying vec2 q; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float v(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main() { vec2 p = q * vec2(34.0, 12.0) + vec2(0.0, t * 0.9); float c = v(p) * 0.5 + v(p * 2.3) * 0.3 + v(p * 5.1) * 0.2, down = 1.0 - q.y, reach = k * (0.72 + 0.42 * v(vec2(q.x * 14.0, 3.0))), e = smoothstep(0.0, 0.08, q.x) * smoothstep(1.0, 0.92, q.x) * smoothstep(reach, reach - 0.3, down); gl_FragColor = vec4(vec3(0.72 + c * 0.42), e * clamp(0.35 + c * 1.1, 0.0, 1.0)); }',
        }),
      ),
      u = (cloud.material as THREE.ShaderMaterial).uniforms;
    let time = 0,
      fired = false,
      fly: ReturnType<typeof flock>;
    const y = () => g.world.height(NX, NZ);
    return {
      shots: [
        {
          s: 6.5,
          say: 'cf_1',
          begin: () => {
            s.haze(0.5);
            g.world.sky.fill = 1.1;
            g.aliens.clear();
            g.world.sky.hour = 12;
            g.world.prewarm(v.set(NX, 0, NZ));
            const t = s.extra('ped_hoodie_f', NX, NZ, 0.6, 'thandi');
            t.clip = 'Cheer';
            g.placeCouple(NX + 2.4, NZ + 1.4, 3.8);
          },
          run: t => {
            s.look(
              v.set(NX + 3.5, y() + 1.6, NZ + 5.2 - t),
              w.set(NX + 0.2, y() + 1.4, NZ),
              46,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 3.5,
          begin: () => {
            cloud.renderOrder = 5.95;
            s.add(cloud);
          },
          run: t => {
            s.look(
              v.set(NX + 9, y() + 2.2, NZ + 2),
              w.set(NX + 3, y() + 1.5, NZ - 8),
              50,
            );
            if (!fired && t > 0.3) {
              fired = true;
              g.audio.play('launcher', {vol: 1, rate: 0.5});
              g.audio.play('ward', {vol: 0.5, rate: 0.5});
              g.fx.shake = 1.3;
              const p = new THREE.Vector3(NX + 8, y() + 1.6, NZ - 13);
              g.combat.explode(p, 2, 0, true, true);
            }
          },
        },
        {
          s: 11,
          say: 'cf_2',
          begin: () => {
            s.haze(0.18);
            g.world.prewarm(v.set(-300, 0, 600));
          },
          run: (t, dt) => {
            time += dt;
            u.t!.value = time;
            u.k!.value = smoothstep(0.05, 0.9, t);
            glide(
              s,
              [-560, 300, -1100],
              [-420, 380, -500],
              [-200, 640, 3200],
              [-200, 700, 3200],
              50,
            )(t);
          },
        },
        {
          s: 8.5,
          begin: () => {
            s.haze(0.35);
            g.world.prewarm(v.set(-300, 0, -700));
            fly = flock(s, 46, -300, 150, -700, 330);
          },
          run: (t, dt) => {
            time += dt;
            u.t!.value = time;
            fly(time * 1.4, smoothstep(0, 0.6, t));
            glide(
              s,
              [-900, 210, -1500],
              [-820, 260, -1420],
              [-200, 160, -500],
              [-300, 300, 1200],
              56,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(NX, NZ, 0.4);
      },
    };
  },
  /** Everybody holds a string. */
  kites(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = HX,
      z = HZ;
    let tha: ReturnType<Scenes['extra']>,
      fly: ReturnType<typeof flock>,
      time = 0;
    return {
      shots: [
        {
          s: 11,
          say: 'ce_1',
          begin: () => {
            s.haze(0.4);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 16.6;
            g.world.sky.invasionTarget = 0;
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(x, 0, z));
            fly = flock(s, 34, x, 34, z + 30, 90);
            for (let i = 0; i < 14; i++) {
              const e = s.extra(
                CROWD[i % 8]!,
                x - 9 + (i % 7) * 2.8,
                z + 9 + Math.floor(i / 7) * 3.4 + (i % 2),
                2.6 + (i % 5) * 0.3,
              );
              e.clip = i % 3 ? 'Look' : 'Cheer';
            }
          },
          run: (t, dt) => {
            time += dt;
            fly(time, 1);
            g.world.sky.invasion = 1 - ease(t);
            const y = g.world.height(x, z);
            s.look(
              v.set(x + 10 - t * 6, y + 2, z - 9),
              w.set(x - 1, y + 9 + t * 10, z + 22),
              56,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 8,
          say: 'ce_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.invasion = 0;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            tha = s.extra(
              'ped_hoodie_f',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'thandi',
            );
            tha.clip = 'Talk';
            g.world.prewarm(me.pos);
          },
          run: (t, dt) => {
            fly((time += dt), 1);
            portrait(s, tha.npc, 2.4, -0.5, 1.5, 36)(t);
          },
        },
        {
          s: 4.5,
          say: 'ce_3',
          begin: () => {
            tha.clip = 'Idle';
          },
          run: (t, dt) => {
            fly((time += dt), 1);
            portrait(s, you, 2.4, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 13.5,
          say: 'ce_4',
          begin: () => {
            tha.clip = 'Talk';
          },
          run: (t, dt) => {
            fly((time += dt), 1);
            portrait(s, tha.npc, 2.2 - t * 0.5, 0.35, 1.5, 34)(t);
          },
        },
        {
          s: 7.5,
          card: ['Cape Town is free', 'Nairobi is next.'],
          begin: () => {
            s.haze(0.2);
            g.world.prewarm(v.set(200, 0, -600));
            fly = flock(s, 30, 100, 160, -500, 420);
          },
          run: (t, dt) => {
            fly((time += dt), 1);
            glide(
              s,
              [900, 170, -1900],
              [700, 300, -1700],
              [-100, 260, 1800],
              [-100, 330, 1800],
              52,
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
