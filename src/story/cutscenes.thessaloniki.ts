import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {SHIP, hullBelow} from '../world/mothership.ts';
import {WHITE_TOWER} from './missions.thessaloniki.ts';
import type {Cutscene, Scenes} from './scenes.ts';
import {ease, glide, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z,
  [TX, TZ] = WHITE_TOWER;

/** What happens in Thessaloniki, and the end of the beam, which every city shares. */
export const NORTH: Record<
  'gulf' | 'horns' | 'severed',
  (s: Scenes) => Cutscene
> = {
  /** The city from the sea, the beam over the gulf, and a jet that nobody expected. */
  gulf(s) {
    const g = s.game,
      jet = g.air.outfit(g.assets.model('jet')),
      gear = jet.getObjectByName('Gear');
    if (gear) gear.visible = false;
    return {
      shots: [
        {
          s: 7.5,
          say: 'ts_1',
          begin: () => {
            s.haze(0.55);
            g.world.prewarm(v.set(-300, 0, 700));
          },
          run: t => {
            glide(
              s,
              [-1500, 240, 2050],
              [-560, 90, 1420],
              [32, 30, 797],
              [32, 20, 797],
              48,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 7.5,
          say: 'ts_2',
          begin: () => {
            s.haze(0.7);
            g.audio.play('mothership', {vol: 0.6});
          },
          run: glide(
            s,
            [230, 16, 1010],
            [170, 34, 960],
            [X, 190, Z],
            [X, 330, Z],
            62,
          ),
        },
        {
          s: 5.5,
          say: 'ts_3',
          begin: () => {
            s.add(jet);
            g.audio.play('missile', {vol: 0.5, rate: 0.5});
          },
          run: t => {
            const d = 900 - t * 1400;
            jet.position.set(TX - 300 + d * 0.25, 150 - t * 20, TZ + 260 + d);
            jet.rotation.set(0, Math.PI + 0.25, Math.sin(t * 4) * 0.2, 'YXZ');
            s.look(v.set(TX - 210, 118, TZ + 300), w.copy(jet.position), 50);
            g.world.prewarmAt(v);
          },
        },
        {
          s: 5,
          card: ['Thessaloniki', 'The sea is going the wrong way.'],
          begin: () => {
            jet.removeFromParent();
            s.haze(1);
            g.world.sky.fill = 0.8;
            g.placeCouple(TX, TZ, -2.3);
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
        jet.removeFromParent();
        g.placeCouple(TX, TZ, -2.3);
        g.callVehicle('van');
      },
    };
  },
  /** The charge goes off. The beam dies from the bottom up, and the ship is alone in the sky. */
  severed(s) {
    const g = s.game,
      low = Math.max(0, g.world.height(X, Z)),
      high = hullBelow(0) - 12;
    let next = 0;
    return {
      shots: [
        s.leave(0.8),
        {
          s: 5,
          begin: () => {
            g.aliens.clear();
            g.squad.clear();
            g.combat.clear();
            s.haze(0.6);
            next = 0;
            g.fx.explosion(new THREE.Vector3(X, low + 4, Z), 34);
            g.audio.play('explosion', {vol: 1.4, rate: 0.5});
          },
          run: (t, dt) => {
            s.look(
              v.set(X - 300, low + 85, Z + 250),
              w.set(X, low + 60 + t * 90, Z),
              58,
            );
            g.world.prewarmAt(v);
            g.renderer.set('fade', 1 - smoothstep(0, 0.1, t));
            if ((next -= dt) < 0 && dt) {
              next = 0.16;
              g.fx.explosion(
                w
                  .set(
                    X + (Math.random() - 0.5) * 16,
                    low + 6 + t * (high - low),
                    Z + (Math.random() - 0.5) * 16,
                  )
                  .clone(),
                26 + t * 60,
                true,
              );
              g.audio.play('explosion', {vol: 0.6, gap: 0.2, rate: 0.8});
            }
            if (t > 0.72) {
              s.beam.visible = false;
              if (s.root) s.root.visible = false;
            }
            g.fx.shake = 0.5;
          },
        },
        {
          s: 4.4,
          begin: () => {
            s.haze(0.45);
            s.beam.visible = false;
            if (s.root) s.root.visible = false;
            g.audio.play('mothership', {vol: 1.1});
          },
          run: t => {
            s.ship.rotation.z = Math.sin(t * 9) * 0.02 * (1 - t);
            s.look(
              v.set(X - 1500, low + 300 + t * 40, Z + 1500),
              w.set(X, SHIP.y - 60, Z),
              60,
            );
            g.world.prewarmAt(v);
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        s.beam.visible = false;
        if (s.root) s.root.visible = false;
        s.ship.rotation.z = 0;
      },
    };
  },
  /** The gulf is still. The tugboats sound their horns, and Stratos has one more errand. */
  horns(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = TX,
      z = TZ,
      people = [
        'ped_hoodie_f',
        'ped_tweed_m',
        'ped_tee_f',
        'ped_denim_m',
        'ped_green_f',
        'ped_suit_m',
      ];
    let stratos: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 9,
          say: 'te_1',
          begin: () => {
            s.haze(0.45);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            s.ship.visible = false;
            g.world.sky.hour = 9.4;
            g.audio.play('horn', {vol: 0.6, rate: 0.32});
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            glide(
              s,
              [420, 60, 1350],
              [260, 130, 1500],
              [32, 20, 797],
              [-300, 40, 500],
              54,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 4.6,
          say: 'te_2',
          begin: () => {
            s.haze(0.9);
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, -1.4);
            you.teleport(x + 0.1, z + 1.3, -1.4);
            stratos = s.extra('ped_worker_m', x - 2.5, z + 0.9, 1.6, 'stratos');
            stratos.clip = 'Talk';
            people.forEach((m, i) =>
              s.extra(m, x + 3 + (i % 3) * 1.5, z - 3 + i * 1.3, -1.4),
            );
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, stratos.npc, 2.2, -0.5, 1.6, 36)(t),
        },
        {
          s: 3.2,
          say: 'te_3',
          begin: () => {
            stratos.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 1.55, 36)(t),
        },
        {
          s: 7.5,
          card: ['Thessaloniki is free', 'Serres is next.'],
          begin: () => {
            g.audio.play('horn', {vol: 0.5, rate: 0.36});
          },
          run: t => {
            const y = g.world.height(x, z);
            glide(
              s,
              [x + 9, y + 3, z + 6],
              [x + 90, y + 60, z + 120],
              [x, y + 2, z],
              [32, 24, 797],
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
        g.placeCouple(x, z, -2.3);
        g.callVehicle('van');
      },
    };
  },
};
