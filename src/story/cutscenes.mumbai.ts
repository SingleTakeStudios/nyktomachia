import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {SHIP} from '../world/mothership.ts';
import {LINE} from '../world/mumbai/layout.ts';
import {COURT, FIELD, GATE} from './missions.mumbai.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [GX, GZ] = GATE,
  [CX, CZ] = COURT,
  [FX, FZ] = FIELD,
  CROWD = [
    'ped_hoodie_f',
    'ped_worker_m',
    'ped_tee_f',
    'ped_denim_m',
    'ped_green_f',
    'ped_tweed_m',
  ];

/** What happens in Mumbai. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const FLOODED: Record<
  'monsoon' | 'lasttrain' | 'ebb',
  (s: Scenes) => Cutscene
> = {
  /** A city up to its knees, twenty million people on the roofs, and the woman who sends out their lunch. */
  monsoon(s) {
    const g = s.game;
    let asha: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 8.5,
          say: 'bo_1',
          begin: () => {
            s.haze(0.9);
            g.world.prewarm(v.set(480, 0, 1950));
          },
          run: t => {
            glide(
              s,
              [760, 26, 2120],
              [700, 14, 2060],
              [582, 16, 1995],
              [440, 24, 2003],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 8,
          say: 'bo_2',
          begin: () => {
            s.haze(0.6);
            g.world.prewarm(v.set(-300, 0, -300));
          },
          run: glide(
            s,
            [-1150, 210, 620],
            [-960, 170, 380],
            [-200, 40, -200],
            [X, 330, Z],
            54,
          ),
        },
        {
          s: 9.5,
          say: 'bo_3',
          begin: () => {
            s.haze(1);
            g.world.sky.fill = 0.9;
            asha = s.extra('ped_suit_f', CX, CZ, -1.9, 'asha');
            asha.clip = 'Idle';
            g.world.prewarm(v.set(CX, 0, CZ));
          },
          run: t => portrait(s, asha.npc, 3.2 - t * 0.5, -0.6, 1.55, 40)(t),
        },
        {
          s: 5,
          card: ['Mumbai', 'Mind the step.'],
          begin: () => {
            g.placeCouple(GX, GZ, 3.1);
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
        g.placeCouple(GX, GZ, 3.1);
        g.callVehicle('van');
      },
    };
  },
  /** The 8:12, one month late. */
  lasttrain(s) {
    const g = s.game,
      cars = train(),
      [ax, az] = LINE.from,
      [bx, bz] = LINE.to,
      l = Math.hypot(bx - ax, bz - az),
      ux = (bx - ax) / l,
      uz = (bz - az) / l,
      yaw = Math.atan2(ux, uz),
      y =
        Math.max(
          g.world.collision.ground(ax, az),
          g.world.collision.sea - 0.2,
        ) + 0.3,
      at = (d: number) => cars.position.set(ax + ux * d, y, az + uz * d);
    let asha: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 7,
          say: 'bt_1',
          begin: () => {
            s.haze(0.8);
            g.world.sky.fill = 1;
            g.aliens.clear();
            cars.rotation.y = yaw;
            s.add(cars);
            at(20);
            asha = s.extra('ped_suit_f', CX, CZ, -1.9, 'asha');
            asha.clip = 'Talk';
            g.world.prewarm(v.set(CX, 0, CZ));
            g.audio.play('horn', {vol: 0.4, rate: 0.8});
          },
          run: t => {
            portrait(s, asha.npc, 2.6, 0.45, 1.55, 36)(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 8,
          say: 'bt_2',
          begin: () => {
            g.world.prewarm(v.set(ax, 0, az - 120));
          },
          run: t => {
            at(20 + ease(t) * 130);
            s.look(
              v.set(ax + 26, y + 6.5, az - 150),
              w.set(ax + 1, y + 2.6, az - 70 - t * 60),
              46,
            );
          },
        },
        {
          s: 6.5,
          begin: () => {
            g.world.prewarm(v.set(ax, 0, az - 400));
            g.audio.play('horn', {vol: 0.25, rate: 0.75});
          },
          run: t => {
            at(150 + t * 210);
            const p = cars.position;
            s.look(
              v.set(p.x + 62, y + 58, p.z + 150),
              w.set(p.x, y, p.z - 40),
              50,
            );
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(CX, CZ, 2);
      },
    };
  },
  /** The sea goes home. */
  ebb(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = FX,
      z = FZ;
    let asha: ReturnType<Scenes['extra']>, box: THREE.Object3D;
    return {
      shots: [
        {
          s: 10.5,
          say: 'be_1',
          begin: () => {
            s.haze(0.4);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 17.4;
            g.world.sky.invasionTarget = 0;
            g.world.prewarm(v.set(480, 0, 1950));
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [820, 60, 2200],
              [720, 26, 2090],
              [560, 10, 1980],
              [430, 22, 2003],
              52,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 6.5,
          say: 'be_2',
          begin: () => {
            s.haze(0.9);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            asha = s.extra(
              'ped_suit_f',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'asha',
            );
            asha.clip = 'Talk';
            CROWD.forEach((m, i) =>
              s.extra(m, x - 5 - (i % 3) * 1.4, z + 1 + i * 1.1, 2.2),
            );
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, asha.npc, 2.3, -0.5, 1.55, 36)(t),
        },
        {
          s: 4.4,
          say: 'be_3',
          begin: () => {
            asha.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 5.2,
          say: 'be_4',
          begin: () => {
            asha.clip = 'Talk';
          },
          run: t => portrait(s, asha.npc, 2, 0.35, 1.55, 32)(t),
        },
        {
          s: 13,
          say: 'be_5',
          begin: () => {
            box = tiffin();
            s.add(box);
          },
          run: t => {
            const p = me.pos;
            box.position.set(
              p.x + 1.1,
              p.y +
                1.05 +
                smoothstep(0.35, 0.95, t) * 1.5 +
                Math.sin(t * 14) * 0.03,
              p.z - 0.45,
            );
            box.rotation.set(t * 0.7, t * 1.6, 0);
            s.look(
              v.set(p.x - 1.9 + t * 0.5, p.y + 1.75, p.z - 3),
              w.set(p.x + 0.9, p.y + 1.4 + t * 0.35, p.z - 0.4),
              42,
            );
          },
        },
        {
          s: 7.5,
          card: ['Mumbai is free', 'Shanghai is next.'],
          begin: () => {
            s.haze(0.45);
            g.world.prewarm(v.set(-500, 0, 300));
          },
          run: t => {
            glide(
              s,
              [-900, 70, 1050],
              [-1150, 170, 1150],
              [-480, 20, 100],
              [-900, 40, -900],
              54,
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
/** Five old carriages with open doors, full, and full on the roof. The engine is at +z. */
function train(): THREE.Group {
  const g = new THREE.Group(),
    mat = (c: number, glow = 0) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.6,
        emissive: c,
        emissiveIntensity: glow,
      }),
    box = (
      w0: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      m: THREE.Material,
    ) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w0, h, d), m);
      o.position.set(x, y, z);
      o.castShadow = true;
      g.add(o);
    },
    yellow = mat(0xd9a12e),
    maroon = mat(0x7c2a32),
    light = mat(0xffdf9e, 0.8),
    dark = mat(0x22252a),
    roof = mat(0xb9bcc0),
    shirts = [0xd8503c, 0x3f7fc0, 0xf0c040, 0x3fa070, 0xe8e0d0, 0xb05fa0].map(
      c => mat(c),
    ),
    skin = mat(0x8a5a3c);
  for (let i = 0; i < 6; i++) {
    const z = 8 - i * 19.5;
    box(3, 1.3, 18.6, 0, 1.5, z, maroon);
    box(2.9, 1, 18.4, 0, 2.6, z, light);
    box(3, 0.6, 18.6, 0, 3.35, z, yellow);
    box(2.8, 0.25, 18.7, 0, 3.75, z, roof);
    box(2.4, 0.7, 17, 0, 0.5, z, dark);
    for (let k = -4; k <= 4; k++)
      box(3.04, 1.05, 0.4, 0, 2.6, z + k * 2.1, maroon);
    if (i)
      for (let k = 0; k < 16; k++) {
        const x = ((k * 37) % 5) * 0.5 - 1,
          q = z - 8 + k * 1.05,
          m = shirts[(k + i * 3) % 6]!;
        box(0.42, 0.6, 0.3, x, 4.2, q, m);
        box(0.24, 0.26, 0.24, x, 4.63, q, skin);
        if (k % 4 === 1)
          for (const s of [-1, 1]) {
            box(0.3, 0.7, 0.4, s * 1.6, 2.4, q, shirts[(k + i) % 6]!);
            box(0.22, 0.26, 0.22, s * 1.62, 2.88, q, skin);
          }
      }
  }
  return g;
}
/** Three round steel boxes on top of each other, with a handle. */
function tiffin(): THREE.Group {
  const g = new THREE.Group(),
    steel = new THREE.MeshStandardMaterial({
      color: 0xc8d0d6,
      roughness: 0.25,
      metalness: 0.7,
      emissive: 0x30383c,
    });
  for (let i = 0; i < 3; i++) {
    const o = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.105, 20),
      steel,
    );
    o.position.y = i * 0.115;
    g.add(o);
  }
  const h = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.012, 8, 20, Math.PI),
    steel,
  );
  h.position.y = 0.29;
  g.add(h);
  return g;
}
