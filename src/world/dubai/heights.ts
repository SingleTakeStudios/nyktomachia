import type {CityEffect} from '../cityEffect.ts';
import type {Game} from '../../game.ts';
import {WindowLift} from './lift.ts';
import {Storm} from './storm.ts';
import {Train} from './train.ts';

/** What only Dubai has: the sandstorm, the platform on the outside of the Needle, and the runaway train. */
export class Heights implements CityEffect {
  readonly storm: Storm;
  readonly lift: WindowLift;
  readonly train: Train;
  constructor(game: Game) {
    this.storm = new Storm(game);
    this.lift = new WindowLift(game);
    this.train = new Train(game);
  }
  update(dt: number) {
    this.storm.update(dt);
    this.lift.update(dt);
    this.train.update(dt);
  }
  /** When a mission begins again. */
  reset() {
    this.lift.stop();
    this.train.reset();
  }
}
