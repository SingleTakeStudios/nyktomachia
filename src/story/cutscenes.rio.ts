import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {GARDENS, RED_BEACH, SAMBA, WORKSHOP} from './missions.rio.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [QX, QZ] = RED_BEACH,
  [WX, WZ] = WORKSHOP,
  [SX, SZ] = SAMBA,
  [HX, HZ] = GARDENS,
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
/** Whether people have faces while a scene runs. */
const mask = (s: Scenes, on: boolean | null) => {
  const f = s.game.faces;
  if (f) {
    f.force = on;
    if (on !== null) f.blank = on ? 1 : 0;
  }
};

/** What happens in Rio. */
export const MASKED: Record<
  'faceless' | 'parade' | 'mirrors',
  (s: Scenes) => Cutscene
> = {
  /** A beautiful morning, and nobody in it. */
  faceless(s) {
    const g = s.game;
    let jus: ReturnType<Scenes['extra']>, first: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 10.5,
          say: 'ro_1',
          begin: () => {
            mask(s, true);
            s.haze(0.3);
            g.world.prewarm(v.set(900, 0, -900));
          },
          run: t => {
            glide(
              s,
              [-60, 150, -1500],
              [240, 120, -1500],
              [1900, 120, -800],
              [2440, 170, -735],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 9.5,
          say: 'ro_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(QX, 0, QZ));
            CROWD.forEach((m, i) => {
              const e = s.extra(
                m,
                QX - 6 + (i % 4) * 2.2,
                QZ + 4 + Math.floor(i / 4) * 2.3,
                0.6 + (i % 3) * 0.5,
              );
              e.clip = i % 2 ? 'Idle' : 'Look';
              if (i === 1) first = e;
            });
          },
          run: t => portrait(s, first.npc, 4.2 - t * 1.6, 0.6, 1.55, 42)(t),
        },
        {
          s: 9,
          say: 'ro_3',
          begin: () => {
            jus = s.extra('ped_tee_f', WX, WZ, 0.7, 'jussara');
            jus.clip = 'Idle';
            g.world.prewarm(v.set(WX, 0, WZ));
          },
          run: t => portrait(s, jus.npc, 3 - t * 0.5, -0.5, 1.55, 40)(t),
        },
        {
          s: 5,
          card: ['Rio de Janeiro', 'Listen for the drums.'],
          begin: () => {
            g.placeCouple(QX, QZ, -2.4);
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
        mask(s, null);
        g.placeCouple(QX, QZ, -2.4);
        g.callVehicle('van');
      },
    };
  },
  /** Three hundred drums, and everybody turns round to look at everybody. */
  parade(s) {
    const g = s.game,
      paper = confetti(),
      rows: ReturnType<Scenes['extra']>[] = [];
    let clock = 0;
    const y = () => g.world.height(SX, SZ),
      live = (dt: number, speed = 0.9) => {
        clock += dt;
        paper.userData.tick(clock);
        for (const {npc} of rows) {
          npc.pos.x += Math.sin(npc.yaw) * speed * dt;
          npc.pos.z += Math.cos(npc.yaw) * speed * dt;
          npc.pos.y = g.world.height(npc.pos.x, npc.pos.z);
        }
      },
      a = 2.6,
      S = Math.sin(a),
      C = Math.cos(a);
    return {
      shots: [
        {
          s: 7,
          say: 'rf_1',
          begin: () => {
            mask(s, true);
            s.haze(0.8);
            g.world.sky.fill = 1.15;
            g.aliens.clear();
            g.world.sky.hour = 20.5;
            paper.position.set(SX, y(), SZ);
            s.add(paper);
            for (let i = 0; i < 16; i++) {
              const r = Math.floor(i / 4),
                k = (i % 4) - 1.5,
                e = s.extra(
                  CROWD[i % 8]!,
                  SX - S * r * 2.2 + C * k * 1.7,
                  SZ - C * r * 2.2 - S * k * 1.7,
                  a,
                );
              e.clip = 'Walk';
              rows.push(e);
            }
            g.world.prewarm(v.set(SX, 0, SZ));
          },
          run: (t, dt) => {
            live(dt);
            s.look(
              v.set(
                SX + S * (13 - t * 2) + C * 3,
                y() + 2.4,
                SZ + C * (13 - t * 2) - S * 3,
              ),
              w.set(SX, y() + 1.4, SZ),
              46,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 10.5,
          say: 'rf_2',
          begin: () => {
            if (g.faces) g.faces.force = false;
          },
          run: (t, dt) => {
            live(dt, 0.5);
            portrait(s, rows[1]!.npc, 3.4 - t * 0.8, 0.5, 1.6, 42)(t);
          },
        },
        {
          s: 4.5,
          run: (t, dt) => {
            live(dt, 0.8);
            s.look(
              v.set(SX - S * 9 - C * 6, y() + 5 + t * 5, SZ - C * 9 + S * 6),
              w.set(SX + S * 5, y() + 1.5, SZ + C * 5),
              54,
            );
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        mask(s, null);
        g.placeCouple(SX, SZ, 2.6);
      },
    };
  },
  /** Everybody is looking into shop windows. */
  mirrors(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = HX,
      z = HZ,
      paper = confetti();
    let jus: ReturnType<Scenes['extra']>,
      clock = 0;
    return {
      shots: [
        {
          s: 10,
          say: 're_1',
          begin: () => {
            mask(s, false);
            s.haze(0.3);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 17.7;
            g.world.sky.invasionTarget = 0;
            g.world.prewarm(v.set(300, 0, 1100));
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [1250, 60, 1050],
              [1000, 90, 1200],
              [200, 20, 1300],
              [-500, 40, 1600],
              52,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 8,
          say: 're_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            jus = s.extra(
              'ped_tee_f',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'jussara',
            );
            jus.clip = 'Talk';
            CROWD.forEach((m, i) =>
              s.extra(m, x - 5 - (i % 3) * 1.4, z + 1 + i * 1.1, 2.2),
            );
            paper.position.set(x, g.world.height(x, z), z);
            s.add(paper);
            g.world.prewarm(me.pos);
          },
          run: (t, dt) => {
            paper.userData.tick((clock += dt));
            portrait(s, jus.npc, 2.3, -0.5, 1.55, 36)(t);
          },
        },
        {
          s: 4.5,
          say: 're_3',
          begin: () => {
            jus.clip = 'Idle';
          },
          run: (t, dt) => {
            paper.userData.tick((clock += dt));
            portrait(s, you, 2.4, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 14,
          say: 're_4',
          begin: () => {
            jus.clip = 'Talk';
          },
          run: (t, dt) => {
            paper.userData.tick((clock += dt));
            portrait(s, jus.npc, 2.1 - t * 0.5, 0.35, 1.55, 34)(t);
          },
        },
        {
          s: 7.5,
          card: ['Rio de Janeiro is free', 'San Francisco is next.'],
          begin: () => {
            s.haze(0.25);
            g.world.prewarm(v.set(1500, 0, -800));
          },
          run: t => {
            glide(
              s,
              [250, 60, -1350],
              [700, 200, -1500],
              [1900, 130, -800],
              [2300, 180, -740],
              50,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        mask(s, null);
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
/** Paper in six colours, as long as somebody keeps time. */
function confetti(): THREE.Group {
  const g = new THREE.Group(),
    N = 700,
    tone = [0xffd24a, 0xff5a3c, 0x3cc88a, 0x4aa8ff, 0xff6ad0, 0xffffff],
    bits = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.09, 0.14),
      new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide,
        roughness: 0.7,
        emissive: 0xffffff,
        emissiveIntensity: 0.12,
      }),
      N,
    ),
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    one = new THREE.Vector3(1, 1, 1),
    p = new THREE.Vector3(),
    at = Array.from(
      {length: N},
      () =>
        [
          Math.random() * 30 - 15,
          Math.random() * 11,
          Math.random() * 30 - 15,
          Math.random() * 6.28,
        ] as const,
    );
  at.forEach((_, i) => bits.setColorAt(i, new THREE.Color(tone[i % 6]!)));
  bits.frustumCulled = false;
  g.add(bits);
  g.userData.tick = (t: number) => {
    at.forEach(([x, y, z, a], i) => {
      const h = (((y - t * 0.9) % 11) + 11) % 11;
      bits.setMatrixAt(
        i,
        m.compose(
          p.set(x + Math.sin(t + a) * 0.5, h, z + Math.cos(t * 0.8 + a) * 0.5),
          q.setFromEuler(e.set(t * 2.4 + a, a, t * 1.7 + a)),
          one,
        ),
      );
    });
    bits.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(0);
  return g;
}
