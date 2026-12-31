import * as THREE from 'three';
import {Ally} from '../entities/ally.ts';
import {smoothstep} from '../core/math.ts';
import {DECK} from '../world/shipDeck.ts';
import {LAB, RIG, ICE_YARD} from './missions.antarctica.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [YX, YZ] = ICE_YARD,
  [LX, LZ] = LAB,
  [RX, RZ] = RIG,
  [PX, PZ] = DECK.plans,
  [LIFT, LIFTZ] = DECK.lift;

/** What happens in Antarctica. */
export const BENEATH: Record<
  'white' | 'shaft' | 'elders' | 'daylight' | 'icebreak',
  (s: Scenes) => Cutscene
> = {
  /** Nothing, for a long time, and a man who likes it. */
  white(s) {
    const g = s.game;
    let hal: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 11,
          say: 'uo_1',
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(-900, 0, 1200));
          },
          run: t => {
            glide(
              s,
              [-1700, 60, 1700],
              [-1350, 46, 1350],
              [-300, 30, 200],
              [0, 30, 0],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 9.5,
          say: 'uo_2',
          begin: () => {
            s.haze(0.5);
            g.world.prewarm(v.set(484, 0, 815));
          },
          run: t => {
            const y = g.world.height(484, 815);
            glide(
              s,
              [492, y + 3, 826],
              [497, y + 4.5, 830],
              [482, y + 3, 811],
              [440, y - 14, 730],
              46,
            )(t);
          },
        },
        {
          s: 9.5,
          say: 'uo_3',
          begin: () => {
            s.haze(1);
            g.world.sky.fill = 1;
            hal = s.extra('ped_tweed_m', LX, LZ, 0.8, 'halvor');
            hal.clip = 'Look';
            g.world.prewarm(v.set(LX, 0, LZ));
          },
          run: t => portrait(s, hal.npc, 3.2 - t * 0.5, -0.5, 1.55, 40)(t),
        },
        {
          s: 5,
          card: ['Antarctica', 'Nothing was taken here.'],
          begin: () => {
            g.placeCouple(YX, YZ, -1.4);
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
        g.placeCouple(YX, YZ, -1.4);
        g.callVehicle('van');
      },
    };
  },
  /** The drill goes through, and there is no water. */
  shaft(s) {
    const g = s.game,
      me = g.player,
      you = g.partner;
    let hal: ReturnType<Scenes['extra']>;
    const y = () => g.world.height(RX, RZ);
    return {
      shots: [
        {
          s: 6.5,
          say: 'us_1',
          begin: () => {
            s.haze(0.9);
            g.world.sky.fill = 1;
            g.aliens.clear();
            me.teleport(RX - 1.6, RZ - 6, Math.PI);
            you.teleport(RX + 0.4, RZ - 5.6, Math.PI);
            hal = s.extra('ped_tweed_m', RX + 3, RZ - 7, -2.1, 'halvor');
            hal.clip = 'Talk';
            g.world.prewarm(me.pos);
            g.audio.play('explosion', {vol: 0.25, rate: 0.5});
          },
          run: t => {
            s.look(
              v.set(RX + 7 - t * 2, y() + 2, RZ + 1),
              w.set(RX, y() + 1.4 + t * 0.5, RZ - 9),
              46,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 7.5,
          say: 'us_2',
          run: t => portrait(s, hal.npc, 2.3, 0.4, 1.55, 36)(t),
        },
        {
          s: 4,
          say: 'us_3',
          run: t => {
            portrait(s, you, 2.3, -0.4, 1.55, 36)(t);
            g.renderer.set('fade', smoothstep(0.75, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(RX, RZ, Math.PI);
      },
    };
  },
  /** The one who has kept the watch, and what the first report did not say. */
  elders(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      crew: Ally[] = [],
      y = () => g.world.height(PX, PZ),
      live = (dt: number) => {
        for (const c of crew) c.update(dt);
      };
    const face =
      (d: number, side: number, fov: number) => (t: number, dt: number) => {
        live(dt);
        s.look(
          v.set(PX + side + t * 0.2, y() + 1.5, PZ + 5 - d + t * 0.3),
          w.set(PX, y() + 1.2, PZ + 5),
          fov,
        );
      };
    return {
      shots: [
        {
          s: 8,
          say: 'ul_1',
          begin: () => {
            g.world.sky.fill = 1;
            me.teleport(PX - 0.9, PZ - 5, 0);
            you.teleport(PX + 0.9, PZ - 5.4, 0);
            for (const [x, z] of [
              [0, 5],
              [-4, 6.5],
              [4.4, 6.2],
              [-6.5, 5],
            ] as const) {
              const c = new Ally(g.assets);
              c.clip = 'Rest';
              s.add(c.rig.root);
              c.place(PX + x, y(), PZ + z, Math.PI);
              crew.push(c);
            }
            g.audio.play('alien_call', {vol: 0.3, rate: 0.5});
          },
          run: (t, dt) => {
            live(dt);
            s.look(
              v.set(PX - 3.4 + t, y() + 2.1, PZ - 9.4),
              w.set(PX, y() + 1.5, PZ + 4),
              48,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 4,
          say: 'ul_2',
          run: (t, dt) => {
            live(dt);
            portrait(s, you, 2.2, 0.5, 1.55, 36)(t);
          },
        },
        {s: 16, say: 'ul_3', run: face(3, 0.7, 38)},
        {s: 13, say: 'ul_4', run: face(2.6, -0.8, 34)},
        {
          s: 4.5,
          say: 'ul_5',
          run: (t, dt) => {
            live(dt);
            portrait(s, me, 2.2, -0.5, 1.55, 36)(t);
          },
        },
        {
          s: 14,
          say: 'ul_6',
          run: (t, dt) => {
            face(2.4, 0.5, 32)(t, dt);
            g.renderer.set('fade', smoothstep(0.94, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(DECK.hall[0], DECK.hall[1] + 34, Math.PI);
      },
    };
  },
  /** Up the shaft again. */
  daylight(s) {
    const g = s.game;
    return {
      shots: [
        {
          s: 3.4,
          begin: () => {
            g.placeCouple(LIFT, LIFTZ + 1, Math.PI);
            g.audio.play('overdrive', {vol: 0.2, rate: 0.5});
          },
          run: t => {
            const y = g.world.height(LIFT, LIFTZ);
            s.look(
              v.set(LIFT + 2.6, y + 1.8 + t, LIFTZ + 9),
              w.set(LIFT, y + 1.6 + t * 1.4, LIFTZ),
              46,
            );
            g.renderer.set('fade', smoothstep(0.6, 1, t));
          },
        },
      ],
      end: () => {
        g.deck.go(null);
        g.placeCouple(RX, RZ, Math.PI);
      },
    };
  },
  /** Forty thousand years of ice, and then none. */
  icebreak(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      ship = oldShip(),
      rx = -1050,
      rz = 2080,
      X = RX,
      Z = RZ;
    let hal: ReturnType<Scenes['extra']>,
      clock = 0;
    const rise = (y: number, dt: number) => {
      clock += dt;
      ship.position.set(rx, y, rz);
      ship.rotation.y = clock * 0.05;
    };
    return {
      shots: [
        {
          s: 9.5,
          say: 'ue_1',
          begin: () => {
            s.haze(0.4);
            g.aliens.clear();
            s.add(ship);
            g.world.prewarm(v.set(rx, 0, rz));
            g.audio.play('explosion', {vol: 0.7, rate: 0.4});
          },
          run: (t, dt) => {
            rise(-46 + ease(t) * 86, dt);
            const k = Math.sin(clock * 40) * 0.25 * (1 - t);
            if (Math.random() < dt * 26 && t < 0.75) {
              const a = Math.random() * 6.283;
              g.fx.emit(
                v.set(rx + Math.sin(a) * 120, 2, rz + Math.cos(a) * 120),
                w.set(0, 9, 0).clone(),
                {life: 2.4, s0: 9, s1: 34, color: 0xdfeaf4, power: 1},
              );
            }
            s.look(
              v.set(rx + 330 - t * 30, 26 + k + t * 10, rz - 220),
              w.set(rx, 8 + ease(t) * 34, rz),
              52,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 11,
          say: 'ue_2',
          begin: () => {
            s.haze(0.6);
            g.world.sky.fill = 1;
            me.teleport(X - 0.8, Z, -2.2);
            you.teleport(X + 0.9, Z + 0.5, -2.2);
            hal = s.extra('ped_tweed_m', X + 2.8, Z + 0.2, -2.3, 'halvor');
            hal.clip = 'Look';
            g.world.prewarm(me.pos);
          },
          run: (t, dt) => {
            rise(60 + t * 60, dt);
            const y = g.world.height(X, Z);
            s.look(
              v.set(X + 4.2, y + 1.7, Z + 6.4),
              w.set(X - 6, y + 4 + t * 3, Z - 3),
              50,
            );
          },
        },
        {
          s: 6,
          say: 'ue_3',
          begin: () => {
            hal.clip = 'Talk';
          },
          run: (t, dt) => {
            rise(130 + t * 60, dt);
            portrait(s, hal.npc, 2.2, -0.4, 1.55, 36)(t);
          },
        },
        {
          s: 5.5,
          say: 'ue_4',
          run: (t, dt) => {
            rise(200 + t * 90, dt);
            portrait(s, you, 2.2, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 8,
          card: ['Antarctica is free', 'Rio de Janeiro is next.'],
          begin: () => {
            s.haze(0.3);
          },
          run: (t, dt) => {
            rise(300 + t * t * 1900, dt);
            s.look(v.set(-300, 40, 1500), w.set(rx, 200 + t * 500, rz), 56);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.world.sky.hour = 12;
        g.placeCouple(X, Z, -2.2);
        g.callVehicle('van');
      },
    };
  },
};
/** Older than theirs, and gentler: a shell of pale stone with warm light in its grooves. */
function oldShip(): THREE.Group {
  const g = new THREE.Group(),
    shell = new THREE.MeshStandardMaterial({
      color: 0x9db4c0,
      roughness: 0.55,
      metalness: 0.25,
    }),
    glow = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.4, 1.5, 0.6),
      fog: false,
    }),
    profile = [
      [0, 26],
      [34, 24],
      [72, 15],
      [108, 3],
      [112, -1],
      [100, -8],
      [58, -17],
      [0, -20],
    ].map(([x, y]) => new THREE.Vector2(x, y));
  const hull = new THREE.Mesh(
    new THREE.LatheGeometry(profile.reverse(), 72),
    shell,
  );
  hull.castShadow = true;
  g.add(hull);
  for (const [r, y] of [
    [111, 0.6],
    [73, 15.2],
    [36, 24],
  ] as const) {
    const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.7, 6, 96), glow);
    o.rotation.x = Math.PI / 2;
    o.position.y = y;
    g.add(o);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2,
      o = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 30), glow);
    o.position.set(Math.sin(a) * 90, 9.6, Math.cos(a) * 90);
    o.rotation.set(0.32, a, 0, 'YXZ');
    g.add(o);
  }
  return g;
}
