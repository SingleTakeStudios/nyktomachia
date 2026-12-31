import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {CRANE, NEEDLE, PLATFORM} from '../world/dubai/layout.ts';
import {MIST} from '../world/mist.ts';
import {SHIP} from '../world/mothership.ts';
import {CARPARK, WORKS_AT} from './missions.dubai.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [CX, CZ] = CARPARK,
  [WX, WZ] = WORKS_AT;

/** What happens in Dubai. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const DUST: Record<
  'upstairs' | 'beacon' | 'dust',
  (s: Scenes) => Cutscene
> = {
  /** Towers that stand in the sand like islands, and a woman on a crane who sees everything but the street. */
  upstairs(s) {
    const g = s.game;
    let noor: ReturnType<Scenes['extra']>;
    const top = g.world.collision.ground(CRANE.x, CRANE.z) + 116;
    return {
      shots: [
        {
          s: 8,
          say: 'ds_1',
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(0, 0, 200));
            MIST.x = 0.05;
          },
          run: t => {
            MIST.x = 0.05;
            glide(
              s,
              [1250, 190, -500],
              [900, 170, -200],
              [100, 120, 100],
              [-400, 150, 1400],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 7.5,
          say: 'ds_2',
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(X, 0, Z));
          },
          run: t => {
            MIST.x = 0.05;
            glide(
              s,
              [-700, 150, -500],
              [-520, 170, -420],
              [X, 160, Z],
              [X, 420, Z],
              58,
            )(t);
          },
        },
        {
          s: 8,
          say: 'ds_3',
          begin: () => {
            s.haze(0.5);
            g.world.sky.fill = 0.9;
            noor = s.extra(
              'ped_tee_f',
              CRANE.x + 1.8,
              CRANE.z + 5,
              0.6,
              'noor',
            );
            noor.npc.pos.y = top;
            noor.clip = 'Idle';
            g.world.prewarm(v.set(CRANE.x, 0, CRANE.z));
          },
          run: t => {
            MIST.x = 0.05;
            noor.npc.pos.y = top;
            noor.npc.rig.root.position.y = top;
            s.look(
              v.set(
                CRANE.x + 7 + t * 5,
                top + 2.4 + t * 2,
                CRANE.z + 13 + t * 7,
              ),
              w.set(CRANE.x + 1.6, top + 1.1, CRANE.z + 5),
              40,
            );
          },
        },
        {
          s: 5,
          card: ['Dubai', 'The ground floor is closed.'],
          begin: () => {
            g.placeCouple(CX, CZ, 0.5);
            g.world.prewarm(g.player.pos);
          },
          run: t => {
            MIST.x = 0.03;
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
        g.placeCouple(CX, CZ, 0.5);
        g.callVehicle('van');
      },
    };
  },
  /** A light on the highest wall of the world: everybody upstairs sees it. */
  beacon(s) {
    const g = s.game,
      lamp = new THREE.Mesh(
        new THREE.SphereGeometry(1.4, 20, 14),
        new THREE.MeshBasicMaterial({color: new THREE.Color(9, 6.4, 3)}),
      ),
      ray = new THREE.Mesh(
        new THREE.CylinderGeometry(60, 0.7, 4200, 24, 1, true)
          .translate(0, 2100, 0)
          .rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(0.9, 0.62, 0.3),
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
      ),
      y = 304,
      px = PLATFORM.x,
      pz = PLATFORM.z;
    return {
      shots: [
        {
          s: 5,
          say: 'db_1',
          begin: () => {
            s.haze(0.6);
            g.aliens.clear();
            g.world.sky.hour = 19.3;
            lamp.position.set(px + 8, y + 3.5, pz + 5);
            ray.position.copy(lamp.position);
            lamp.visible = ray.visible = false;
            s.add(lamp, ray);
          },
          run: t => {
            MIST.x = 0.05;
            s.look(v.set(px + 24, y + 9, pz + 26), w.set(px, y, pz - 4), 44);
            if (t > 0.72) lamp.visible = ray.visible = true;
            ray.rotation.y = 0.4;
            g.renderer.set('fade', 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 7,
          say: 'db_2',
          begin: () => {
            s.haze(0.4);
            lamp.visible = ray.visible = true;
            g.audio.play('horn', {vol: 0.5, rate: 0.5});
            g.world.prewarm(v.set(-300, 0, 1500));
          },
          run: t => {
            MIST.x = 0.05;
            ray.rotation.y = 0.4 + t * 2.2;
            glide(
              s,
              [120, 260, 2700],
              [380, 300, 2500],
              [NEEDLE.x, 300, NEEDLE.z],
              [NEEDLE.x, 330, NEEDLE.z],
              52,
            )(t);
          },
        },
        {
          s: 5,
          say: 'db_3',
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(CRANE.x, 0, CRANE.z));
          },
          run: t => {
            MIST.x = 0.05;
            ray.rotation.y = 2.6 + t * 0.8;
            s.look(
              v.set(CRANE.x + 34, 136, CRANE.z - 40),
              w.set(CRANE.x - 60, 150, CRANE.z + 200),
              48,
            );
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        g.heights?.lift.stop();
        g.placeCouple(px + 2, pz + 14, 0);
        g.callVehicle('van');
      },
    };
  },
  /** The dust comes down, and so do the people. */
  dust(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = WX,
      z = WZ,
      people = [
        'ped_hoodie_f',
        'ped_worker_m',
        'ped_green_f',
        'ped_denim_m',
        'ped_suit_f',
        'ped_tweed_m',
        'ped_jacket_m',
      ];
    let noor: ReturnType<Scenes['extra']>,
      feet = 0;
    return {
      shots: [
        {
          s: 10,
          say: 'de_1',
          begin: () => {
            s.haze(0.4);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 17.6;
            g.world.sky.invasionTarget = 0;
            g.world.prewarm(v.set(0, 0, 400));
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            MIST.x = 0.05 * (1 - smoothstep(0.1, 0.9, t));
            glide(
              s,
              [1250, 190, -500],
              [900, 150, -200],
              [100, 120, 100],
              [-400, 130, 1400],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 7,
          say: 'de_2',
          begin: () => {
            s.haze(0.8);
            MIST.x = 0;
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            people.forEach((m, i) =>
              s.extra(m, x - 7 - (i % 3) * 1.7, z + 2 + i * 1.3, 2.2),
            );
            noor = s.extra('ped_tee_f', x + 8, z - 5.8, 2.2 + Math.PI, 'noor');
            noor.clip = 'Walk';
            feet = g.world.height(x + 8, z - 5.8);
            g.world.prewarm(me.pos);
          },
          run: (t, dt) => {
            MIST.x = 0;
            const n = noor.npc;
            if (t < 0.8) {
              n.pos.x -= Math.sin(2.2) * 1.3 * dt;
              n.pos.z -= Math.cos(2.2) * 1.3 * dt;
            } else noor.clip = 'Idle';
            s.look(
              v.set(n.pos.x + 2.4, feet + 0.5 + t * 1.1, n.pos.z + 1.6),
              w.set(n.pos.x, feet + 0.25 + t * 1.25, n.pos.z),
              38,
            );
          },
        },
        {
          s: 5,
          say: 'de_3',
          begin: () => {
            noor.npc.pos.set(
              x + 1.7,
              g.world.height(x + 1.7, z - 0.7),
              z - 0.7,
            );
            noor.npc.yaw = 2.2 + Math.PI + 0.5;
            noor.clip = 'Talk';
          },
          run: t => portrait(s, noor.npc, 2.3, -0.5, 1.55, 36)(t),
        },
        {
          s: 4,
          say: 'de_4',
          begin: () => {
            noor.clip = 'Idle';
          },
          run: t => portrait(s, me, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 9,
          say: 'de_5',
          begin: () => {
            noor.clip = 'Talk';
          },
          run: t => portrait(s, noor.npc, 1.9, 0.35, 1.55, 32)(t),
        },
        {
          s: 7.5,
          card: ['Dubai is free', 'Mumbai is next.'],
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(-300, 0, 1200));
          },
          run: t => {
            MIST.x = 0;
            glide(
              s,
              [x - 30, 30, z - 60],
              [x - 300, 240, z - 350],
              [-300, 140, 1300],
              [NEEDLE.x, 280, NEEDLE.z],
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
