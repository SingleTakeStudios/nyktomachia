import {Ground} from '../core/enums.ts';
import type {Vector3} from 'three';
import type {Game} from '../game.ts';
import {surfaceAt} from '../world/surface.ts';

/** How loud each ground is, and how much running adds. */
const LOUD: Record<Ground, number> = {
  asphalt: 0.5,
  stone: 0.6,
  grass: 0.5,
  dirt: 0.52,
  sand: 0.42,
  rock: 0.62,
  water: 0.7,
  metal: 0.62,
  slime: 0.55,
};
export interface Step {
  /** 0 a stroll, 1 a sprint. */ force: number;
  /** 1 for a person; bigger bodies sound deeper and carry further. */ weight?: number;
  /** Carries equipment that rattles. */ gear?: boolean;
  /** One of the couple. */ near?: boolean;
}

/** The sound of everything that walks. Whoever has legs reports each foot that lands; the ground decides what is heard. */
export class Footsteps {
  private game: Game;
  private last = 0;
  /** Steps heard so far, by ground. */ readonly count: Partial<
    Record<Ground, number>
  > = {};
  constructor(game: Game) {
    this.game = game;
  }
  fall(pos: Vector3, s: Step) {
    const g = this.game,
      weight = s.weight ?? 1,
      range = (s.near ? 34 : 24) * Math.sqrt(Math.max(1, weight));
    if (g.scenes.inSpace || pos.distanceTo(g.camera.position) > range) return;
    const on = surfaceAt(g.world, pos.x, pos.z),
      n = (this.last = (this.last + 1 + Math.floor(Math.random() * 2)) % 3) + 1,
      rate = (1.04 - s.force * 0.06) / weight ** 0.28;
    this.count[on] = (this.count[on] ?? 0) + 1;
    g.audio.play(`step_${on}${n}`, {
      at: pos,
      vol:
        LOUD[on] *
        (0.55 + s.force * 0.55) *
        (s.near ? 1 : 0.85) *
        Math.min(1.6, weight ** 0.4),
      rate,
      range,
      gap: 0.02,
    });
    if (s.gear && s.force > 0.3)
      g.audio.play('step_gear', {
        at: pos,
        vol: 0.12 + s.force * 0.16,
        range: 16,
        gap: 0.05,
      });
    if (weight > 2)
      g.audio.play('step_heavy', {
        at: pos,
        vol: Math.min(1, weight / 9),
        rate: 1.25 - Math.min(0.5, weight / 20),
        range: range * 1.3,
        gap: 0.05,
      });
  }
  /** Both feet at once, after a jump or a fall. `speed` is how fast it came down. */
  land(pos: Vector3, speed: number) {
    this.fall(pos, {force: 1, near: true, gear: true});
    if (speed > 3)
      this.game.audio.play('land', {
        at: pos,
        vol: Math.min(1, speed / 12),
        range: 34,
      });
  }
}
