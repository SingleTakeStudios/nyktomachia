import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {BENEATH, BOILER, DOORMAN, LAWN} from './missions.newyork.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [QX, QZ] = LAWN,
  [BX, BZ] = BOILER,
  [DX, DZ] = DOORMAN,
  [HX, HZ] = BENEATH,
  CROWD = [
    'ped_hoodie_f',
    'ped_worker_m',
    'ped_tee_f',
    'ped_denim_m',
    'ped_green_f',
    'ped_tee_m',
    'ped_suit_f',
    'ped_jacket_m',
  ];
/** Where the sky is while a scene runs. */
const sky = (s: Scenes, y: number | null) => {
  const c = s.game.ceiling;
  if (c) {
    c.force = y;
    if (y !== null) c.y = y;
  }
};

/** What happens in New York. */
export const LIDDED: Record<
  'ceiling' | 'heave' | 'blue',
  (s: Scenes) => Cutscene
> = {
  /** It is not falling. It is coming down. There is a difference, and the difference is the rent. */
  ceiling(s) {
    const g = s.game;
    let door: ReturnType<Scenes['extra']>, sal: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 11,
          say: 'no_1',
          begin: () => {
            sky(s, 330);
            s.haze(0.25);
            g.world.prewarm(v.set(-200, 0, -300));
          },
          run: t => {
            if (g.ceiling) g.ceiling.y = g.ceiling.force = 330 - 100 * ease(t);
            glide(
              s,
              [-1650, 90, -900],
              [-1250, 130, -500],
              [-300, 190, -100],
              [100, 220, -100],
              52,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.13, t));
          },
        },
        {
          s: 9,
          say: 'no_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1;
            sky(s, 232);
            g.world.prewarm(v.set(DX, 0, DZ));
            door = s.extra('ped_suit_m', DX, DZ, 2.6);
            door.clip = 'Look';
            CROWD.slice(0, 5).forEach((m, i) => {
              const e = s.extra(
                m,
                DX - 5 + i * 2.1,
                DZ + 4 + (i % 2) * 1.6,
                2.6 + (i % 3) * 0.4,
              );
              e.clip = i % 2 ? 'Idle' : 'Look';
            });
          },
          run: t => portrait(s, door.npc, 4 - t * 1.3, 0.5, 1.6, 44)(t),
        },
        {
          s: 9.5,
          say: 'no_3',
          begin: () => {
            sal = s.extra('ped_worker_m', BX, BZ, 0.8, 'sal');
            sal.clip = 'Talk';
            g.world.prewarm(v.set(BX, 0, BZ));
          },
          run: t => portrait(s, sal.npc, 3 - t * 0.5, -0.5, 1.55, 40)(t),
        },
        {
          s: 5,
          card: ['New York', 'Mind your head.'],
          begin: () => {
            g.placeCouple(QX, QZ, 1.1);
            g.world.prewarm(g.player.pos);
          },
          run: t => {
            const p = g.player.pos,
              a = g.player.yaw - 0.95 - t * 0.25;
            s.look(
              v.set(
                p.x + Math.sin(a) * (7.5 - t * 1.5),
                p.y + 1.3,
                p.z + Math.cos(a) * (7.5 - t * 1.5),
              ),
              w.set(p.x + 0.9, p.y + 2.6, p.z + 0.3),
              56,
            );
            g.renderer.set('fade', smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        sky(s, null);
        g.placeCouple(QX, QZ, 1.1);
        g.callVehicle('van');
      },
    };
  },
  /** Sixteen million hands. */
  heave(s) {
    const g = s.game,
      y = () => g.world.height(HX, HZ);
    let sal: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 9,
          say: 'nh_1',
          begin: () => {
            s.haze(0.6);
            g.world.sky.fill = 1.1;
            g.aliens.clear();
            s.beam.visible = false;
            g.war.group.visible = false;
            sky(s, 34);
            g.world.prewarm(v.set(HX, 0, HZ));
            sal = s.extra('ped_worker_m', HX, HZ, 0.4, 'sal');
            sal.clip = 'Talk';
            for (let i = 0; i < 14; i++) {
              const a = i * 0.9,
                r = 4 + (i % 4) * 1.7,
                e = s.extra(
                  CROWD[i % 8]!,
                  HX - 2 + Math.cos(a) * r,
                  HZ - 5 + Math.sin(a) * r * 0.6,
                  0.4,
                );
              e.clip = i % 3 ? 'Look' : 'Idle';
            }
          },
          run: t => {
            portrait(s, sal.npc, 3.4 - t * 0.7, 0.4, 1.6, 48)(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 11,
          say: 'nh_2',
          begin: () => {
            sal.clip = 'Look';
            g.fx.shake = 1.4;
          },
          run: t => {
            const k = smoothstep(0.25, 0.95, t);
            if (g.ceiling)
              g.ceiling.y = g.ceiling.force =
                34 + 26 * smoothstep(0.05, 0.3, t) + 620 * k * k;
            g.fx.shake = Math.max(g.fx.shake, 0.7 * (1 - t));
            s.look(
              v.set(HX + 9, y() + 2.4, HZ + 10),
              w.set(HX - 30, y() + 14 + 90 * k, HZ - 60),
              58,
            );
          },
        },
        {
          s: 7,
          say: 'nh_3',
          begin: () => {
            s.beam.visible = true;
            g.war.group.visible = true;
            s.haze(0.2);
            g.world.prewarm(v.set(-200, 0, 0));
          },
          run: t => {
            if (g.ceiling) g.ceiling.y = g.ceiling.force = 640 + 900 * ease(t);
            glide(
              s,
              [-1500, 160, 1300],
              [-1200, 260, 1100],
              [-60, 210, 170],
              [0, 260, 0],
              52,
            )(t);
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        sky(s, null);
        s.beam.visible = g.war.group.visible = true;
        g.placeCouple(HX, HZ, 0.4);
      },
    };
  },
  /** Nobody in New York looks up. Today everybody did. */
  blue(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = HX,
      z = HZ;
    let sal: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 10.5,
          say: 'ne_1',
          begin: () => {
            sky(s, 1500);
            s.haze(0.25);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 10.4;
            g.world.sky.invasionTarget = 0;
            g.world.prewarm(v.set(0, 0, -200));
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [-1750, 60, 500],
              [-1500, 160, 200],
              [-60, 160, 170],
              [300, 200, -200],
              52,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 8.5,
          say: 'ne_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.invasion = 0;
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            sal = s.extra(
              'ped_worker_m',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'sal',
            );
            sal.clip = 'Look';
            CROWD.forEach((m, i) => {
              const e = s.extra(m, x - 5 - (i % 3) * 1.4, z + 1 + i * 1.1, 2.2);
              e.clip = 'Look';
            });
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, sal.npc, 2.3, -0.5, 1.55, 36)(t),
        },
        {s: 5, say: 'ne_3', run: t => portrait(s, me, 2.4, 0.5, 1.55, 36)(t)},
        {
          s: 14,
          say: 'ne_4',
          begin: () => {
            sal.clip = 'Talk';
          },
          run: t => portrait(s, sal.npc, 2.1 - t * 0.5, 0.35, 1.55, 34)(t),
        },
        {
          s: 7.5,
          card: ['New York is free', 'London is next.'],
          begin: () => {
            s.haze(0.2);
            g.world.prewarm(v.set(200, 0, -200));
          },
          run: t => {
            glide(
              s,
              [900, 420, 1500],
              [700, 520, 1100],
              [0, 250, 100],
              [100, 280, -500],
              50,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        sky(s, null);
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
