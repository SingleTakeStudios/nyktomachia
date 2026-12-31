import type {CityEffect} from '../cityEffect.ts';
import {WAR} from '../../config.ts';
import {clamp, damp} from '../../core/math.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';
import {STOVES} from './layout.ts';

/** Seconds on foot from warm to frozen, and beside a stove from frozen to warm. */
const LAST = 95,
  THAW = 7,
  NEAR = 11;
/** Nobody took anything from Antarctica. It is simply cold. On foot one freezes, slower when the two stay close together; the van, a stove and the old ship are warm. */
export class Cold implements CityEffect {
  /** 1 warm, 0 frozen. */
  warm = 1;
  private game: Game;
  private told = 0;
  private pale = 0;
  constructor(game: Game) {
    this.game = game;
  }
  get on() {
    const g = this.game;
    return (
      (g.missions?.index ?? 0) < WAR.over &&
      !g.world.deck &&
      !g.air.flying &&
      !g.player.down &&
      !g.player.canopy
    );
  }
  settle() {
    this.warm = 1;
    this.told = 0;
    this.pale = 0;
  }
  /** Something warm is within reach. */
  get sheltered() {
    const g = this.game,
      p = g.player.pos;
    return (
      !!g.player.vehicle ||
      STOVES.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < NEAR)
    );
  }
  update(dt: number) {
    const g = this.game;
    if (g.cinematic) return;
    const p = g.player,
      together = !g.partner.down && g.partner.pos.distanceTo(p.pos) < 3.5;
    this.warm = clamp(
      this.warm +
        (!this.on || this.sheltered
          ? dt / THAW
          : (-dt / LAST) * (together ? 0.55 : 1)),
      0,
      1,
    );
    if (this.warm < 0.35 && this.told < 1) {
      this.told = 1;
      g.hud.hint(
        t(
          'You are freezing. Get into the van or stand by a stove. Staying close together helps.',
        ),
      );
    }
    if (this.warm <= 0 && this.told < 2) {
      this.told = 2;
      g.hud.toast(t('Frozen to the bone'), 'bad');
    }
    if (this.warm > 0.8) this.told = 0;
    if (this.on && this.warm <= 0) {
      p.sinceHurt = Math.min(p.sinceHurt, 1);
      if (p.health > 15 && !p.charmed)
        p.health = Math.max(15, p.health - 2.2 * dt);
    } // it wears one down, but it never kills
    const pale = this.pale;
    this.pale = damp(
      this.pale,
      this.on ? clamp((0.45 - this.warm) / 0.45, 0, 1) * 0.8 : 0,
      2,
      dt,
    );
    if (this.pale < 0.004) this.pale = 0;
    if (this.pale || pale) g.renderer.set('mute', this.pale);
  }
}
