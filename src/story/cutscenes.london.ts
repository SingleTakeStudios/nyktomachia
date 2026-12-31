import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {phoneBox} from '../world/london/calls.ts';
import {
  CLOCKTOWER,
  COLUMN,
  EMBANKMENT,
  GARAGE,
  KETTLE,
} from './missions.london.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [QX, QZ] = COLUMN,
  [GX, GZ] = GARAGE,
  [KX, KZ] = KETTLE,
  [CX, CZ] = CLOCKTOWER,
  [HX, HZ] = EMBANKMENT,
  BEN = [-1045, 533] as const,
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

/** What happens in London. */
export const OVERHEARD: Record<
  'please' | 'bell' | 'queue',
  (s: Scenes) => Cutscene
> = {
  /** A red box rings in an empty street. */
  please(s) {
    const g = s.game,
      box = phoneBox();
    let edith: ReturnType<Scenes['extra']>, vin: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 10.5,
          say: 'lo_1',
          begin: () => {
            s.haze(0.35);
            g.world.prewarm(v.set(-900, 0, 300));
          },
          run: t => {
            glide(
              s,
              [-790, 16, 120],
              [-880, 50, 330],
              [-1045, 50, 533],
              [-1045, 66, 533],
              46,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 10,
          say: 'lo_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(KX, 0, KZ));
            edith = s.extra('ped_suit_f', KX, KZ, 0.6);
            edith.clip = 'Idle';
            box.position.set(
              KX + 1.7,
              g.world.height(KX + 1.7, KZ - 0.9),
              KZ - 0.9,
            );
            box.rotation.y = 0.6;
            s.add(box);
          },
          run: t => portrait(s, edith.npc, 4.4 - t * 1.6, 0.4, 1.5, 44)(t),
        },
        {
          s: 9,
          say: 'lo_3',
          begin: () => {
            vin = s.extra('ped_denim_m', GX, GZ, 0.8, 'vinnie');
            vin.clip = 'Talk';
            g.world.prewarm(v.set(GX, 0, GZ));
          },
          run: t => portrait(s, vin.npc, 3 - t * 0.5, -0.5, 1.55, 40)(t),
        },
        {
          s: 5,
          card: ['London', 'Listen to how they say it.'],
          begin: () => {
            g.placeCouple(QX, QZ, 2.6);
            g.world.prewarm(g.player.pos);
          },
          run: t => {
            const p = g.player.pos,
              a = g.player.yaw - 0.95 - t * 0.25;
            s.look(
              v.set(
                p.x + Math.sin(a) * (7.5 - t * 1.5),
                p.y + 1.6,
                p.z + Math.cos(a) * (7.5 - t * 1.5),
              ),
              w.set(p.x + 0.9, p.y + 1.7, p.z + 0.3),
              50,
            );
            g.renderer.set('fade', smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(QX, QZ, 2.6);
        g.callVehicle('van');
      },
    };
  },
  /** Thirteen tons cannot lie. */
  bell(s) {
    const g = s.game,
      ring = Array.from({length: 4}, () => {
        const o = new THREE.Mesh(
          new THREE.RingGeometry(0.93, 1, 96),
          new THREE.MeshBasicMaterial({
            color: 0xffd98a,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            fog: false,
          }),
        );
        o.rotation.x = -Math.PI / 2;
        return o;
      });
    let vin: ReturnType<Scenes['extra']>,
      clock = 0,
      struck = -1;
    const y = () => g.world.height(CX, CZ);
    const strike = (dt: number) => {
      clock += dt;
      const n = Math.floor(clock / 2.6);
      if (n !== struck) {
        struck = n;
        g.audio.play('ward', {vol: 1, rate: 0.32});
        g.fx.shake = Math.max(g.fx.shake, 0.25);
      }
      ring.forEach((o, i) => {
        const u = (((clock - i * 2.6) % 10.4) + 10.4) % 10.4,
          r = 8 + u * 190;
        o.scale.set(r, r, 1);
        o.position.set(BEN[0], y() + 62, BEN[1]);
        (o.material as THREE.MeshBasicMaterial).opacity =
          clock > i * 2.6 ? 0.75 * Math.max(0, 1 - u / 7) : 0;
      });
    };
    return {
      shots: [
        {
          s: 7.5,
          say: 'lf_1',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1.1;
            g.aliens.clear();
            g.world.prewarm(v.set(CX, 0, CZ));
            vin = s.extra('ped_denim_m', CX, CZ, 1.6, 'vinnie');
            vin.clip = 'Talk';
            for (let i = 0; i < 10; i++) {
              const e = s.extra(
                CROWD[i % 8]!,
                CX - 3 - (i % 3) * 1.6,
                CZ - 5 + i * 1.2,
                1.6,
              );
              e.clip = 'Look';
            }
          },
          run: t => {
            portrait(s, vin.npc, 3.3 - t * 0.6, 0.5, 1.55, 44)(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 10.5,
          say: 'lf_2',
          begin: () => {
            s.haze(0.4);
            for (const o of ring) s.add(o);
          },
          run: (t, dt) => {
            strike(dt);
            glide(
              s,
              [-1110, 58, 470],
              [-1210, 74, 420],
              [-1045, 60, 533],
              [-1045, 62, 533],
              46,
            )(t);
          },
        },
        {
          s: 7,
          run: (t, dt) => {
            strike(dt);
            glide(
              s,
              [-700, 150, 700],
              [-500, 260, 900],
              [-1045, 60, 533],
              [-1000, 60, 300],
              58,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(CX, CZ, 1.6);
      },
    };
  },
  /** Nobody knows what it is for. Everybody trusts it. */
  queue(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = HX,
      z = HZ;
    let vin: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 10.5,
          say: 'le_1',
          begin: () => {
            s.haze(0.6);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 16.8;
            g.world.sky.invasionTarget = 0;
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(x, 0, z));
            for (let i = 0; i < 14; i++) {
              const e = s.extra(
                CROWD[i % 8]!,
                x + 8 - i * 1.15,
                z + 9 - i * 0.25,
                Math.PI / 2 - 0.2,
              );
              e.clip = i % 4 ? 'Idle' : 'Look';
            }
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [x + 13, 2.4 + g.world.height(x, z), z + 14],
              [x - 3, 2.6 + g.world.height(x, z), z + 15],
              [x + 4, 1.5 + g.world.height(x, z), z + 8],
              [x - 12, 1.5 + g.world.height(x, z), z + 6],
              44,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 9,
          say: 'le_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.invasion = 0;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            vin = s.extra(
              'ped_denim_m',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'vinnie',
            );
            vin.clip = 'Talk';
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, vin.npc, 2.3, -0.5, 1.55, 36)(t),
        },
        {
          s: 4.5,
          say: 'le_3',
          begin: () => {
            vin.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 14.5,
          say: 'le_4',
          begin: () => {
            vin.clip = 'Talk';
          },
          run: t => portrait(s, vin.npc, 2.1 - t * 0.5, 0.35, 1.55, 34)(t),
        },
        {
          s: 7.5,
          card: ['London is free', 'Paris is next.'],
          begin: () => {
            s.haze(0.25);
            g.world.prewarm(v.set(600, 0, -300));
          },
          run: t => {
            glide(
              s,
              [-1300, 140, 900],
              [-900, 220, 700],
              [-700, 60, 240],
              [768, 60, -922],
              50,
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
