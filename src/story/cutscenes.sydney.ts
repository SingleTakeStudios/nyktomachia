import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {HYDE_PARK, PIER, QUAYS, WHARF} from './missions.sydney.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [QX, QZ] = QUAYS,
  [WX, WZ] = WHARF,
  [PX, PZ] = PIER,
  [HX, HZ] = HYDE_PARK,
  CROWD = [
    'ped_hoodie_f',
    'ped_worker_m',
    'ped_tee_f',
    'ped_denim_m',
    'ped_suit_f',
    'ped_tweed_m',
    'ped_jacket_m',
    'ped_tee_m',
  ];

/** What happens in Sydney. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const ASTRAY: Record<
  'nonorth' | 'fireworks' | 'southward',
  (s: Scenes) => Cutscene
> = {
  /** Ferries that arrive nowhere, and the pilot who trusts only the bridge. */
  nonorth(s) {
    const g = s.game,
      boats = ferries(6);
    let merle: ReturnType<Scenes['extra']>,
      clock = 0;
    const round = (dt: number) => {
      clock += dt;
      boats.children.forEach((b, i) => {
        const a = clock * 0.1 + (i / 6) * Math.PI * 2;
        b.position.set(430 + Math.sin(a) * 190, 0.1, -960 + Math.cos(a) * 130);
        b.rotation.y = a + Math.PI / 2;
      });
    };
    return {
      shots: [
        {
          s: 10.5,
          say: 'yo_1',
          begin: () => {
            s.haze(0.35);
            s.add(boats);
            g.world.prewarm(v.set(300, 0, -500));
          },
          run: (t, dt) => {
            round(dt);
            glide(
              s,
              [980, 120, -560],
              [860, 90, -640],
              [330, 10, -900],
              [60, 40, -820],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 9,
          say: 'yo_2',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 0.9;
            g.world.prewarm(v.set(QX, 0, QZ));
            CROWD.forEach((m, i) => {
              const e = s.extra(
                m,
                QX - 6 + (i % 4) * 2.1,
                QZ + 4 + Math.floor(i / 4) * 2.4,
                i * 1.7,
              );
              e.clip = i % 2 ? 'Walk' : 'Look';
            });
          },
          run: (t, dt) => {
            round(dt);
            s.look(
              v.set(
                QX + 9 - t * 2,
                g.world.height(QX + 9, QZ + 9) + 1.8,
                QZ + 11,
              ),
              w.set(QX - 3, g.world.height(QX, QZ) + 1.3, QZ + 5),
              46,
            );
          },
        },
        {
          s: 9.5,
          say: 'yo_3',
          begin: () => {
            merle = s.extra('ped_green_f', WX, WZ, 0.6, 'merle');
            merle.clip = 'Idle';
            g.world.prewarm(v.set(WX, 0, WZ));
          },
          run: (t, dt) => {
            round(dt);
            portrait(s, merle.npc, 3.2 - t * 0.5, -0.6, 1.55, 40)(t);
          },
        },
        {
          s: 5,
          card: ['Sydney', 'Trust the bridge.'],
          begin: () => {
            g.placeCouple(QX, QZ, 3.6);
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
        g.placeCouple(QX, QZ, 3.6);
        g.callVehicle('van');
      },
    };
  },
  /** The wrong day, and the right place. */
  fireworks(s) {
    const g = s.game,
      sky = rockets(),
      boats = ferries(9);
    let clock = 0;
    const live = (dt: number, home = 0) => {
      clock += dt;
      sky.userData.tick(clock);
      boats.children.forEach((b, i) => {
        b.position.set(
          700 - i * 62 - home * 160,
          0.1,
          -760 + i * 14 + Math.sin(i * 3) * 16,
        );
        b.rotation.y = -Math.PI / 2 - 0.2;
      });
    };
    return {
      shots: [
        {
          s: 7.5,
          say: 'yf_1',
          begin: () => {
            s.haze(0.3);
            g.aliens.clear();
            g.world.sky.hour = 21;
            s.add(sky);
            s.add(boats);
            g.world.prewarm(v.set(100, 0, -600));
            g.audio.play('explosion', {vol: 0.35, rate: 1.5});
          },
          run: (t, dt) => {
            live(dt);
            if (Math.random() < dt * 2.2)
              g.audio.play('explosion', {
                vol: 0.2,
                rate: 1.4 + Math.random() * 0.7,
              });
            glide(
              s,
              [620, 26, -420],
              [540, 34, -470],
              [-120, 90, -1078],
              [-120, 130, -1078],
              56,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 10.5,
          say: 'yf_2',
          run: (t, dt) => {
            live(dt, t);
            if (Math.random() < dt * 1.6)
              g.audio.play('explosion', {
                vol: 0.14,
                rate: 1.4 + Math.random() * 0.7,
              });
            glide(
              s,
              [820, 16, -690],
              [740, 22, -660],
              [300, 24, -800],
              [0, 70, -950],
              48,
            )(t);
          },
        },
        {
          s: 4.5,
          begin: () => {
            g.world.sky.fill = 1;
            g.placeCouple(PX, PZ, 0.9);
            g.world.prewarm(g.player.pos);
          },
          run: (t, dt) => {
            live(dt, 1);
            const p = g.player.pos;
            s.look(
              v.set(p.x + 3.4 - t, p.y + 1.3, p.z + 5.2),
              w.set(p.x - 2, p.y + 5 + t * 3, p.z - 8),
              50,
            );
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(PX, PZ, 0.9);
      },
    };
  },
  /** Every compass in the world agrees at last. */
  southward(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = HX,
      z = HZ,
      boats = ferries(8);
    let merle: ReturnType<Scenes['extra']>,
      clock = 0;
    return {
      shots: [
        {
          s: 10,
          say: 'ye_1',
          begin: () => {
            s.haze(0.3);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 17.4;
            g.world.sky.invasionTarget = 0;
            s.add(boats);
            g.world.prewarm(v.set(250, 0, -400));
          },
          run: (t, dt) => {
            clock += dt;
            boats.children.forEach((b, i) => {
              b.position.set(
                -60 + i * 130 - (i % 2 ? -1 : 1) * clock * 9,
                0.1,
                -900 - (i % 3) * 90,
              );
              b.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2;
            });
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [930, 70, -330],
              [760, 60, -400],
              [200, 40, -600],
              [40, 50, -760],
              52,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 7.5,
          say: 'ye_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            merle = s.extra(
              'ped_green_f',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'merle',
            );
            merle.clip = 'Talk';
            CROWD.forEach((m, i) =>
              s.extra(m, x - 5 - (i % 3) * 1.4, z + 1 + i * 1.1, 2.2),
            );
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, merle.npc, 2.3, -0.5, 1.55, 36)(t),
        },
        {
          s: 3,
          say: 'ye_3',
          begin: () => {
            merle.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 17,
          say: 'ye_4',
          begin: () => {
            merle.clip = 'Talk';
          },
          run: t => portrait(s, merle.npc, 2.1 - t * 0.5, 0.35, 1.55, 34)(t),
        },
        {
          s: 7.5,
          card: ['Sydney is free', 'Antarctica is next.'],
          begin: () => {
            s.haze(0.3);
            g.world.prewarm(v.set(200, 0, -500));
          },
          run: t => {
            glide(
              s,
              [420, 60, -700],
              [560, 130, -900],
              [-60, 80, -700],
              [-100, 60, -300],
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
/** Green and cream, with a bow at both ends, because they never turn round. */
function ferries(n: number): THREE.Group {
  const g = new THREE.Group(),
    hull = new THREE.MeshStandardMaterial({color: 0x14503a, roughness: 0.6}),
    cream = new THREE.MeshStandardMaterial({color: 0xf0e6c8, roughness: 0.6}),
    glow = new THREE.MeshStandardMaterial({
      color: 0x40382a,
      emissive: 0xffd890,
      emissiveIntensity: 1.5,
    }),
    roof = new THREE.MeshStandardMaterial({color: 0x2c6a4e});
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group(),
      add = (
        w: number,
        h: number,
        d: number,
        y: number,
        m: THREE.Material,
        z = 0,
      ) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        o.position.set(0, y, z);
        o.castShadow = true;
        b.add(o);
      };
    add(9, 2.4, 30, 1.2, hull);
    for (const s of [-1, 1]) {
      const bow = new THREE.Mesh(
        new THREE.CylinderGeometry(4.5, 4.5, 2.4, 3),
        hull,
      );
      bow.scale.z = 1.5;
      bow.position.set(0, 1.2, s * 16.5);
      bow.rotation.y = s > 0 ? 0 : Math.PI;
      b.add(bow);
    }
    add(8.4, 2.6, 28, 3.7, cream);
    add(8.6, 1, 26, 3.9, glow);
    add(7.2, 2.4, 20, 6.2, cream);
    add(7.4, 0.9, 18, 6.4, glow);
    add(7.6, 0.3, 21, 7.5, roof);
    for (const s of [-1, 1]) add(3, 2, 3, 8.6, cream, s * 7);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.1, 4, 12), hull);
    f.position.y = 9.4;
    b.add(f);
    g.add(b);
  }
  return g;
}
/** Rockets from the top of the arch, for as long as somebody keeps time. */
export function rockets(): THREE.Group {
  const g = new THREE.Group(),
    N = 14,
    M = 220,
    dirs = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) {
    const u = Math.random() * 2 - 1,
      a = Math.random() * 6.283,
      r = Math.sqrt(1 - u * u) * (0.86 + Math.random() * 0.14);
    dirs.set([Math.cos(a) * r, u, Math.sin(a) * r], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(dirs, 3));
  const tone = [0xffd24a, 0xff5a3c, 0x5ac8ff, 0x8cff6a, 0xff6ad0, 0xffffff];
  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  const p = dot.getContext('2d')!,
    r = p.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.4, 'rgba(255,255,255,.8)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  p.fillStyle = r;
  p.fillRect(0, 0, 32, 32);
  const map = new THREE.CanvasTexture(dot);
  for (let i = 0; i < N; i++) {
    const o = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map,
        color: new THREE.Color(tone[i % 6]!).multiplyScalar(3),
        size: 5,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    o.frustumCulled = false;
    g.add(o);
  }
  g.userData.tick = (t: number) =>
    g.children.forEach((o, i) => {
      const T = 2.4,
        u = t / T + i / N,
        n = Math.floor(u),
        k = u - n,
        h = Math.sin((n * 37 + i * 91) * 12.9) * 0.5 + 0.5,
        q = Math.sin((n * 53 + i * 17) * 7.7) * 0.5 + 0.5,
        a = -0.1 + h * 1.2,
        open = 1 - (1 - k) ** 3;
      o.position.set(
        -254 + 267 * a,
        150 + q * 120 - k * k * 26,
        -824 - 507 * a,
      );
      o.scale.setScalar(4 + open * (42 + q * 36));
      ((o as THREE.Points).material as THREE.PointsMaterial).opacity = Math.max(
        0,
        1 - k ** 2.2,
      );
    });
  return g;
}
