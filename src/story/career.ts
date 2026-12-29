import { Source } from '../core/enums.ts';
import { FIRST, REGION, WAR } from '../config.ts';
import { MISSION_XP, PER_LEVEL, expectedXp, standing } from '../core/ranks.ts';
import type { Game } from '../game.ts';

const KILL: Record<string, number> = { grunt: 15, drone: 18, brute: 40, walker: 50, titan: 300, mite: 5, stalker: 40, lancer: 55, warden: 60, colossus: 800, kaiju: 1500 };

/** The couple's army career. They earn XP together from the day training ends, and every level is a promotion. */
export class Career {
  xp = 0; /** XP gained in the last moments, for the overlay. */ recent = 0; private quiet = 0; private promoted = 0; private readonly game: Game;
  constructor(game: Game) {
    this.game = game; const e = game.events;
    e.on('alienKilled', k => this.add((KILL[k.kind] ?? 10) * (k.by === Source.Player ? 1 : k.by === Source.Partner ? 0.6 : k.by === Source.Ally ? 0.25 : 0)));
    e.on('objectDestroyed', () => this.add(150)); e.on('partnerRevived', () => this.add(20)); e.on('delivery', () => this.add(60)); e.on('missionDone', () => this.add(MISSION_XP[FIRST[REGION] + game.missions.index] ?? 0));
  }
  get enlisted() { return this.game.missions.index >= WAR.army || this.game.player.uniformed; }
  get now() { return standing(this.xp); }
  /** What experience adds to their health and to the damage of their guns. */
  get health() { return this.enlisted ? PER_LEVEL.health * (this.now.level - 1) : 0; }
  get power() { return this.enlisted ? 1 + PER_LEVEL.damage * (this.now.level - 1) : 1; }

  /** Saves from before ranks existed get credit for the missions already done. */
  reset(xp: number | undefined, story: number) { this.xp = xp ?? expectedXp(story); this.recent = this.quiet = this.promoted = 0; }
  add(n: number) {
    n = Math.round(n); if (n <= 0 || !this.enlisted) return; const before = this.now.level; this.xp += n; this.recent += n; this.quiet = 2.2; const after = this.now.level; if (after === before) return;
    const g = this.game; this.promoted = after; g.applyHealth(); for (const h of [g.player, g.partner]) if (!h.down) h.health = Math.min(h.maxHealth, h.health + 30); g.arsenal.refill(0.25);
  }
  update(dt: number) {
    if ((this.quiet -= dt) < 0) this.recent = 0; const g = this.game; if (!this.promoted || g.cinematic || g.hud.titled || g.player.down) return;
    g.hud.promotion(this.promoted); g.audio.play('mission', { vol: 0.9 }); this.promoted = 0;
  }
}
