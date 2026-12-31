import type {CityEffect} from '../cityEffect.ts';
import type {Game} from '../../game.ts';
import {idleIntent} from '../../entities/hero.ts';
import {t} from '../../i18n/i18n.ts';

/** Where the other one can be: on either bank, and always just out of reach. */
const CORNERS: readonly (readonly [number, number])[] = [
    [1645, -41],
    [887, -1209],
    [1944, -297],
    [-505, -149],
    [931, 694],
    [2061, 761],
    [1402, 1532],
    [-1416, 547],
  ],
  CLOSE = 130,
  REST = 30;
/** The ship over Paris takes each other. Nobody is gone, and nobody can find the one they look for: whoever comes near has just missed them. The story is played by one of the two at a time. */
export class Parted implements CityEffect {
  /** Where the other one stands. */
  readonly spot = {x: 0, z: 0, yaw: 0};
  private game: Game;
  private rest = 0;
  private missed = 0;
  private told = false;
  constructor(game: Game) {
    this.game = game;
  }
  /** They were torn apart, and have not met again yet. */
  get on() {
    const g = this.game,
      i = g.missions?.index ?? 0;
    return (
      !!g.scenes?.ship.visible &&
      !g.flags.has('joined') &&
      (g.flags.has('parted') || (i > 0 && i < 4))
    );
  }
  /** The other one is somewhere else right now, and thinks for themselves. */
  get apart() {
    return this.on && !this.game.cinematic && !this.game.air.flying;
  }
  settle() {
    this.rest = 0;
    this.told = false;
    if (this.on) this.hide();
  }
  /** The light comes down between them. */
  split(x: number, z: number, yaw = 0) {
    this.game.flags.delete('joined');
    this.game.flags.add('parted');
    this.stand(x, z, yaw);
  }
  /** They have found each other. */
  join() {
    this.game.flags.delete('parted');
    this.game.flags.add('joined');
    this.rest = 0;
  }
  /** Now the other one: they are at this place, and whoever was played until now stays where they are. */
  turn(x: number, z: number, yaw: number) {
    const g = this.game,
      me = g.player,
      p = me.pos;
    if (me.vehicle) me.leaveSeat();
    const from = [p.x, p.z, me.yaw] as const;
    [g.player, g.partner] = [g.partner, me];
    for (const h of [g.player, g.partner]) {
      if (h.down) h.revive(h.maxHealth);
      h.health = h.maxHealth;
    }
    g.player.teleport(x, z, yaw);
    this.stand(...from);
    if (this.near(x, z)) this.hide();
    g.cam.yaw = yaw;
    g.cam.snap();
    g.world.prewarm(g.player.pos);
    g.callVehicle('van');
    g.events.emit('heroSwapped', null);
  }
  private near(x: number, z: number) {
    return Math.hypot(this.spot.x - x, this.spot.z - z) < CLOSE;
  }
  private stand(x: number, z: number, yaw: number) {
    this.spot.x = x;
    this.spot.z = z;
    this.spot.yaw = yaw;
  }
  /** The corner that is nearest but still too far. */
  private hide() {
    const p = this.game.player.pos,
      d = (c: readonly [number, number]) => Math.hypot(c[0] - p.x, c[1] - p.z),
      c = CORNERS.filter(q => d(q) > 420).sort((a, b) => d(a) - d(b))[
        this.missed % 2
      ]!;
    this.stand(c[0], c[1], this.missed);
  }
  /** They cannot hold hands, but they can whistle, and the other one always answers. */
  whistle() {
    const g = this.game;
    if (g.player.down) return;
    if (this.rest > 0) {
      g.hud.toast(t('Listen first'));
      return;
    }
    this.rest = REST;
    const p = g.player;
    p.health = Math.min(p.maxHealth, p.health + 45);
    g.audio.play('ui_ok', {rate: 1.7});
    g.audio.play('ui_ok', {rate: 2.2, vol: 0.5});
    g.hud.toast(t('{name} whistles back', {name: g.partner.name}), 'good');
  }
  update(dt: number) {
    if ((this.rest -= dt) < 0) this.rest = 0;
    if (!this.apart) return;
    const g = this.game,
      me = g.partner,
      s = this.spot;
    if (!this.told && !g.missions.setPiece) {
      this.told = true;
      g.hud.hint(
        t(
          'You are alone. [Tab] whistles: the other one whistles back, and it helps.',
        ),
      );
    }
    if (this.near(g.player.pos.x, g.player.pos.z)) {
      this.missed++;
      this.hide();
      g.hud.toast(
        t(
          this.missed % 2
            ? 'Gone a moment ago. The coffee is still warm.'
            : 'Just missed. The chair is still swinging.',
        ),
      );
    }
    if (me.vehicle) me.leaveSeat();
    if (me.down) me.revive(me.maxHealth);
    me.health = me.maxHealth;
    if (Math.hypot(me.pos.x - s.x, me.pos.z - s.z) > 1.5)
      me.teleport(s.x, s.z, s.yaw);
    me.step(dt, idleIntent());
  }
}
