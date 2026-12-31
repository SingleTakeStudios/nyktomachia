import {AnimalKind} from '../core/enums.ts';
import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {Ally} from '../entities/ally.ts';
import {HERDS} from '../world/nairobi/layout.ts';
import type {Beast} from '../world/nairobi/herd.ts';
import {
  CITY_SQUARE,
  CLINIC,
  ELEPHANTS,
  MEADOW,
  UHURU,
} from './missions.nairobi.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [SX, SZ] = CITY_SQUARE,
  [CX, CZ] = CLINIC,
  [EX, EZ] = ELEPHANTS,
  [MX, MZ] = MEADOW,
  [UX, UZ] = UHURU,
  [, , , , G] = HERDS,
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
/** Some of Eldri's people, at places in the scene. */
const visitors = (
  s: Scenes,
  at: readonly (readonly [number, number, number])[],
) => {
  const g = s.game,
    l = at.map(([x, z, yaw], i) => {
      const a = new Ally(g.assets, 1 + (i % 3) * 0.05);
      s.add(a.rig.root);
      a.place(x, g.world.height(x, z), z, yaw);
      return a;
    });
  return {
    l,
    live: (dt: number) => {
      for (const a of l) a.update(dt);
    },
  };
};
const go = (
  s: Scenes,
  b: Beast,
  x: number,
  z: number,
  yaw: number,
  speed: number,
) => {
  b.x = x;
  b.z = z;
  b.y = s.game.world.height(x, z);
  b.yaw = yaw;
  b.speed = speed;
};

/** What happens in Nairobi. */
export const WAKING: Record<
  'ranks' | 'visitors' | 'stampede' | 'frogs',
  (s: Scenes) => Cutscene
