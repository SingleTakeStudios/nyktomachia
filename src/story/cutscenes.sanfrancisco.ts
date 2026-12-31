import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {
  ACROSS,
  GREEN,
  PLAZA,
  ROTUNDA,
  SPAN,
  TURNTABLE,
} from './missions.sanfrancisco.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  [QX, QZ] = ROTUNDA,
  [TX, TZ] = TURNTABLE,
  [AX, AZ] = ACROSS,
  [BX, BZ] = SPAN,
  [HX, HZ] = GREEN,
  DEG = Math.PI / 180;
/** Comes closer and opens the lens at the same rate: what one looks at stays, and everything behind it runs away. */
const zoom =
  (
    s: Scenes,
    x: number,
    y: number,
    z: number,
    yaw: number,
    near: number,
    far: number,
    size: number,
  ) =>
  (t: number) => {
    const d = far + (near - far) * ease(t);
    s.look(
      v.set(x + Math.sin(yaw) * d, y + 0.1, z + Math.cos(yaw) * d),
      w.set(x, y, z),
      (2 * Math.atan(size / d)) / DEG,
    );
  };

/** What happens in San Francisco. */
export const FARAWAY: Record<
  'vertigo' | 'onestep' | 'corner',
  (s: Scenes) => Cutscene
> = {
  /** A man sees the bakery on the other side of the street. That was on Tuesday. */
  vertigo(s) {
    const g = s.game;
    let man: ReturnType<Scenes['extra']>, ira: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 10.5,
          say: 'fo_1',
          begin: () => {
            s.haze(0.3);
            g.world.prewarm(v.set(-1900, 0, -600));
          },
          run: t => {
            glide(
              s,
              [-700, 60, -420],
              [-1300, 120, -700],
              [-2270, 120, -1100],
              [-2320, 100, -1600],
              48,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 9.5,
          say: 'fo_2',
          begin: () => {
            s.haze(0.6);
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(AX, 0, AZ));
            man = s.extra('ped_suit_m', AX, AZ, 1.4);
            man.clip = 'Walk';
          },
          run: t =>
            zoom(
              s,
              man.npc.pos.x,
              man.npc.pos.y + 1.35,
              man.npc.pos.z,
              1.4,
              1.5,
              11,
              1.05,
            )(t),
        },
        {
          s: 9,
          say: 'fo_3',
          begin: () => {
            ira = s.extra('ped_green_f', TX, TZ, 0.4, 'iracema');
            ira.clip = 'Talk';
            g.world.prewarm(v.set(TX, 0, TZ));
          },
          run: t => portrait(s, ira.npc, 3 - t * 0.5, 0.5, 1.55, 40)(t),
        },
        {
          s: 5,
          card: ['San Francisco', 'It is closer than it looks. Or further.'],
          begin: () => {
            g.placeCouple(QX, QZ, 1.2);
            g.world.prewarm(g.player.pos);
          },
          run: t => {
            const p = g.player.pos,
              a = g.player.yaw - 0.9 - t * 0.25;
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
        g.placeCouple(QX, QZ, 1.2);
        g.callVehicle('van');
      },
    };
  },
  /** The far end of the bridge comes home. */
  onestep(s) {
    const g = s.game,
      deck = (z: number) => g.world.height(-2330 + (z + 1660) * -0.09, z),
      rope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 1, 6),
        new THREE.MeshStandardMaterial({color: 0xd8b070, roughness: 0.9}),
      );
    let ira: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 8,
          say: 'ff_1',
          begin: () => {
            s.haze(0.7);
            g.world.sky.fill = 1.05;
            g.aliens.clear();
            g.world.prewarm(v.set(BX, 0, BZ));
            ira = s.extra('ped_green_f', BX + 3, BZ, Math.PI, 'iracema');
            ira.npc.pos.y = deck(BZ);
            ira.clip = 'Talk';
            s.add(rope);
            rope.rotation.x = Math.PI / 2;
            rope.position.set(BX + 3.5, deck(BZ) + 0.95, BZ - 30);
            rope.scale.y = 60;
          },
          run: t => {
            portrait(s, ira.npc, 3.2 - t * 0.6, 0.6, 1.55, 42)(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 9,
          say: 'ff_2',
          begin: () => {
            ira.clip = 'Idle';
            s.haze(0.25);
          },
          run: t => {
            const k = ease(Math.min(1, t * 1.4)),
              d = 1100 * (1 - k) + 24,
              y = deck(BZ) + 6;
            s.look(
              v.set(BX + 1, y, -2378 + d + 40),
              w.set(-2397, y + 22, -2378),
              14 + 60 * k,
            );
          },
        },
        {
          s: 5,
          run: t => {
            glide(
              s,
              [-1950, 150, -1500],
              [-1800, 210, -1700],
              [-2330, 90, -1700],
              [-2340, 80, -1750],
              54,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(PLAZA[0], PLAZA[1], 0.6);
        g.callVehicle('van');
      },
    };
  },
  /** Everything is where it was. One only has to go there. */
  corner(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = HX,
      z = HZ;
    let ira: ReturnType<Scenes['extra']>, man: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 9.5,
          say: 'fe_1',
          begin: () => {
            s.haze(0.6);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 17.5;
            g.world.sky.invasionTarget = 0;
            g.world.sky.fill = 1;
            g.world.prewarm(v.set(AX, 0, AZ));
            man = s.extra('ped_suit_m', AX, AZ, 1.4);
            man.clip = 'Walk';
          },
          run: (t, dt) => {
            g.world.sky.invasion = 1 - ease(t);
            const n = man.npc;
            n.pos.x += Math.sin(n.yaw) * 1.1 * dt;
            n.pos.z += Math.cos(n.yaw) * 1.1 * dt;
            n.pos.y = g.world.height(n.pos.x, n.pos.z);
            portrait(s, n, 5 - t, 0.7, 1.4, 46)(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.12, t));
          },
        },
        {
          s: 8.5,
          say: 'fe_2',
          begin: () => {
            s.haze(0.8);
            g.world.sky.invasion = 0;
            me.teleport(x - 0.7, z, -2);
            you.teleport(x + 0.4, z + 1.5, -2);
            ira = s.extra('ped_green_f', x - 2.3, z - 1.1, 1.0, 'iracema');
            ira.clip = 'Talk';
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, ira.npc, 2.3, 0.5, 1.55, 36)(t),
        },
        {
          s: 4.5,
          say: 'fe_3',
          begin: () => {
            ira.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, -0.5, 1.55, 36)(t),
        },
        {
          s: 14,
          say: 'fe_4',
          begin: () => {
            ira.clip = 'Talk';
          },
          run: t => portrait(s, ira.npc, 2.1 - t * 0.5, -0.35, 1.55, 34)(t),
        },
        {
          s: 7.5,
          card: ['San Francisco is free', 'New York is next.'],
          begin: () => {
            s.haze(0.25);
            g.world.prewarm(v.set(-1900, 0, -800));
          },
          run: t => {
            glide(
              s,
              [-1500, 180, 100],
              [-1700, 260, 300],
              [-2270, 110, -1000],
              [-2380, 100, -2000],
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
