import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {SHIP} from '../world/mothership.ts';
import {ROOFS} from '../world/shanghai/layout.ts';
import {PROMENADE, UNDER} from './missions.shanghai.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [PX, PZ] = PROMENADE,
  [UX, UZ] = UNDER,
  CROWD = [
    'ped_hoodie_f',
    'ped_worker_m',
    'ped_tee_f',
    'ped_denim_m',
    'ped_green_f',
    'ped_jacket_m',
    'ped_suit_f',
  ];

/** What happens in Shanghai. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const AFLOAT: Record<
  'weightless' | 'crossing' | 'landed',
  (s: Scenes) => Cutscene
> = {
  /** Bicycles in the air, and an old kite maker who has waited for this. */
  weightless(s) {
    const g = s.game,
      C = g.world.collision,
      [RX, RZ] = ROOFS[2],
      top = C.perch(RX, RZ),
      red = kite(0xd8352f),
      blue = kite(0x2f7fb8);
    let wen: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 9.5,
          say: 'so_1',
          begin: () => {
            s.haze(0.6);
            s.add(red, blue);
            g.world.prewarm(v.set(-820, 0, 0));
          },
          run: t => {
            glide(
              s,
              [-812, 7, 190],
              [-822, 11, 90],
              [-846, 14, 0],
              [-600, 60, -300],
              52,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 9,
          say: 'so_2',
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(-300, 0, 400));
          },
          run: glide(
            s,
            [-900, 190, 900],
            [-760, 150, 620],
            [100, 60, 0],
            [X - 200, 340, Z],
            54,
          ),
        },
        {
          s: 6.5,
          say: 'so_3',
          begin: () => {
            s.haze(0.8);
            g.world.sky.fill = 0.9;
            wen = s.extra('ped_tweed_m', RX, RZ, 1.4, 'wen');
            wen.clip = 'Idle';
            wen.npc.pos.y = top;
            g.world.prewarm(v.set(RX, 0, RZ));
          },
          run: t => {
            wen.npc.pos.y = top;
            red.position.set(
              RX + 7,
              top + 4.2 + Math.sin(t * 5) * 0.4,
              RZ + 2.6,
            );
            blue.position.set(
              RX + 13,
              top + 6.6 + Math.sin(t * 4 + 1) * 0.5,
              RZ + 1,
            );
            red.rotation.set(-0.2, -1.3, 0.25);
            blue.rotation.set(-0.2, -1.5, -0.25);
            s.look(
              v.set(RX - 4.4 + t * 0.6, top + 1.3, RZ + 1.6),
              w.set(RX + 2, top + 2.1 + t * 0.4, RZ + 0.5),
              46,
            );
          },
        },
        {
          s: 5,
          card: ['Shanghai', 'Please hold on to somebody.'],
          begin: () => {
            g.placeCouple(PX, PZ, -1.2);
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
        g.placeCouple(PX, PZ, -1.2);
        g.callVehicle('van');
      },
    };
  },
  /** Eighty people on a washing line. */
  crossing(s) {
    const g = s.game,
      C = g.world.collision,
      [AX, AZ] = ROOFS[4],
      [BX, BZ] = ROOFS[5],
      a = new THREE.Vector3(AX, C.perch(AX, AZ), AZ),
      b = new THREE.Vector3(BX, C.perch(BX, BZ), BZ),
      yaw = Math.atan2(BX - AX, BZ - AZ),
      walkers: {e: ReturnType<Scenes['extra']>; o: number}[] = [];
    let wen: ReturnType<Scenes['extra']>, her: ReturnType<Scenes['extra']>;
    const move = (t: number) => {
      for (const {e, o} of walkers) {
        const k = THREE.MathUtils.clamp(o + t * 0.4, 0, 1),
          p = e.npc.pos;
        p.lerpVectors(a, b, k);
        p.y += Math.sin(k * Math.PI) * 1.3;
        e.npc.yaw = yaw;
      }
    };
    return {
      shots: [
        {
          s: 9,
          say: 'sl_1',
          begin: () => {
            s.haze(0.4);
            g.aliens.clear();
            g.world.sky.fill = 0.8;
            g.world.prewarm(v.copy(a));
            CROWD.forEach((m, i) => {
              const e = s.extra(m, AX, AZ, yaw);
              e.clip = 'Walk';
              walkers.push({e, o: i * 0.1});
            });
            g.drift?.rope(ROOFS.length);
          },
          run: t => {
            move(t);
            s.look(
              v.set(
                (AX + BX) / 2 + 17 - t * 3,
                a.y + 6 + t * 3,
                (AZ + BZ) / 2 - 16 + t * 3,
              ),
              w.set((AX + BX) / 2, a.y + 0.4, (AZ + BZ) / 2),
              58,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.1, t));
          },
        },
        {
          s: 6.5,
          say: 'sl_2',
          begin: () => {
            for (const {e} of walkers) e.npc.pos.y = -60;
            walkers.length = 0;
            wen = s.extra(
              'ped_tweed_m',
              BX + 0.6,
              BZ + 0.6,
              yaw + Math.PI,
              'wen',
            );
            wen.clip = 'Talk';
            her = s.extra('ped_hoodie_f', BX + 1.9, BZ + 1.6, yaw + 0.4);
            her.clip = 'Idle';
          },
          run: t => {
            wen.npc.pos.y = her.npc.pos.y = b.y;
            portrait(s, wen.npc, 2.5, 0.5, 1.55, 36)(t);
            g.renderer.set('fade', smoothstep(0.9, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(BX, BZ, yaw);
      },
    };
  },
  /** Everything that went up comes down. */
  landed(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = UX,
      z = UZ,
      page = letter();
    let wen: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 11,
          say: 'sg_1',
          begin: () => {
            s.haze(0.4);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 17.2;
            g.world.sky.invasionTarget = 0;
            g.world.prewarm(v.set(-820, 0, 0));
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [-815, 26, 210],
              [-824, 6, 70],
              [-846, 16, 0],
              [-640, 30, -240],
              52,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 5.5,
          say: 'sg_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            wen = s.extra(
              'ped_tweed_m',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'wen',
            );
            wen.clip = 'Talk';
            CROWD.forEach((m, i) =>
              s.extra(m, x - 5 - (i % 3) * 1.4, z + 1 + i * 1.1, 2.2),
            );
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, wen.npc, 2.3, -0.5, 1.55, 36)(t),
        },
        {
          s: 3.6,
          say: 'sg_3',
          begin: () => {
            wen.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 8.5,
          say: 'sg_4',
          begin: () => {
            wen.clip = 'Talk';
          },
          run: t => portrait(s, wen.npc, 2, 0.35, 1.55, 32)(t),
        },
        {
          s: 13,
          say: 'sg_5',
          begin: () => {
            s.add(page);
          },
          run: t => {
            const p = wen.npc.pos,
              k = smoothstep(0, 0.2, t);
            page.position.set(
              p.x - 0.75,
              p.y + 1.9 - k * 0.55 + Math.sin(t * 9) * 0.02,
              p.z + 0.55,
            );
            page.rotation.set(-0.35, wen.npc.yaw, 0.06);
            s.look(
              v.set(p.x - 2.6 + t * 0.7, p.y + 1.65, p.z + 1.9 - t * 0.2),
              w.set(p.x - 0.35, p.y + 1.42, p.z + 0.2),
              38 - t * 8,
            );
          },
        },
        {
          s: 7.5,
          card: ['Shanghai is free', 'Tokyo is next.'],
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(-300, 0, -200));
          },
          run: t => {
            glide(
              s,
              [-880, 60, -120],
              [-1050, 190, 80],
              [16, 170, -437],
              [500, 180, 0],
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
/** A paper kite with a tail. */
function kite(c: number): THREE.Group {
  const g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({
      color: c,
      side: THREE.DoubleSide,
      emissive: c,
      emissiveIntensity: 0.25,
    }),
    q = new THREE.BufferGeometry();
  q.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0, 1.1, 0, -0.8, 0.2, 0.1, 0, 0.2, 0, 0, 1.1, 0, 0, 0.2, 0, 0.8, 0.2,
        0.1, -0.8, 0.2, 0.1, 0, -1.2, 0, 0, 0.2, 0, 0, 0.2, 0, 0, -1.2, 0, 0.8,
        0.2, 0.1,
      ],
      3,
    ),
  );
  q.computeVertexNormals();
  g.add(new THREE.Mesh(q, m));
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.14), m);
    b.position.set(Math.sin(i) * 0.15, -1.45 - i * 0.35, 0);
    b.rotation.z = i;
    g.add(b);
  }
  return g;
}
/** A sheet of paper with one word on it. */
function letter(): THREE.Object3D {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const p = c.getContext('2d')!;
  p.fillStyle = '#f4eedd';
  p.fillRect(0, 0, 256, 340);
  p.fillStyle = '#28303c';
  p.font = 'italic 40px Georgia, serif';
  p.fillText('拝啓', 34, 78);
  p.strokeStyle = '#d8ceb4';
  for (let y = 120; y < 320; y += 34) {
    p.beginPath();
    p.moveTo(30, y);
    p.lineTo(226, y);
    p.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.4),
    new THREE.MeshStandardMaterial({
      map,
      side: THREE.DoubleSide,
      roughness: 0.9,
    }),
  );
}
