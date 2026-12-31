import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {SHIP} from '../world/mothership.ts';
import {CLOCK_M, PARK, STATION} from './missions.moscow.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [PX, PZ] = PARK,
  [VX, VZ] = STATION,
  [CX, CZ] = CLOCK_M,
  TOWER = [94, -278] as const;

/** What happens in Moscow. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const WINTER: Record<'frozen' | 'twelve', (s: Scenes) => Cutscene> = {
  /** A white city where nothing moves, and one woman with a key. */
  frozen(s) {
    const g = s.game;
    let vera: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 8,
          say: 'ks_1',
          begin: () => {
            s.haze(0.6);
            g.world.prewarm(v.set(100, 0, -300));
          },
          run: t => {
            glide(
              s,
              [420, 150, -700],
              [270, 105, -560],
              [TOWER[0], 70, TOWER[1]],
              [130, 66, -270],
              48,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 7.5,
          say: 'ks_2',
          begin: () => {
            s.haze(0.6);
            g.world.prewarm(v.set(X, 0, Z));
          },
          run: glide(
            s,
            [560, 120, 900],
            [440, 96, 760],
            [-100, 120, 380],
            [X, 330, Z],
            56,
          ),
        },
        {
          s: 8,
          say: 'ks_3',
          begin: () => {
            s.haze(1);
            g.world.sky.fill = 0.9;
            vera = s.extra('ped_hoodie_f', VX, VZ, 0.6, 'vera');
            vera.clip = 'Idle';
            g.world.prewarm(v.set(VX, 0, VZ));
          },
          run: t => portrait(s, vera.npc, 3.2, -0.8, 1.55, 40)(t),
        },
        {
          s: 5,
          card: ['Moscow', 'It is still last month in some streets.'],
          begin: () => {
            g.placeCouple(PX, PZ, 0);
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
        g.placeCouple(PX, PZ, 0);
        g.callVehicle('van');
      },
    };
  },
  /** Twelve strokes, and everybody finishes the step they had begun. Then a letter comes from Tbilisi, and there is nothing in it. */
  twelve(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = CX - 14,
      z = CZ - 26,
      people = [
        'ped_suit_f',
        'ped_worker_m',
        'ped_suit_m',
        'ped_denim_m',
        'ped_jacket_m',
        'ped_tweed_m',
      ];
    let vera: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 10,
          say: 'ke_1',
          begin: () => {
            s.haze(0.4);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 11.98;
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [150, 58, -430],
              [116, 72, -345],
              [TOWER[0], 66, TOWER[1]],
              [TOWER[0], 68, TOWER[1]],
              46,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 5,
          say: 'ke_2',
          begin: () => {
            s.haze(0.9);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 0.6);
            you.teleport(x - 1.6, z - 1.3, 0.6);
            vera = s.extra(
              'ped_hoodie_f',
              x + 1.7,
              z - 0.7,
              0.6 + Math.PI + 0.5,
              'vera',
            );
            vera.clip = 'Talk';
            people.forEach((m, i) =>
              s.extra(m, x - 5 - (i % 3) * 1.4, z + 1 + i * 1.1, 0.6),
            );
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, vera.npc, 2.3, -0.5, 1.55, 36)(t),
        },
        {
          s: 3.4,
          say: 'ke_3',
          begin: () => {
            vera.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 4,
          say: 'ke_4',
          begin: () => {
            vera.clip = 'Talk';
          },
          run: t => portrait(s, vera.npc, 2, 0.35, 1.55, 32)(t),
        },
        {
          s: 10,
          say: 'ke_5',
          begin: () => {
            vera.clip = 'Idle';
            s.haze(0.5);
            g.world.sky.hour = 16.6;
            g.world.prewarm(v.set(-300, 0, 300));
          },
          run: t =>
            glide(
              s,
              [260, 70, 420],
              [60, 95, 460],
              [-250, 40, 60],
              [-420, 45, 120],
              50,
            )(t),
        },
        {
          s: 9,
          say: 'ke_6',
          begin: () => {
            s.haze(0.9);
            g.world.sky.hour = 12.4;
            vera.clip = 'Talk';
            g.world.prewarm(v.set(x, 0, z));
          },
          run: t => portrait(s, vera.npc, 1.9, 0.35, 1.55, 32)(t),
        },
        {
          s: 7.5,
          card: ['Moscow is free', 'Tbilisi is next.'],
          begin: () => {
            s.haze(0.45);
          },
          run: t => {
            const y = g.world.height(x, z);
            glide(
              s,
              [x - 40, y + 60, z - 90],
              [x - 130, y + 130, z - 300],
              [TOWER[0], y + 40, TOWER[1]],
              [-60, 40, 0],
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
        g.world.sky.hour = 12.5;
        g.placeCouple(x, z, 0.6);
        g.callVehicle('van');
      },
    };
  },
};
