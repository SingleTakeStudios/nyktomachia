import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {Ally} from '../entities/ally.ts';
import {SHIP} from '../world/mothership.ts';
import {cabin, onCable} from '../world/tbilisi/landmarks.ts';
import {CABLE} from '../world/tbilisi/layout.ts';
import {FREEDOM, MARKET, POST, SUMMIT} from './missions.tbilisi.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [FX, FZ] = FREEDOM,
  [PX, PZ] = POST,
  [MX, MZ] = MARKET,
  [SX, SZ] = SUMMIT;

/** What happens in Tbilisi. The scenes it shares with other cities are in `cutscenes.thessaloniki.ts`. */
export const LETTERS: Record<
  'blank' | 'cablecar' | 'mercy' | 'signed',
  (s: Scenes) => Cutscene
> = {
  /** A city without a single written word, and the woman who has carried its post for thirty years. */
  blank(s) {
    const g = s.game;
    let lali: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 8,
          say: 'gs_1',
          begin: () => {
            s.haze(0.6);
            g.world.prewarm(v.set(900, 0, 500));
          },
          run: t => {
            glide(
              s,
              [1180, 150, 160],
              [1050, 105, 300],
              [938, 50, 538],
              [720, 70, 800],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 7.5,
          say: 'gs_2',
          begin: () => {
            s.haze(0.6);
            g.world.prewarm(v.set(X, 0, Z));
          },
          run: glide(
            s,
            [120, 170, -520],
            [260, 140, -380],
            [700, 90, 0],
            [X, 330, Z],
            56,
          ),
        },
        {
          s: 8,
          say: 'gs_3',
          begin: () => {
            s.haze(1);
            g.world.sky.fill = 0.9;
            lali = s.extra('grey~ped_suit_f', PX, PZ, 1.2, 'lali');
            lali.clip = 'Idle';
            g.world.prewarm(v.set(PX, 0, PZ));
          },
          run: t => portrait(s, lali.npc, 3.2, -0.8, 1.55, 40)(t),
        },
        {
          s: 5,
          card: ['Tbilisi', 'If you want to arrive, you have to ask.'],
          begin: () => {
            g.placeCouple(FX, FZ, 0);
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
        g.placeCouple(FX, FZ, 0);
        g.callVehicle('van');
      },
    };
  },
  /** Three hundred metres up on a wire. */
  cablecar(s) {
    const g = s.game,
      car = cabin(),
      at = (t: number) => onCable(g.world.collision, t, car.position),
      yaw = Math.atan2(
        CABLE.top[0] - CABLE.low[0],
        CABLE.top[1] - CABLE.low[1],
      );
    return {
      shots: [
        {
          s: 6.5,
          say: 'gc_1',
          begin: () => {
            s.haze(0.6);
            car.rotation.y = yaw;
            s.add(car);
            at(0.06);
            g.world.prewarm(v.set(CABLE.low[0], 0, CABLE.low[1]));
            g.audio.play('horn', {vol: 0.2, rate: 1.6});
          },
          run: t => {
            at(0.06 + t * 0.3);
            const p = car.position;
            s.look(
              v.set(p.x + 26, p.y + 5, p.z - 24),
              w.set(p.x, p.y - 3, p.z),
              46,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 6.5,
          say: 'gc_2',
          begin: () => {
            s.haze(0.4);
            g.world.prewarm(v.set(-1000, 0, -400));
          },
          run: t => {
            at(0.4 + t * 0.5);
            const p = car.position;
            s.look(
              v.set(p.x - 30, p.y + 13, p.z + 6),
              w.set(p.x + 60, p.y - 22, p.z - 40),
              54,
            );
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(SX, SZ, 0.8);
      },
    };
  },
  /** One of them has the couple in its sights, and does not shoot. */
  mercy(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = SX,
      z = SZ;
    let one: Ally;
    const y = g.world.height(x + 7, z + 7),
      live = (dt: number) => one.update(dt);
    return {
      shots: [
        {
          s: 4.5,
          begin: () => {
            s.haze(0.9);
            g.world.sky.fill = 1;
            g.aliens.clear();
            me.teleport(x, z, 0.78);
            you.teleport(x - 1.5, z + 0.8, 0.78);
            one = new Ally(g.assets);
            one.clip = 'Idle';
            s.add(one.rig.root);
            one.place(x + 7, y, z + 7, 0.78 + Math.PI);
            g.world.prewarm(me.pos);
            g.audio.play('alien_call', {vol: 0.7, rate: 0.8});
          },
          run: (t, dt) => {
            live(dt);
            s.look(
              v.set(x - 2.6 - t, g.world.height(x, z) + 2.1, z - 2.2),
              w.set(x + 7, y + 1.1, z + 7),
              40,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 4.2,
          say: 'gm_1',
          run: (t, dt) => {
            live(dt);
            portrait(s, you, 2.3, 0.5, 1.55, 36)(t);
          },
        },
        {
          s: 5,
          begin: () => {
            one.clip = 'Rest';
            g.audio.play('alien_call', {vol: 0.4, rate: 0.55});
          },
          run: (t, dt) => {
            live(dt);
            s.look(
              v.set(x + 4.2 + t * 0.5, y + 1.5, z + 5.2),
              w.set(x + 7, y + 1.15, z + 7),
              38,
            );
          },
        },
        {
          s: 4.4,
          say: 'gm_2',
          run: (t, dt) => {
            live(dt);
            portrait(s, me, 2.3, -0.5, 1.55, 36)(t);
          },
        },
        {
          s: 5.5,
          begin: () => {
            one.clip = 'Walk';
          },
          run: (t, dt) => {
            one.yaw = 0.78 + Math.PI + smoothstep(0, 0.2, t) * Math.PI;
            one.pos.set(
              x + 7 + t * 5,
              g.world.height(x + 7 + t * 5, z + 7 + t * 5),
              z + 7 + t * 5,
            );
            live(dt);
            s.look(
              v.set(x - 3, g.world.height(x, z) + 2.4, z - 2.6),
              w.set(x + 9, y + 1, z + 9),
              42,
            );
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(x, z, 0.8);
      },
    };
  },
  /** The words fall back on the city like rain. One line stays on the van, in letters nobody knows. */
  signed(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = MX,
      z = MZ,
      people = [
        'ped_hoodie_f',
        'ped_worker_m',
        'ped_tee_f',
        'ped_denim_m',
        'ped_green_f',
        'ped_tweed_m',
      ],
      rain = letters();
    let van: THREE.Object3D, lali: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 10,
          say: 'ge_1',
          begin: () => {
            s.haze(0.4);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 17.2;
            g.world.sky.invasionTarget = 0;
            rain.position.set(620, 0, 330);
            s.add(rain);
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            rain.position.y = 210 - t * 150;
            glide(
              s,
              [320, 120, 120],
              [430, 92, 190],
              [860, 60, 520],
              [938, 48, 538],
              54,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 5,
          say: 'ge_2',
          begin: () => {
            s.haze(0.9);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, 2.2);
            you.teleport(x - 1.6, z - 1.3, 2.2);
            lali = s.extra(
              'grey~ped_suit_f',
              x + 1.7,
              z - 0.7,
              2.2 + Math.PI + 0.5,
              'lali',
            );
            lali.clip = 'Talk';
            people.forEach((m, i) =>
              s.extra(m, x - 5 - (i % 3) * 1.4, z + 1 + i * 1.1, 2.2),
            );
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, lali.npc, 2.3, -0.5, 1.55, 36)(t),
        },
        {
          s: 3.6,
          say: 'ge_3',
          begin: () => {
            lali.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 5.5,
          say: 'ge_4',
          begin: () => {
            lali.clip = 'Talk';
          },
          run: t => portrait(s, lali.npc, 2, 0.35, 1.55, 32)(t),
        },
        {
          s: 9,
          say: 'ge_5',
          begin: () => {
            lali.clip = 'Idle';
            const c = g.callVehicle('van'),
              p = mark();
            p.position.set(1.22, 1.35, -0.6);
            p.rotation.y = Math.PI / 2;
            c.root.add(p);
            c.root.updateMatrixWorld(true);
            van = c.root;
          },
          run: t => {
            van.localToWorld(v.set(5.4 - t * 1.6, 1.7, 1.2 - t * 1.2));
            van.localToWorld(w.set(1.2, 1.3, -0.5));
            s.look(v, w, 44);
          },
        },
        {
          s: 9,
          say: 'ge_6',
          begin: () => {
            lali.clip = 'Talk';
          },
          run: t => portrait(s, lali.npc, 1.9, 0.35, 1.55, 32)(t),
        },
        {
          s: 7.5,
          card: ['Tbilisi is free', 'Dubai is next.'],
          begin: () => {
            s.haze(0.45);
          },
          run: t => {
            const y = g.world.height(x, z);
            glide(
              s,
              [x - 60, y + 60, z - 90],
              [x - 160, y + 140, z - 300],
              [560, y + 20, 200],
              [720, 60, 800],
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
        g.world.sky.hour = 12;
        g.placeCouple(x, z, 2.2);
        g.callVehicle('van');
      },
    };
  },
};
/** Letters of many alphabets, falling slowly. */
function letters(): THREE.Points {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const p = c.getContext('2d')!;
  p.font = '700 46px sans-serif';
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  p.fillStyle = '#ffe9bd';
  p.fillText('ა', 32, 32);
  const a = new Float32Array(2600 * 3);
  for (let i = 0; i < a.length; i += 3)
    a.set(
      [
        (Math.random() - 0.5) * 900,
        Math.random() * 220,
        (Math.random() - 0.5) * 900,
      ],
      i,
    );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(c),
      size: 12,
      color: new THREE.Color(2.2, 1.9, 1.4),
      fog: false,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  m.frustumCulled = false;
  return m;
}
/** What the alien wrote on the van: seven signs that nobody can read. Not yet. */
export function mark(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const p = c.getContext('2d')!;
  p.fillStyle = '#7a1f2c';
  p.fillRect(0, 0, 512, 128);
  p.strokeStyle = '#ffc56b';
  p.lineWidth = 7;
  p.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x = 50 + i * 68;
    p.beginPath();
    p.arc(x, 64, 22, i * 0.9, i * 0.9 + 3.6 + (i % 3) * 0.6);
    p.moveTo(x, 64);
    p.lineTo(x + Math.cos(i * 1.7) * 34, 64 + Math.sin(i * 1.7) * 34);
    p.stroke();
    if (i % 2) {
      p.beginPath();
      p.arc(x + 20, 34, 3, 0, 7);
      p.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.6),
    new THREE.MeshStandardMaterial({
      map: t,
      emissiveMap: t,
      emissive: 0xffffff,
      emissiveIntensity: 0.5,
      side: THREE.DoubleSide,
    }),
  );
}
