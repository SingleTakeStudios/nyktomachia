import {WAR} from '../../config.ts';
import {t} from '../../i18n/i18n.ts';
import type {Game} from '../../game.ts';

/** How dense the dust is in a storm and between two of them, and how long each lasts. */
const DENSE = 0.05,
  THIN = 0.0055,
  CLEAR = 0.0003,
  BLOW = 50,
  REST = 45;
/** How far anyone can see in a storm, in metres. */
export const BLIND = 30;
/** The sand that the ship over Dubai keeps in the air. It comes and goes, a siren announces it, and it blinds both sides. With the beam it is over. */
export class Storm {
  on = true;
  private t = 0;
  private game: Game;
  constructor(game: Game) {
    this.game = game;
  }
  private get over() {
    const g = this.game;
    return !g.scenes.ship.visible || g.missions.index >= WAR.beam;
  }
  get thick() {
    const g = this.game;
    return this.over
      ? g.scenes.ship.visible
        ? 0.0016
        : CLEAR
      : (this.on ? DENSE : THIN) *
          [1, 1, 0.8, 0.6, 0.5][Math.min(g.missions.index, 4)]!;
  }
  /** How far the aliens see. High up it is always clear. */
  get sight() {
    return this.on && !this.over && this.game.player.pos.y < 45 ? BLIND : 110;
  }
  update(dt: number) {
    const g = this.game;
    if (this.over || g.cinematic) return;
    if ((this.t += dt) < (this.on ? BLOW : REST)) return;
    this.t = 0;
    this.on = !this.on;
    if (this.on) {
      g.audio.play('horn', {vol: 0.5, rate: 0.7});
      g.hud.toast(
        t('Sandstorm: nobody sees far now, and neither do they'),
        'info',
      );
    }
  }
  reset() {
    this.on = true;
    this.t = 0;
  }
}
