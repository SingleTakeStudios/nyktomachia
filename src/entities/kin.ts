import type {Game} from '../game.ts';
import {ALIENS} from './aliens.ts';
import {Ally} from './ally.ts';
import {Soldier, Squad} from './squad.ts';

/** One of Eldri's people with a gun in hand, on our side. Thinks and moves like any fighter of a squad; only the body is another. */
export class Kin extends Soldier {
  private readonly skin: Ally;
  constructor(
    game: Game,
    model: string,
    x: number,
    z: number,
    yaw: number,
    slot: number,
  ) {
    super(game, model, x, z, yaw, slot);
    this.skin = new Ally(game.assets, 0.95 + Math.random() * 0.12);
    this.rig.root.visible = false;
    game.scene.add(this.skin.rig.root);
    this.pose(0);
  }
  protected pose(dt: number) {
    super.pose(dt);
    const a = this.skin;
    if (!a) return;
    const c = ALIENS.grunt.clips,
      sp = Math.hypot(this.vel.x, this.vel.z);
    this.rig.root.visible = false;
    a.down = Math.min(1, Math.max(0, a.down + (this.down ? dt : -dt) / 0.7));
    if (!a.down) a.rig.topple(0, 0);
    a.clip = sp > 0.4 ? c.walk : this.aiming ? c.idle : 'Rest';
    a.pace =
      sp > 0.4 ? Math.min(3, Math.max(0.5, sp / ALIENS.grunt.gait![0])) : 1;
    a.pos.copy(this.pos);
    a.yaw = this.yaw;
    a.update(dt);
  }
  dispose() {
    super.dispose();
    this.skin.rig.dispose();
  }
}
Squad.kin = Kin;
