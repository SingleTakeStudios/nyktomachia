import sounds from '../config/sounds.json' with {type: 'json'};
import {REGION} from '../config.ts';
import type {Game} from '../game.ts';
import type {CityEffect} from './cityEffect.ts';

interface Bed {
  sound: string;
  vol: number;
  /** What is left of it while the aliens hold the place. */ war: number;
  /** Only heard round one spot: x, z and how far. */ near?: number[];
}
const BEDS: readonly Bed[] =
    (sounds.places as Record<string, Bed[]>)[REGION] ?? [],
  QUIET_AT = 260;
/** What a place sounds like when nobody does anything: cicadas, gulls, traffic, rain. Most of it falls silent when the ships arrive. */
export class Ambience implements CityEffect {
  private game: Game;
  private wait = 0;
  constructor(game: Game) {
    this.game = game;
  }
  update(dt: number) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.2;
    const g = this.game,
      me = g.player.pos,
      w = g.world,
      inside = !!w.deck || w.sky.indoors || w.sky.space,
      high = Math.max(
        0,
        1 -
          Math.max(0, g.camera.position.y - w.collision.ground(me.x, me.z)) /
            QUIET_AT,
      );
    for (const b of BEDS) {
      const far = b.near
        ? Math.max(
            0,
            1 - Math.hypot(me.x - b.near[0]!, me.z - b.near[1]!) / b.near[2]!,
          )
        : 1;
      g.audio.bed(
        b.sound,
        inside ? 0 : b.vol * high * far * (g.invaded ? b.war : 1),
      );
    }
  }
}
