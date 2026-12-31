import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {SHIP} from '../world/mothership.ts';
import {PYRE} from '../world/xanthi/layout.ts';
import {BAND, CLOCK} from './missions.xanthi.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [SX, SZ] = BAND,
  [CX, CZ] = CLOCK,
  TOWER = [35, -290] as const,
  PAPER = [0xe8453c, 0xffc83d, 0x35a7e0, 0x5cc45a, 0xf27fc2, 0xf5f0e2];

/** What happens in Xanthi. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const CARNIVAL: Record<'hush' | 'encore', (s: Scenes) => Cutscene> = {
  /** A town like an old film: grey, moving, and without a sound. */
  hush(s) {
    const g = s.game;
    let master: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 7.5,
          say: 'xs_1',
          begin: () => {
            s.haze(0.5);
            g.world.prewarm(v.set(200, 0, 200));
          },
          run: t => {
            glide(
              s,
              [900, 330, 1500],
              [330, 230, 420],
              [X - 60, 160, Z + 300],
              [X - 80, 260, Z],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 7.5,
          say: 'xs_2',
          begin: () => {
            s.haze(0.7);
            g.world.prewarm(v.set(60, 0, -700));
          },
          run: glide(
            s,
            [150, 150, -560],
            [96, 128, -640],
            [40, 100, -760],
            [X - 40, 300, Z],
            58,
          ),
        },
        {
          s: 6,
          say: 'xs_3',
          begin: () => {
            s.haze(1);
            g.world.sky.fill = 0.9;
            master = s.extra('ped_tweed_m', CX, CZ, 0.6, 'iordanis');
            master.clip = 'Idle';
            g.world.prewarm(v.set(CX, 0, CZ));
          },
          run: t => portrait(s, master.npc, 3.2, -0.8, 1.6, 40)(t),
        },
        {
          s: 5,
          card: ['Xanthi', 'They hunt by ear. Keep it down.'],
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
  /** Sound and colour come home, the straw king burns, and somebody has lost half a city. */
  encore(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = CX,
      z = CZ,
      people = [
        'ped_hoodie_f',
        'ped_worker_m',
        'ped_suit_f',
        'ped_denim_m',
        'ped_green_f',
        'ped_jacket_m',
        'ped_tee_f',
      ];
    let master: ReturnType<Scenes['extra']>,
      due = 0;
    const paper = (
      cx: number,
      cy: number,
      cz: number,
      r: number,
      dt: number,
    ) => {
      due += dt * 90;
      for (; due > 1; due--)
        g.fx.emit(
          w.set(
            cx + (Math.random() - 0.5) * r * 2,
            cy + Math.random() * 3,
            cz + (Math.random() - 0.5) * r * 2,
          ),
          new THREE.Vector3(
            (Math.random() - 0.5) * 1.6,
            -0.6,
            (Math.random() - 0.5) * 1.6,
          ),
          {
            life: 5,
            s0: 0.15,
            s1: 0.15,
            color: PAPER[Math.floor(Math.random() * PAPER.length)]!,
            solid: 1,
            g: 0.25,
            drag: 0.6,
          },
        );
    };
    const fire = (dt: number) => {
      const y = g.world.height(PYRE.x, PYRE.z);
      due += dt * 95;
      for (; due > 1; due--)
        g.fx.emit(
          w.set(
            PYRE.x + (Math.random() - 0.5) * 2.4,
            y + 0.6 + Math.random() * 4.4,
            PYRE.z + (Math.random() - 0.5) * 2.4,
          ),
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.7,
            2.6 + Math.random() * 2,
            (Math.random() - 0.5) * 0.7,
          ),
          {
            life: 1.1,
            s0: 2.6,
            s1: 0.5,
            color: Math.random() < 0.35 ? 0xffb030 : 0xff5a14,
            power: 0.9,
          },
        );
    };
    return {
      shots: [
        {
          s: 9,
          say: 'xe_1',
          begin: () => {
            s.haze(0.45);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 18.4;
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [430, 230, -1180],
              [260, 190, -720],
              [40, 100, -600],
              [TOWER[0], 96, TOWER[1]],
              54,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 5.5,
          say: 'xe_2',
          begin: () => {
            s.haze(0.9);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, -1.4);
            you.teleport(x + 0.1, z + 1.3, -1.4);
            master = s.extra('ped_tweed_m', x - 2.5, z + 0.9, 1.6, 'iordanis');
            master.clip = 'Talk';
            people.forEach((m, i) =>
              s.extra(m, x + 3 + (i % 3) * 1.5, z - 3 + i * 1.2, -1.4),
            );
            g.world.prewarm(me.pos);
          },
          run: (t, dt) => {
            paper(x - 1.5, me.pos.y + 3.4, z, 5, dt);
            portrait(s, master.npc, 2.2, -0.5, 1.6, 36)(t);
          },
        },
        {
          s: 3.4,
          say: 'xe_3',
          begin: () => {
            master.clip = 'Idle';
          },
          run: (t, dt) => {
            paper(x, me.pos.y + 3.4, z, 5, dt);
            portrait(s, you, 2.4, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 7,
          say: 'xe_4',
          begin: () => {
            g.world.sky.hour = 20.3;
            due = 0;
            people.forEach((m, i) => {
              const a = i * 0.75 + 0.4;
              s.extra(
                m,
                PYRE.x + Math.sin(a) * 8,
                PYRE.z + Math.cos(a) * 8,
                a + Math.PI,
              );
            });
            g.world.prewarm(v.set(PYRE.x, 0, PYRE.z));
          },
          run: (t, dt) => {
            fire(dt);
            const y = g.world.height(PYRE.x, PYRE.z);
            glide(
              s,
              [PYRE.x + 5, y + 2, PYRE.z + 15],
              [PYRE.x - 6, y + 4, PYRE.z + 17],
              [PYRE.x, y + 3.4, PYRE.z],
              [PYRE.x, y + 4.4, PYRE.z],
              48,
            )(t);
          },
        },
        {
          s: 11.5,
          say: 'xe_6',
          card: [
            'Two hearing aids',
            'One ear each, and every language in the world.',
          ],
          begin: () => {
            master.clip = 'Talk';
            g.world.prewarm(v.set(x, 0, z));
          },
          run: (t, dt) => {
            paper(x - 1.5, me.pos.y + 3.4, z, 5, dt);
            portrait(s, master.npc, 2.1 - t * 0.3, 0.4, 1.6, 34)(t);
          },
        },
        {
          s: 3,
          say: 'xe_7',
          begin: () => {
            master.clip = 'Idle';
          },
          run: (t, dt) => {
            paper(x, me.pos.y + 3.4, z, 5, dt);
            portrait(s, you, 2.3, -0.45, 1.55, 36)(t);
          },
        },
        {
          s: 9,
          say: 'xe_8',
          begin: () => {
            master.clip = 'Talk';
          },
          run: (t, dt) => {
            paper(x - 1.5, me.pos.y + 3.4, z, 5, dt);
            portrait(s, master.npc, 2.2, -0.45, 1.6, 36)(t);
          },
        },
        {
          s: 7.5,
          say: 'xe_5',
          begin: () => {
            master.clip = 'Talk';
            g.world.prewarm(v.set(x, 0, z));
          },
          run: (t, dt) => {
            paper(x - 1.5, me.pos.y + 3.4, z, 5, dt);
            portrait(s, master.npc, 1.9, 0.35, 1.6, 32)(t);
          },
        },
        {
          s: 7.5,
          card: ['Xanthi is free', 'Istanbul is next.'],
          run: (t, dt) => {
            fire(dt);
            const y = g.world.height(x, z);
            glide(
              s,
              [x + 9, y + 3, z + 6],
              [x + 80, y + 70, z + 150],
              [x, y + 3, z],
              [TOWER[0], 110, TOWER[1] - 200],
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
        g.placeCouple(x, z, -2.5);
        g.callVehicle('van');
      },
    };
  },
};
