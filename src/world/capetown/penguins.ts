import type {CityEffect} from '../cityEffect.ts';
import type {Game} from '../../game.ts';
import {Rig} from '../../entities/rig.ts';
import {dampAngle} from '../../core/math.ts';

interface Bird {
  rig: Rig;
  x: number;
  z: number;
  yaw: number;
  t: number;
  walk: boolean;
}
const SEE = 130,
  HOME = {x: 472.6, z: -2153.5},
  SIZE = 1.62,
  FEET = 0.32,
  MIDDLE = 0.2; // the model hangs a little under and behind its own origin
/** The penguins on the beach at Cape Town. Nobody has ever stolen anything from them, and they behave like it. */
export class Penguins implements CityEffect {
  private game: Game;
  private birds: Bird[] = [];
  constructor(game: Game) {
    this.game = game;
    const clips = game.assets.animations('penguin');
    for (let i = 0; i < 14; i++) {
      const rig = new Rig(
          game.assets,
          'penguin',
          clips,
          SIZE * (0.9 + (i % 3) * 0.08),
        ),
        b = {
          rig,
          x: 470 + (i % 5) * 1.3 + Math.sin(i) * 0.5,
          z: -2152 - Math.floor(i / 5) * 1.5,
          yaw: i * 0.9,
          t: i * 0.7,
          walk: false,
        };
      rig.body.position.set(
        0,
        FEET * rig.body.scale.y,
        MIDDLE * rig.body.scale.z,
      );
      rig.play(i % 3 ? 'Idle' : 'Preen');
      game.scene.add(rig.root);
      this.birds.push(b);
      this.put(b);
    }
  }
  private put(b: Bird) {
    b.rig.root.position.set(
      b.x,
      this.game.world.collision.ground(b.x, b.z),
      b.z,
    );
    b.rig.root.rotation.y = b.yaw;
  }
  update(dt: number) {
    const c = this.game.camera.position,
      near = Math.hypot(c.x - HOME.x, c.z - HOME.z) < SEE;
    for (const b of this.birds) {
      b.rig.root.visible = near;
      if (!near) continue;
      const me = this.game.player.pos,
        dx = b.x - me.x,
        dz = b.z - me.z,
        d = Math.hypot(dx, dz),
        back = Math.hypot(b.x - HOME.x, b.z - HOME.z) > 7;
      if ((b.t -= dt) <= 0) {
        b.t = 3 + Math.random() * 7;
        b.walk = Math.random() < 0.35;
        b.yaw += b.walk ? Math.random() * 3 - 1.5 : 0;
        b.rig.play(
          b.walk
            ? 'Walk'
            : ['Idle', 'Preen', 'Shake', 'Bray'][
                Math.floor(Math.random() * 4)
              ]!,
          0.4,
        );
      }
      const shy = d < 2.2;
      if (shy && !b.walk) {
        b.walk = true;
        b.t = 1.6;
        b.rig.play('Walk', 0.2, 1.5);
      } // they let you pass, and no more than that
      if (b.walk) {
        b.yaw = dampAngle(
          b.yaw,
          shy
            ? Math.atan2(dx, dz)
            : back
              ? Math.atan2(HOME.x - b.x, HOME.z - b.z)
              : b.yaw,
          3,
          dt,
        );
        const v = shy ? 0.9 : 0.4;
        b.x += Math.sin(b.yaw) * v * dt;
        b.z += Math.cos(b.yaw) * v * dt;
      }
      this.put(b);
      b.rig.update(dt);
    }
  }
}
