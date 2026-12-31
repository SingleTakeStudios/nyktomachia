import {DeckPlace} from '../core/enums.ts';
import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {AT} from '../world/shipDeck.ts';
import {HALL} from './missions.finale.ts';
import type {Cutscene, Scenes, Shot} from './scenes.ts';

type Six = readonly [
  x: number,
  y: number,
  z: number,
  tx: number,
  ty: number,
  tz: number,
  fov: number,
];
/** How fast they walk, in metres a second. */
const PACE = 1.35,
  /** Where they walk, and where the door is, in metres into the ship. */ WALK = 24,
  STOP = 103,
  DOOR = 117.4;

/** The last steps: a dark corridor, two couriers in their work clothes, one parcel, and a door made of light. The teaser "Signature required" is filmed from this. */
export const DOORSTEP: Record<'doorstep', (s: Scenes) => Cutscene> = {
  doorstep(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      slab = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 6.4),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(1.5, 1.36, 1.18),
          side: THREE.DoubleSide,
          fog: false,
        }),
      ),
      light = new THREE.PointLight(0xffe6c8, 0, 70, 1.35),
      black = new THREE.MeshBasicMaterial({
        color: 0x05030a,
        side: THREE.DoubleSide,
      }),
      wall = (w: number, h: number) =>
        new THREE.Mesh(
          new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0),
          black,
        ),
      // the bright panels at both ends would give the door away
      ahead = wall(9.8, 6.6),
      behind = wall(48, 14);
    /** The door is `z` metres into the ship and `wide` metres open. It is the only light there is. */
    const door = (z: number, wide: number, power: number) => {
      slab.position.set(AT.x, AT.y + 3.2, AT.z + z);
      slab.scale.x = Math.max(0.001, wide);
      light.position.set(AT.x, AT.y + 3.6, AT.z + z - 1.5);
      light.intensity = power;
      ahead.position.set(AT.x, AT.y, AT.z + z + 0.05);
    };
    behind.position.set(AT.x, AT.y, AT.z + 2);
    const stand = (z: number, pace: number) => {
      me.teleport(AT.x - 0.475, AT.z + z, 0);
      you.teleport(AT.x + 0.475, AT.z + z - 0.3, 0);
      g.missions.carry('parcel', true);
      if (pace) for (const h of [me, you]) s.walk(h, pace);
    };
    const shot = (
      sec: number,
      z: number,
      pace: number,
      power: number,
      cam: (p: THREE.Vector3, t: number) => Six,
      more: Partial<Shot> = {},
    ): Shot => ({
      s: sec,
      ...more,
      begin: () => {
        stand(z, pace);
        door(z === STOP ? DOOR : 50, z === STOP ? 0.12 : 6, power);
        more.begin?.();
      },
      run: (t, dt) => {
        const [x, y, zz, tx, ty, tz, fov] = cam(me.pos, t * sec);
        s.look(new THREE.Vector3(x, y, zz), new THREE.Vector3(tx, ty, tz), fov);
        more.run?.(t, dt);
      },
    });
    return {
      shots: [
        shot(
          5,
          WALK,
          PACE,
          260,
          p => [
            p.x + 1.5,
            p.y + 0.22,
            p.z + 1.9,
            p.x + 0.35,
            p.y + 0.3,
            p.z,
            36,
          ],
          {
            begin: () => {
              g.aliens.clear();
              g.squad.clear();
              g.deck.go(DeckPlace.Inside);
              s.haze(1);
              g.world.sky.lamp = 0.08;
              g.world.sky.fill = -0.86;
              g.arsenal.unarmed = true;
              for (const h of [me, you]) h.dress(false);
              s.add(slab, light, ahead, behind);
              stand(WALK, PACE);
            },
            run: t => g.renderer.set('fade', 1 - smoothstep(0, 0.2, t)),
          },
        ),
        shot(4.2, WALK, PACE, 260, (p, t) => [
          p.x + 0.95 - t * 0.05,
          p.y + 1.2,
          p.z + 1.5,
          p.x + 0.1,
          p.y + 1.08,
          p.z,
          34,
        ]),
        shot(
          4.6,
          WALK,
          PACE,
          70,
          (p, t) => [
            AT.x + 0.2,
            p.y + 0.8,
            p.z - 3.4 + t * 0.12,
            AT.x,
            p.y + 1.6,
            p.z + 6,
            46,
          ],
          {say: 'od_1'},
        ),
        shot(
          4.4,
          WALK,
          0,
          200,
          (p, t) => [
            p.x + 0.5,
            p.y + 1.52,
            p.z + 2.1 - t * 0.05,
            p.x + 0.4,
            p.y + 1.46,
            p.z,
            36,
          ],
          {say: 'od_2'},
        ),
        shot(
          8.6,
          STOP,
          0,
          2,
          (p, t) => [
            AT.x + 0.3,
            p.y + 0.4,
            p.z - 5.6 + t * 0.2,
            AT.x,
            p.y + 2.5,
            p.z + 12,
            46,
          ],
          {
            begin: () => {
              g.audio.play('door', {vol: 0.7, rate: 0.45});
            },
            run: t => {
              const open = 0.12 + 8.8 * smoothstep(0.14, 0.54, t);
              door(DOOR, open, 150 * Math.min(1, open / 9));
              g.renderer.set('fade', smoothstep(0.93, 1, t));
            },
          },
        ),
      ],
      end: () => {
        g.missions.carry('parcel', false);
        g.deck.go(null);
        g.world.sky.fill = 0;
        g.arsenal.unarmed = false;
        for (const h of [me, you]) h.dress(false);
        g.placeCouple(...HALL, Math.PI);
      },
    };
  },
};
