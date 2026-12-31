import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {SHIP} from '../world/mothership.ts';
import {GALATA, SQUARE_B} from './missions.istanbul.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [SX, SZ] = SQUARE_B,
  [GX, GZ] = GALATA,
  TOWER = [-277, -737] as const;

/** What happens in Istanbul. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const BOSPHORUS: Record<
  'fogbound' | 'bothshores',
  (s: Scenes) => Cutscene
> = {
  /** Domes and minarets in a sea of fog, and one captain who finds her way without looking. */
  fogbound(s) {
    const g = s.game;
    let captain: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 8,
          say: 'is_1',
          begin: () => {
            s.haze(0.6);
            g.world.prewarm(v.set(200, 0, 1100));
          },
          run: t => {
            glide(
              s,
              [760, 150, 1930],
              [430, 118, 1700],
              [150, 70, 1220],
              [-20, 62, 1420],
              46,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 7.5,
          say: 'is_2',
          begin: () => {
            s.haze(0.6);
            g.world.prewarm(v.set(-300, 0, -200));
            g.audio.play('horn', {vol: 0.5, rate: 0.4});
          },
          run: glide(
            s,
            [-820, 96, 60],
            [-700, 74, -120],
            [TOWER[0], 74, TOWER[1]],
            [X - 40, 330, Z - 100],
            56,
          ),
        },
        {
          s: 8,
          say: 'is_3',
          begin: () => {
            s.haze(1);
            g.world.sky.fill = 0.9;
            captain = s.extra('ped_suit_f', GX, GZ, 2.2, 'leyla');
            captain.clip = 'Idle';
            g.world.prewarm(v.set(GX, 0, GZ));
          },
          run: t => portrait(s, captain.npc, 3.2, -0.8, 1.55, 40)(t),
        },
        {
          s: 5,
          card: ['Istanbul', 'Two shores, and each one thinks it is alone.'],
          begin: () => {
            g.placeCouple(SX, SZ, 0);
            g.world.prewarm(g.player.pos);
          },
          run: t => {
            const p = g.player.pos,
              a = g.player.yaw - 0.95 - t * 0.25;
            s.look(
              v.set(
                p.x + Math.sin(a) * (7.5 - t * 1.5),
                p.y + 1.9,
                p.z + Math.cos(a) * (7.5 - t * 1.5),
              ),
              w.set(p.x + 0.9, p.y + 1.35, p.z + 0.3),
              46,
            );
            g.renderer.set('fade', smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(SX, SZ, 0);
        g.callVehicle('van');
      },
    };
  },
  /** The fog goes out to sea after the ship. The two shores see each other, the lamp on the Maiden's Tower is lit, and Moscow has lost track of time. */
  bothshores(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = GX,
      z = GZ,
      people = [
        'ped_hoodie_f',
        'ped_worker_m',
        'ped_tee_f',
        'ped_denim_m',
        'ped_green_f',
        'ped_tweed_m',
      ];
    let captain: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 10,
          say: 'ie_1',
          begin: () => {
            s.haze(0.4);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 17.9;
            g.audio.play('horn', {vol: 0.6, rate: 0.34});
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [-980, 120, -120],
              [-620, 150, 160],
              [TOWER[0], 60, TOWER[1]],
              [500, 30, -300],
              54,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 5,
          say: 'ie_2',
          begin: () => {
            s.haze(0.9);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            captain = s.extra(
              'ped_suit_f',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'leyla',
            );
            captain.clip = 'Talk';
            people.forEach((m, i) =>
              s.extra(m, x - 5 - (i % 3) * 1.4, z + 1 + i * 1.1, 2.2),
            );
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, captain.npc, 2.3, -0.5, 1.55, 36)(t),
        },
        {
          s: 3.4,
          say: 'ie_3',
          begin: () => {
            captain.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 3.6,
          say: 'ie_4',
          begin: () => {
            captain.clip = 'Talk';
          },
          run: t => portrait(s, captain.npc, 2, 0.35, 1.55, 32)(t),
        },
        {
          s: 10,
          say: 'ie_5',
          begin: () => {
            captain.clip = 'Idle';
            s.haze(0.5);
            g.world.sky.hour = 20.2;
            g.world.prewarm(v.set(2237, 0, -229));
            g.audio.play('horn', {vol: 0.5, rate: 0.32});
          },
          run: t =>
            glide(
              s,
              [2290, 9, -120],
              [2150, 22, -150],
              [2234, 14, -229],
              [2234, 17, -229],
              46,
            )(t),
        },
        {
          s: 8.5,
          say: 'ie_6',
          begin: () => {
            s.haze(0.9);
            captain.clip = 'Talk';
            g.world.prewarm(v.set(x, 0, z));
          },
          run: t => portrait(s, captain.npc, 1.9, 0.35, 1.55, 32)(t),
        },
        {
          s: 7.5,
          card: ['Istanbul is free', 'Moscow is next.'],
          begin: () => {
            s.haze(0.45);
          },
          run: t => {
            const y = g.world.height(x, z);
            glide(
              s,
              [x + 60, y + 60, z - 90],
              [x + 230, y + 120, z - 330],
              [TOWER[0], y + 40, TOWER[1]],
              [-380, 40, 500],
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
        g.world.sky.hour = 11;
        g.placeCouple(x, z, 2.2);
        g.callVehicle('van');
      },
    };
  },
};