> = {
  /** Side by side, and all looking the same way. */
  ranks(s) {
    const g = s.game,
      gx = G!.x,
      gz = G!.z;
    let kam: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 11,
          say: 'wo_1',
          begin: () => {
            s.haze(0.35);
            g.herd?.settle();
            g.world.sky.hour = 17;
            g.world.prewarm(v.set(-300, 0, 0));
          },
          run: t => {
            glide(
              s,
              [900, 230, 700],
              [500, 190, 560],
              [-200, 60, -300],
              [-300, 90, -300],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 10,
          say: 'wo_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(gx, 0, gz));
          },
          run: t => {
            const y = g.world.height(gx, gz);
            s.look(
              v.set(gx - 13 + t * 3, y + 1.3, gz + 13),
              w.set(gx - 1 + t * 2, y + 3.6, gz),
              48,
            );
          },
        },
        {
          s: 9.5,
          say: 'wo_3',
          begin: () => {
            g.world.prewarm(v.set(CX, 0, CZ));
            kam = s.extra('ped_tweed_m', CX, CZ, 0.5, 'kamau');
            kam.clip = 'Look';
          },
          run: t => portrait(s, kam.npc, 3.4 - t * 0.9, 0.4, 1.55, 42)(t),
        },
        {
          s: 5,
          card: ['Nairobi', 'It is very quiet for a city with lions.'],
          begin: () => {
            g.placeCouple(SX, SZ, 4.2);
            g.world.prewarm(g.player.pos);
          },
          run: t => {
            const p = g.player.pos,
              a = g.player.yaw - 0.8 - t * 0.25;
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
        g.herd?.settle();
        g.placeCouple(SX, SZ, 4.2);
        g.callVehicle('van');
      },
    };
  },
  /** An elephant decides. */
  visitors(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = EX + 4,
      z = EZ + 26;
    let who: ReturnType<typeof visitors>, kam: ReturnType<Scenes['extra']>;
    const herd = (b: Beast) => {
        if (b.kind !== AnimalKind.Elephant) {
          b.speed = 0;
          return;
        }
        go(
          s,
          b,
          x + 13 + (b.i % 3) * 5.4,
          z - 7 + Math.floor(b.i / 3) * 5.6,
          -1.9 + Math.sin(b.i) * 0.4,
          0,
        );
      },
      face =
        (d: number, side: number, up: number, fov: number) => (t: number) => {
          const a = who.l[0]!,
            q = a.yaw + side;
          s.look(
            v.set(
              a.pos.x + Math.sin(q) * d,
              a.pos.y + up,
              a.pos.z + Math.cos(q) * d,
            ),
            w.set(a.pos.x, a.pos.y + 1.55 + t * 0.05, a.pos.z),
            fov,
          );
        };
    return {
      shots: [
        {
          s: 9.5,
          say: 'wv_1',
          begin: () => {
            s.haze(0.6);
            g.aliens.clear();
            g.world.sky.hour = 17.8;
            g.world.sky.fill = 1.1;
            g.world.prewarm(v.set(x, 0, z));
            me.teleport(x - 2, z + 4, 2.4);
            you.teleport(x - 3.6, z + 3.2, 2.4);
            if (g.herd) g.herd.act = herd;
            who = visitors(s, [
              [x + 4.6, z - 2, -0.9],
              [x + 7.4, z - 4.6, -0.9],
              [x + 8, z - 1, -1],
              [x + 6.4, z - 7, -0.8],
            ]);
          },
          run: (t, dt) => {
            who.live(dt);
            const y = g.world.height(x, z);
            s.look(
              v.set(x - 5.6, y + 1.9, z + 6.8 - t),
              w.set(x + 7, y + 1.9, z - 3),
              50,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 5.5,
          say: 'wv_2',
          run: (t, dt) => {
            who.live(dt);
            portrait(s, you, 2.5, 0.5, 1.55, 38)(t);
          },
        },
        {
          s: 13,
          say: 'wv_3',
          run: (t, dt) => {
            who.live(dt);
            face(4.4, 0.4, 1.7, 38)(t);
          },
        },
        {
          s: 7.5,
          say: 'wv_4',
          begin: () => {
            kam = s.extra('ped_tweed_m', x + 1.6, z + 2.6, 2.2, 'kamau');
            kam.clip = 'Talk';
          },
          run: (t, dt) => {
            who.live(dt);
            portrait(s, kam.npc, 2.5, -0.4, 1.55, 38)(t);
          },
        },
        {
          s: 9,
          say: 'wv_5',
          begin: () => {
            kam.clip = 'Idle';
          },
          run: (t, dt) => {
            who.live(dt);
            face(4, -0.45, 1.7, 36)(t);
            g.renderer.set('fade', smoothstep(0.9, 1, t));
          },
        },
      ],
      end: () => {
        g.herd?.settle();
        g.placeCouple(x - 2, z + 4, 2.4);
      },
    };
  },
  /** Everything with hooves, paws or a horn. */
  stampede(s) {
    const g = s.game,
      dx = Math.sin(-2.6),
      dz = Math.cos(-2.6);
    let who: ReturnType<typeof visitors>,
      run = 0;
    const ROW: Record<string, number> = {
        zebra: 0,
        lion: 1,
        giraffe: 2,
        rhino: 3,
        elephant: 4,
      },
      from = [MX + 40, MZ + 78] as const;
    const wave = (b: Beast, dt: number) => {
      const q = ((b.i % 7) - 3) * 4.6 + Math.sin(b.i * 3 + ROW[b.kind]!) * 1.4,
        back = ROW[b.kind]! * 13 + Math.floor(b.i / 7) * 5,
        d = run * 13 - back;
      go(
        s,
        b,
        from[0] + dx * d + dz * q,
        from[1] + dz * d - dx * q,
        Math.atan2(dx, dz),
        12,
      );
      void dt;
    };
    return {
      shots: [
        {
          s: 8.5,
          say: 'wf_1',
          begin: () => {
            s.haze(0.5);
            g.world.sky.fill = 1;
            g.aliens.clear();
            g.world.prewarm(v.set(MX, 0, MZ));
            run = -0.6;
            if (g.herd) g.herd.act = wave;
            who = visitors(s, [
              [MX - 9, MZ + 6, 0.7],
              [MX - 12, MZ + 9, 0.8],
            ]);
            g.placeCouple(MX - 6, MZ + 4, 0.6);
          },
          run: (t, dt) => {
            run += dt * 0.75;
            who.live(dt);
            g.fx.shake = Math.max(g.fx.shake, 0.25 * t);
            const y = g.world.height(MX, MZ);
            s.look(
              v.set(MX - 9, y + 3.4, MZ - 3),
              w.set(MX + 14, y + 2.4, MZ + 40),
              50,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
            if (Math.random() < dt * 2.4)
              g.audio.play('step_heavy', {vol: 0.5 * t, rate: 0.6});
          },
        },
        {
          s: 7,
          begin: () => {
            run = 1;
          },
          run: (_t, dt) => {
            run += dt;
            g.fx.shake = Math.max(g.fx.shake, 0.5);
            const d = run * 13 - 30,
              x = from[0] + dx * d,
              z = from[1] + dz * d;
            s.look(
              v.set(x + 24, g.world.height(x, z) + 7, z + 6),
              w.set(x + dx * 8, g.world.height(x, z) + 2, z + dz * 8),
              54,
            );
            if (Math.random() < dt * 7)
              g.audio.play('step_heavy', {vol: 0.8, rate: 0.55});
          },
        },
        {
          s: 7.5,
          say: 'wf_2',
          begin: () => {
            s.haze(0.35);
            run = 3.2;
          },
          run: (t, dt) => {
            run += dt * 0.9;
            g.fx.shake = Math.max(g.fx.shake, 0.3);
            const d = run * 13 - 26,
              x = from[0] + dx * d,
              z = from[1] + dz * d;
            s.look(
              v.set(x + 30, g.world.height(x, z) + 15 + t * 9, z + 34),
              w.set(x + dx * 14, g.world.height(x, z) + 3 + t * 6, z + dz * 14),
              56,
            );
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.herd?.settle();
        g.placeCouple(MX, MZ, 3.5);
      },
    };
  },
  /** Somebody starts. And then nobody can stop. */
  frogs(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = UX + 6,
      z = UZ;
    let kam: ReturnType<Scenes['extra']>, who: ReturnType<typeof visitors>;
    const graze = (b: Beast) => {
      const a = b.i * 2.4 + b.herd,
        r = 26 + b.herd * 13 + (b.i % 4) * 4;
      go(
        s,
        b,
        x + Math.sin(a * 0.35 + 2.6) * r,
        z + Math.cos(a * 0.35 + 2.6) * r,
        a,
        0,
      );
    };
    return {
      shots: [
        {
          s: 11.5,
          say: 'we_1',
          begin: () => {
            s.haze(0.45);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 18.3;
            g.world.sky.invasionTarget = 0;
            g.world.sky.fill = 1.1;
            g.world.prewarm(v.set(x, 0, z));
            if (g.herd) g.herd.act = graze;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            for (let i = 0; i < 10; i++) {
              const e = s.extra(
                CROWD[i % 8]!,
                x - 8 + (i % 5) * 2.6,
                z + 6 + Math.floor(i / 5) * 2.6,
                2.6 + (i % 5) * 0.3,
              );
              e.clip = i % 3 ? 'Look' : 'Cheer';
            }
            who = visitors(s, [
              [x + 3.4, z + 2.4, -2.3],
              [x + 5, z + 4.2, -2.4],
              [x - 5, z + 4, 2.6],
            ]);
          },
          run: (t, dt) => {
            who.live(dt);
            g.world.sky.invasion = 1 - ease(t);
            const y = g.world.height(x, z);
            s.look(
              v.set(x + 12 - t * 6, y + 2, z + 14),
              w.set(x - 4, y + 2.6 + t * 2, z - 20),
              56,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 7.5,
          say: 'we_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.invasion = 0;
            kam = s.extra(
              'ped_tweed_m',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'kamau',
            );
            kam.clip = 'Talk';
            g.world.prewarm(me.pos);
          },
          run: (t, dt) => {
            who.live(dt);
            portrait(s, kam.npc, 2.4, -0.5, 1.55, 36)(t);
          },
        },
        {
          s: 5,
          say: 'we_3',
          begin: () => {
            kam.clip = 'Idle';
          },
          run: (t, dt) => {
            who.live(dt);
            portrait(s, me, 2.4, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 9.5,
          say: 'we_4',
          run: (_t, dt) => {
            who.live(dt);
            const a = who.l[0]!,
              q = a.yaw + 0.4;
            s.look(
              v.set(
                a.pos.x + Math.sin(q) * 4.3,
                a.pos.y + 1.8,
                a.pos.z + Math.cos(q) * 4.3,
              ),
              w.set(a.pos.x, a.pos.y + 1.55, a.pos.z),
              36,
            );
          },
        },
        {
          s: 13,
          say: 'we_5',
          begin: () => {
            kam.clip = 'Talk';
            g.world.sky.hour = 19.4;
          },
          run: (t, dt) => {
            who.live(dt);
            portrait(s, kam.npc, 2.2 - t * 0.5, 0.35, 1.55, 34)(t);
          },
        },
        {
          s: 7.5,
          card: ['Nairobi is free', 'Cairo is next.'],
          begin: () => {
            s.haze(0.2);
            g.world.prewarm(v.set(200, 0, -300));
          },
          run: (t, dt) => {
            who.live(dt);
            glide(
              s,
              [-560, 130, 420],
              [-520, 190, 470],
              [200, 90, -200],
              [260, 110, -260],
              52,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.herd?.settle();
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
