import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {Ally} from '../entities/ally.ts';
import {SHIP} from '../world/mothership.ts';
import {DOG, OFFICE, SHRINE, UNDERNEATH} from './missions.tokyo.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [DX, DZ] = DOG,
  [OX, OZ] = OFFICE,
  [SX, SZ] = SHRINE,
  [UX, UZ] = UNDERNEATH,
  CROWD = [
    'ped_hoodie_f',
    'ped_worker_m',
    'ped_tee_f',
    'ped_denim_m',
    'ped_green_f',
    'ped_jacket_m',
    'ped_suit_f',
    'ped_tweed_m',
  ];

/** What happens in Tokyo. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const FORGOTTEN: Record<
  'nobody' | 'wall' | 'asks' | 'recalled',
  (s: Scenes) => Cutscene
> = {
  /** Everybody waits, and nobody knows for what. */
  nobody(s) {
    const g = s.game,
      y = (x: number, z: number) => g.world.height(x, z);
    let haru: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 11,
          say: 'jo_1',
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(1700, 0, 500));
          },
          run: t => {
            glide(
              s,
              [1560, 190, 1120],
              [1700, 170, 980],
              [1960, 150, 640],
              [X + 500, 330, Z],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 8.5,
          say: 'jo_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 0.9;
            g.world.prewarm(v.set(DX, 0, DZ));
            CROWD.forEach((m, i) => {
              const e = s.extra(
                m,
                DX + 3 + (i % 4) * 1.5,
                DZ + 3 + Math.floor(i / 4) * 1.7 + (i % 3) * 0.3,
                2.2 + Math.sin(i * 7) * 0.5,
              );
              e.clip = i % 3 ? 'Idle' : 'Look';
            });
          },
          run: t =>
            s.look(
              v.set(
                DX + 10.5 - t * 1.5,
                y(DX + 9, DZ + 9) + 1.7,
                DZ + 9.5 + t * 0.6,
              ),
              w.set(DX + 4, y(DX, DZ) + 1.3, DZ + 3),
              44,
            ),
        },
        {
          s: 7.5,
          say: 'jo_3',
          begin: () => {
            haru = s.extra('ped_suit_m', OX, OZ, -2.2, 'haru');
            haru.clip = 'Idle';
          },
          run: t => portrait(s, haru.npc, 3.1 - t * 0.6, -0.6, 1.5, 40)(t),
        },
        {
          s: 5,
          card: ['Tokyo', 'You have been here before. Probably not.'],
          begin: () => {
            g.placeCouple(DX, DZ, 2.2);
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
        g.placeCouple(DX, DZ, 2.2);
        g.callVehicle('van');
      },
    };
  },
  /** Photographs, and people who look for themselves. */
  wall(s) {
    const g = s.game,
      y = g.world.height(OX, OZ),
      board = photographs(),
      a = -2.2;
    let haru: ReturnType<Scenes['extra']>;
    const bx = OX - Math.sin(a) * 2.4,
      bz = OZ - Math.cos(a) * 2.4;
    return {
      shots: [
        {
          s: 10,
          say: 'jw_1',
          begin: () => {
            s.haze(0.7);
            g.aliens.clear();
            g.world.sky.fill = 1;
            board.position.set(bx, y, bz);
            board.rotation.y = a;
            s.add(board);
            CROWD.forEach((m, i) => {
              const k = (i - 3.5) * 0.95,
                e = s.extra(
                  m,
                  bx + Math.sin(a) * (2.6 + (i % 3) * 0.9) + Math.cos(a) * k,
                  bz + Math.cos(a) * (2.6 + (i % 3) * 0.9) - Math.sin(a) * k,
                  a + Math.PI,
                );
              e.clip = i % 2 ? 'Look' : 'Idle';
            });
            g.world.prewarm(v.set(OX, 0, OZ));
          },
          run: t => {
            s.look(
              v.set(
                bx + Math.sin(a + 0.5 - t * 0.35) * (9 - t * 2.4),
                y + 2.5 - t * 0.5,
                bz + Math.cos(a + 0.5 - t * 0.35) * (9 - t * 2.4),
              ),
              w.set(bx, y + 1.7, bz),
              44,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 9,
          say: 'jw_2',
          begin: () => {
            haru = s.extra(
              'ped_suit_m',
              bx + Math.sin(a) * 1.1 + Math.cos(a) * 0.4,
              bz + Math.cos(a) * 1.1 - Math.sin(a) * 0.4,
              a + 0.7,
              'haru',
            );
            haru.clip = 'Talk';
          },
          run: t => {
            portrait(s, haru.npc, 1.9 - t * 0.2, -0.35, 1.55, 36)(t);
            g.renderer.set('fade', smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(OX, OZ, a);
      },
    };
  },
  /** One of them wants to get off. */
  asks(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = SX,
      z = SZ,
      a = Math.PI;
    let one: Ally;
    const tx = x + Math.sin(a) * 6,
      tz = z + Math.cos(a) * 6,
      y = g.world.height(tx, tz),
      live = (dt: number) => one.update(dt),
      face =
        (d: number, side: number, fov: number) => (t: number, dt: number) => {
          live(dt);
          s.look(
            v.set(
              tx + Math.sin(a + Math.PI + side) * (d - t * 0.3),
              y + 1.45,
              tz + Math.cos(a + Math.PI + side) * (d - t * 0.3),
            ),
            w.set(tx, y + 1.15, tz),
            fov,
          );
        };
    return {
      shots: [
        {
          s: 7,
          say: 'ja_1',
          begin: () => {
            s.haze(1.1);
            g.world.sky.fill = 1;
            g.aliens.clear();
            me.teleport(x, z, a);
            you.teleport(x - 1.4, z + 0.5, a);
            one = new Ally(g.assets);
            one.clip = 'Walk';
            s.add(one.rig.root);
            one.place(tx, y, tz - 4, a + Math.PI);
            g.world.prewarm(me.pos);
            g.audio.play('alien_call', {vol: 0.35, rate: 0.6});
          },
          run: (t, dt) => {
            one.pos.z = tz - 4 * (1 - smoothstep(0, 0.6, t));
            if (t > 0.6) one.clip = 'Rest';
            live(dt);
            s.look(
              v.set(x + 2.6, g.world.height(x, z) + 1.9, z + 3.2),
              w.set(tx, y + 1.1, tz),
              42,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 3.4,
          say: 'ja_2',
          run: (t, dt) => {
            live(dt);
            portrait(s, you, 2.3, 0.5, 1.55, 36)(t);
          },
        },
        {s: 14, say: 'ja_3', run: face(2.7, 0.4, 38)},
        {
          s: 5.5,
          say: 'ja_4',
          run: (t, dt) => {
            live(dt);
            portrait(s, me, 2.3, -0.5, 1.55, 36)(t);
          },
        },
        {
          s: 12,
          say: 'ja_5',
          run: (t, dt) => {
            face(2.3, -0.35, 34)(t, dt);
            g.renderer.set('fade', smoothstep(0.93, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(x, z, 0.6);
      },
    };
  },
  /** The light turns green, and everybody walks. */
  recalled(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = UX,
      z = UZ,
      y = (a: number, b: number) => g.world.height(a, b),
      needle = compass();
    let haru: ReturnType<Scenes['extra']>, one: Ally;
    const walkers: ReturnType<Scenes['extra']>[] = [];
    return {
      shots: [
        {
          s: 10,
          say: 'je_1',
          begin: () => {
            s.haze(0.5);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 18.1;
            g.world.sky.invasionTarget = 0;
            g.world.prewarm(v.set(DX, 0, DZ));
            for (let i = 0; i < 12; i++) {
              const e = s.extra(
                CROWD[i % 8]!,
                DX + 2 + (i % 4) * 1.4,
                DZ - 4 + Math.floor(i / 4) * 2.2,
                i % 2 ? 0.5 : 0.5 + Math.PI,
              );
              e.clip = 'Walk';
              walkers.push(e);
            }
          },
          run: (t, dt) => {
            g.world.sky.invasion = 1 - ease(t);
            for (const {npc} of walkers) {
              npc.pos.x += Math.sin(npc.yaw) * 1.35 * dt;
              npc.pos.z += Math.cos(npc.yaw) * 1.35 * dt;
              npc.pos.y = y(npc.pos.x, npc.pos.z);
            }
            s.look(
              v.set(DX + 12 - t * 3, y(DX, DZ) + 2.2 + t * 2.2, DZ + 7),
              w.set(DX, y(DX, DZ) + 1.8 + t, DZ - 2),
              48,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 5,
          say: 'je_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            haru = s.extra(
              'ped_suit_m',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'haru',
            );
            haru.clip = 'Talk';
            CROWD.forEach((m, i) =>
              s.extra(m, x - 5 - (i % 3) * 1.4, z + 1 + i * 1.1, 2.2),
            );
            one = new Ally(g.assets);
            one.clip = 'Rest';
            s.add(one.rig.root);
            one.place(
              x + 3.4,
              y(x + 3.4, z + 0.4),
              z + 0.4,
              2.2 + Math.PI + 0.3,
            );
            g.world.prewarm(me.pos);
          },
          run: (t, dt) => {
            one.update(dt);
            portrait(s, haru.npc, 2.3, -0.5, 1.55, 36)(t);
          },
        },
        {
          s: 2.6,
          say: 'je_3',
          begin: () => {
            haru.clip = 'Idle';
          },
          run: (t, dt) => {
            one.update(dt);
            portrait(s, you, 2.4, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 9.5,
          say: 'je_4',
          begin: () => {
            haru.clip = 'Talk';
          },
          run: (t, dt) => {
            one.update(dt);
            const p = haru.npc.pos;
            s.look(
              v.set(p.x - 2.5 + t * 0.5, p.y + 1.6, p.z + 3.1),
              w.set(p.x + 0.8, p.y + 1.2, p.z + 0.4),
              40,
            );
          },
        },
        {
          s: 12.5,
          say: 'je_5',
          begin: () => {
            s.add(needle);
          },
          run: (t, dt) => {
            one.update(dt);
            const p = haru.npc.pos;
            needle.position.set(p.x - 0.55, p.y + 1.12, p.z + 0.42);
            needle.rotation.set(0.5, haru.npc.yaw, 0);
            needle.children[2]!.rotation.y = Math.sin(t * 9) * 0.5 * (1 - t);
            s.look(
              v.set(p.x - 1.5 + t * 0.2, p.y + 1.75, p.z + 1.25),
              w.set(p.x - 0.4, p.y + 1.18, p.z + 0.35),
              36 - t * 8,
            );
          },
        },
        {
          s: 7.5,
          card: ['Tokyo is free', 'Sydney is next.'],
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(1700, 0, 600));
          },
          run: t => {
            glide(
              s,
              [1700, 130, 1000],
              [1520, 210, 1130],
              [1990, 150, 620],
              [1900, 150, 300],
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
/** A board on two posts, covered in small photographs. Its front is +z. */
function photographs(): THREE.Group {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 420;
  const p = c.getContext('2d')!;
  p.fillStyle = '#7a5a3c';
  p.fillRect(0, 0, 1024, 420);
  const tone = [
    '#8fb6c9',
    '#d9a68c',
    '#a9c08f',
    '#c79bb8',
    '#e0c27a',
    '#93a7cf',
    '#2a3560',
  ];
  for (let i = 0; i < 90; i++) {
    const x = ((i * 137) % 960) + 6,
      y = ((i * 71) % 350) + 4;
    p.save();
    p.translate(x + 30, y + 30);
    p.rotate(Math.sin(i * 5) * 0.16);
    p.fillStyle = '#f8f2e4';
    p.fillRect(-31, -28, 62, 58);
    p.fillStyle = tone[i % 7]!;
    p.fillRect(-26, -23, 52, 40);
    if (i % 7 !== 6) {
      p.fillStyle = '#5a4236';
      for (let k = 0; k < 1 + (i % 3); k++) {
        p.beginPath();
        p.arc(-14 + k * 14, -4, 7, 0, 7);
        p.fill();
        p.fillRect(-21 + k * 14, 4, 14, 13);
      }
    } else {
      p.fillStyle = '#fff';
      for (let k = 0; k < 14; k++)
        p.fillRect(-24 + ((k * 17) % 48), -21 + ((k * 11) % 36), 2, 2);
    }
    p.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(),
    b = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 2.6, 0.12),
      [0, 1, 2, 3, 4, 5].map(
        i =>
          new THREE.MeshStandardMaterial(
            i === 4
              ? {
                  map,
                  roughness: 0.8,
                  emissive: 0xffffff,
                  emissiveMap: map,
                  emissiveIntensity: 0.18,
                }
              : {color: 0x5c4128},
          ),
      ),
    );
  b.position.y = 1.75;
  b.castShadow = true;
  g.add(b);
  for (const x of [-3, 3]) {
    const o = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8),
      new THREE.MeshStandardMaterial({color: 0x3c2a1a}),
    );
    o.position.set(x, 1.6, -0.1);
    g.add(o);
  }
  return g;
}
/** A brass compass whose needle cannot make up its mind. */
function compass(): THREE.Group {
  const g = new THREE.Group(),
    brass = new THREE.MeshStandardMaterial({
      color: 0xc89a3a,
      metalness: 0.7,
      roughness: 0.3,
    }),
    rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.05, 28),
      brass,
    ),
    face = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.052, 28),
      new THREE.MeshStandardMaterial({color: 0xf4eedd}),
    ),
    n = new THREE.Group();
  for (const [z, c] of [
    [0.045, 0xc8202a],
    [-0.045, 0x28303c],
  ] as const) {
    const o = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.008, 0.09),
      new THREE.MeshStandardMaterial({color: c}),
    );
    o.position.z = z;
    n.add(o);
  }
  n.position.y = 0.032;
  g.add(rim, face, n);
  return g;
}
