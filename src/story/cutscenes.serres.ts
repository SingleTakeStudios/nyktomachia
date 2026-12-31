import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {SHIP} from '../world/mothership.ts';
import {OVEN, STATION} from './missions.serres.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [SX, SZ] = STATION,
  [OX, OZ] = OVEN,
  TOWER = [926, -1048] as const;

/** What happens in Serres. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const PLAIN: Record<'frost' | 'thaw', (s: Scenes) => Cutscene> = {
  /** A white town under its citadel, the beam behind the tower, and one chimney that still smokes. */
  frost(s) {
    const g = s.game;
    let baker: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 7.5,
          say: 'ss_1',
          begin: () => {
            s.haze(0.5);
            g.world.prewarm(v.set(300, 0, 300));
          },
          run: t => {
            glide(
              s,
              [-700, 330, 1500],
              [260, 210, 560],
              [X - 100, 190, Z],
              [X - 60, 260, Z],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 7.5,
          say: 'ss_2',
          begin: () => {
            s.haze(0.7);
            g.audio.play('mothership', {vol: 0.6});
          },
          run: glide(
            s,
            [TOWER[0] - 62, 140, TOWER[1] + 30],
            [TOWER[0] - 48, 146, TOWER[1] + 44],
            [TOWER[0] + 40, 175, TOWER[1] + 10],
            [X - 60, 270, Z],
            60,
          ),
        },
        {
          s: 5.5,
          say: 'ss_3',
          begin: () => {
            s.haze(1);
            g.world.sky.fill = 0.9;
            baker = s.extra('ped_tee_f', OX, OZ, 0.4, 'fotini');
            baker.clip = 'Idle';
            g.world.prewarm(v.set(OX, 0, OZ));
          },
          run: t => {
            portrait(s, baker.npc, 3.4, -0.9, 1.6, 40)(t);
            if (Math.random() < 0.25)
              g.fx.emit(
                w.set(892.8, g.world.height(OX, OZ) + 4.2, -353.5),
                new THREE.Vector3(0.1, 0.35, 0),
                {
                  life: 2.6,
                  s0: 0.25,
                  s1: 1.4,
                  color: 0xd8dde2,
                  solid: 0.16,
                  power: 0.3,
                },
              );
          },
        },
        {
          s: 5,
          card: ['Serres', 'They hunt by heat. Keep moving.'],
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
  /** The snow runs off the roofs, Fotini settles a family matter, and there is news from the east. */
  thaw(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = OX,
      z = OZ,
      people = [
        'ped_hoodie_f',
        'ped_tweed_m',
        'ped_suit_f',
        'ped_denim_m',
        'ped_green_f',
        'ped_worker_m',
      ];
    let baker: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 9,
          say: 'se_1',
          begin: () => {
            s.haze(0.45);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 11.2;
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [820, 200, -1180],
              [1130, 260, -1240],
              [x, 60, z],
              [x - 260, 40, z + 500],
              54,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 5,
          say: 'se_2',
          begin: () => {
            s.haze(0.9);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, -1.4);
            you.teleport(x + 0.1, z + 1.3, -1.4);
            baker = s.extra('ped_tee_f', x - 2.5, z + 0.9, 1.6, 'fotini');
            baker.clip = 'Talk';
            people.forEach((m, i) =>
              s.extra(m, x + 3 + (i % 3) * 1.5, z - 3 + i * 1.3, -1.4),
            );
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, baker.npc, 2.2, -0.5, 1.55, 36)(t),
        },
        {
          s: 3.2,
          say: 'se_3',
          begin: () => {
            baker.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 5,
          say: 'se_4',
          begin: () => {
            baker.clip = 'Talk';
          },
          run: t => portrait(s, baker.npc, 1.9, 0.35, 1.55, 32)(t),
        },
        {
          s: 7.5,
          card: ['Serres is free', 'Xanthi is next.'],
          run: t => {
            const y = g.world.height(x, z);
            glide(
              s,
              [x + 9, y + 3, z + 6],
              [x + 70, y + 62, z + 130],
              [x, y + 2, z],
              [TOWER[0], 150, TOWER[1]],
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
        g.placeCouple(x, z, 2.8);
        g.callVehicle('van');
      },
    };
  },
};
