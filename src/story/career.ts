import {Source} from '../core/enums.ts';
import {FIRST, REGION, WAR} from '../config.ts';
import {Army, MISSION_XP, RECRUITED, SIGNED, expected} from '../core/ranks.ts';
import type {Game} from '../game.ts';

const KILL: Record<string, number> = {
  grunt: 15,
  drone: 18,
  brute: 40,
  walker: 50,
  titan: 300,
  mite: 5,
  stalker: 40,
  lancer: 55,
  warden: 60,
  colossus: 800,
  kaiju: 1500,
};

/** The couple's army career. They earn XP together from the day training ends, and every level is a promotion. First they serve Greece; from Istanbul on they serve the whole world, and keep the rank they had at home. */
export class Career {
  /** Earned in the Greek army. */ xp = 0;
  /** Earned in the army of the world. */ un = 0;
  /** XP gained in the last moments, for the overlay. */ recent = 0;
  private quiet = 0;
  private promoted = 0;
  private readonly game: Game;
  constructor(game: Game) {
    this.game = game;
    const e = game.events;
    e.on('alienKilled', k =>
      this.add(
        (KILL[k.kind] ?? 10) *
          (k.by === Source.Player
            ? 1
            : k.by === Source.Partner
              ? 0.6
              : k.by === Source.Ally
                ? 0.25
                : 0),
      ),
    );
    e.on('objectDestroyed', () => this.add(150));
    e.on('partnerRevived', () => this.add(20));
    e.on('delivery', () => this.add(60));
    e.on('missionDone', () =>
      this.add(MISSION_XP[FIRST[REGION] + game.missions.index] ?? 0),
    );
  }
  get enlisted() {
    return this.game.missions.index >= WAR.army || this.game.player.uniformed;
  }
  /** From the scene in which the world takes them on, at the end of Xanthi. */
  get recruited() {
    return this.game.story >= RECRUITED || this.game.flags.has('recruited');
  }
  get army(): Army {
    return this.recruited ? Army.World : Army.Greece;
  }
  /** Their rank in the army they serve in now. */
  get now() {
    return this.recruited
      ? Army.World.standing(this.un, this.game.story >= SIGNED)
      : this.home;
  }
  /** Their rank in Greece, which they keep. */
  get home() {
    return Army.Greece.standing(this.xp, this.recruited);
  }
  /** Both careers count. */
  get level() {
    return this.home.level + (this.recruited ? this.now.level : 0);
  }
  /** What experience adds to their health and to the damage of their guns. */
  get health() {
    return this.bonus('health');
  }
  get power() {
    return (
      (1 + this.bonus('damage')) * (this.game.settings.cheatDamage ? 10 : 1)
    );
  }
  private bonus(what: 'health' | 'damage') {
    if (!this.enlisted) return 0;
    const {Greece, World} = Army;
    return (
      Greece.perLevel[what] * (this.home.level - 1) +
      (this.recruited ? World.perLevel[what] * this.now.level : 0)
    );
  }

  /** Saves from before ranks existed, or from when there was only one army, get credit for the missions already done. */
  reset(save: {xp?: number; un?: number} | null | undefined, story: number) {
    const usual = expected(story);
    this.xp = save?.xp ?? usual.xp;
    this.un = save?.un ?? usual.un;
    this.recent = this.quiet = this.promoted = 0;
  }
  /** Out of one army and into the other. */
  recruit() {
    this.game.flags.add('recruited');
    this.raise();
  }
  add(n: number) {
    n = Math.round(n);
    if (n <= 0 || !this.enlisted) return;
    const before = this.now.level;
    if (this.recruited) this.un += n;
    else this.xp += n;
    this.recent += n;
    this.quiet = 2.2;
    if (this.now.level !== before) this.raise();
  }
  private raise() {
    const g = this.game;
    this.promoted = this.now.level;
    g.applyHealth();
    for (const h of [g.player, g.partner])
      if (!h.down) h.health = Math.min(h.maxHealth, h.health + 30);
    g.arsenal.refill(0.25);
  }
  update(dt: number) {
    if ((this.quiet -= dt) < 0) this.recent = 0;
    const g = this.game;
    if (!this.promoted || g.cinematic || g.hud.titled || g.player.down) return;
    g.hud.promotion();
    g.audio.play('mission', {vol: 0.9});
    this.promoted = 0;
  }
}
