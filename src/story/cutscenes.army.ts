import * as THREE from 'three';
import {SERGEANT, SOLDIERS} from '../core/assets.ts';
import {smoothstep} from '../core/math.ts';
import {BAND} from './missions.xanthi.ts';
import type {Cutscene, Scenes, Shot} from './scenes.ts';
import {glide, portrait} from './shots.ts';

/** The morning after Xanthi: two generals become two privates. */
export const ENLISTED: Record<'recruits', (s: Scenes) => Cutscene> = {
  recruits(s) {
    const g = s.game,
      [x, z] = BAND,
      y = g.world.height(x, z),
      me = g.player,
      you = g.partner;
    let boss: ReturnType<Scenes['extra']>, envoy: ReturnType<Scenes['extra']>;
    const suv = g.vehicles.spawn('suv', x + 7, z - 5, 1.9, 'un', '#eef1f4');
    const talk = (
      say: Shot['say'],
      who: () => {pos: THREE.Vector3; yaw: number},
      sec: number,
      side: number,
    ): Shot => ({
      s: sec,
      say: say!,
      begin: () => {
        const p = who();
        boss.clip = p === boss.npc ? 'Talk' : 'Idle';
        envoy.clip = p === envoy.npc ? 'Talk' : 'Idle';
      },
      run: t => portrait(s, who(), 2.15, side, 1.6, 36)(t),
    });
    return {
      shots: [
        {
          s: 5.5,
          card: [
            'The next morning',
            'Somebody has come a long way to see them.',
          ],
          begin: () => {
            s.haze(0.8);
            g.aliens.clear();
            g.squad.clear();
            g.setInvasion(false, false, true);
            s.ship.visible = s.beam.visible = false;
            g.world.sky.hour = 8.6;
            g.world.sky.fill = 0.9;
            g.score('farewell');
            g.world.prewarm(new THREE.Vector3(x, 0, z));
            for (const h of [me, you]) h.dress(true, false);
            me.teleport(x - 1.6, z + 0.75, Math.PI / 2);
            you.teleport(x - 1.6, z - 0.75, Math.PI / 2);
            boss = s.extra(SERGEANT, x + 1.5, z + 0.7, -Math.PI / 2, 'sgt');
            envoy = s.extra(
              'ped_suit_f',
              x + 1.6,
              z - 0.8,
              -Math.PI / 2,
              'envoy',
            );
            for (let i = 0; i < 6; i++)
              s.extra(
                SOLDIERS[i % 3]!,
                x + 4 + (i % 2) * 1.4,
                z - 1 + Math.floor(i / 2) * 1.9,
                -Math.PI / 2,
              ).npc.arm(g.combat.specs.rifle);
          },
          run: t => {
            glide(
              s,
              [x - 13, y + 6, z + 13],
              [x - 6, y + 2.6, z + 7],
              [x, y + 1.6, z],
              [x, y + 1.3, z],
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.25, t));
          },
        },
        talk('ug_1', () => boss.npc, 9, 0.5),
        talk('ug_2', () => you, 2.6, -0.5),
        talk('ug_3', () => envoy.npc, 8, -0.5),
        talk('ug_4', () => me, 1.6, 0.5),
        talk('ug_5', () => envoy.npc, 8, 0.45),
        talk('ug_6', () => you, 5.4, 0.5),
        {
          ...talk('ug_7', () => me, 2.8, -0.5),
          begin: () => {
            envoy.clip = 'Idle';
            for (const h of [me, you]) h.dress(true, true);
            me.teleport(x - 1.6, z + 0.75, Math.PI / 2);
            you.teleport(x - 1.6, z - 0.75, Math.PI / 2);
          },
        },
        talk('ug_8', () => boss.npc, 8, -0.5),
        {
          s: 5.5,
          card: ['Generals of Greece', 'And privates of the whole world.'],
          begin: () => {
            boss.clip = 'Idle';
          },
          run: t => {
            glide(
              s,
              [x + 0.9, y + 1.75, z + 0.1],
              [x + 1.6, y + 2.1, z + 0.2],
              [x - 1.6, y + 1.5, z + 1],
              [x - 1.6, y + 1.6, z + 1],
              50,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        suv.tag = '';
        g.world.sky.hour = 11;
        g.career.recruit();
        for (const h of [me, you]) h.dress(true, true);
        g.placeCouple(x, z, -2.5);
        g.callVehicle('van');
      },
    };
  },
};
