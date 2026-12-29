import { ATHENS, CITY, WAR } from '../config.ts';
import type { Game } from '../game.ts';
import { euros, t } from '../i18n/i18n.ts';
import { TOWNS, runwayDistance, townDistance, SITES } from '../world/layout.ts';
import { MISSIONS, type LineId, type Wave } from './missions.ts';
import type { Marker } from './runner.ts';

type Kind = 'nest' | 'raid' | 'ambush' | 'pod';
interface Plan { text: string; title: string; line: LineId; waves: Wave[]; /** Seconds to get there. */ time: number; pay: number }
const PLANS: Record<Kind, Plan> = {
  nest: { title: 'Something in the fields', text: 'Search the fields and clear the nest', line: 'ev_1', waves: [{ grunt: 3, drone: 1 }, { grunt: 4 }, { grunt: 2, brute: 1 }, { walker: 1, grunt: 2 }], time: 420, pay: 220 },
  raid: { title: 'Aliens in the town', text: 'Drive the aliens out of the town', line: 'ev_2', waves: [{ grunt: 4, drone: 1 }, { grunt: 3, brute: 1 }, { drone: 3, grunt: 2 }], time: 240, pay: 300 },
  ambush: { title: 'Ambush', text: 'Fight off the ambush', line: 'ev_3', waves: [{ drone: 2, grunt: 2 }, { drone: 3 }, { brute: 1, drone: 1 }], time: 240, pay: 160 },
  pod: { title: 'Fallen from the mainland', text: 'Find the pod and whatever was in it', line: 'ev_4', waves: [{ walker: 1, drone: 2 }, { brute: 2 }, { grunt: 5 }], time: 420, pay: 260 },
};
const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!, SEEN = 170, P = { x: 0, z: 0, dx: 0, dz: 0 };

/** Life after the war. Now and then some aliens turn up: they hid on the island, or came from the rest of the world. Each is a small mission that can be ignored. */
export class Encounters {
  private game: Game; private next = 55; private now: { kind: Kind; x: number; z: number; left: number; met: boolean; id: string; prop: { removeFromParent(): void } | null } | null = null; private n = 0; private last: Kind | null = null;
  constructor(game: Game) { this.game = game; }
  get active() { return this.now?.kind ?? null; }
  get objective() { return this.now ? t(PLANS[this.now.kind].text) : ''; }
  get markers(): Marker[] {
    const e = this.now; if (!e) return []; const live = e.met ? this.game.aliens.list.filter(a => a.alive && a.wave === e.id) : [];
    return live.length ? live.map(a => ({ x: a.pos.x, z: a.pos.z, r: 0, kind: 'danger' as const })) : [{ x: e.x, z: e.z, r: 0, kind: 'danger' }];
  }
  clear() { const e = this.now; if (e) { this.game.aliens.clear(e.id); e.prop?.removeFromParent(); } this.now = null; this.next = 70 + Math.random() * 60; }

  /** Starts one now. Without a `kind` it takes any that fits where the player is. Returns false when there is no good place. */
  start(kind?: Kind): boolean {
    const g = this.game, v = g.player.vehicle, fits: Kind[] = kind ? [kind] : ([...(CITY ? ['raid' as const] : ['nest' as const, 'raid' as const, 'pod' as const]), ...(v && v.speed > 9 ? ['ambush' as const, 'ambush' as const] : [])] as Kind[]).filter(k => CITY || k !== this.last), k = pick(fits), at = this.place(k); if (!at) return false;
    const p = PLANS[k]; this.last = k; let prop = null; if (k === 'pod' || k === 'nest') { prop = g.assets.model('pod'); prop.position.set(at[0], g.world.height(...at) - 0.4, at[1]); prop.rotation.set(0.22, this.n, 0.12); g.scene.add(prop); }
    this.now = { kind: k, x: at[0], z: at[1], left: p.time, met: false, id: `event${++this.n}`, prop }; g.hud.banner(t(p.title), t(p.text)); g.voice.say([p.line]); return true;
  }
  private place(k: Kind): [number, number] | null {
    const g = this.game, me = g.player.pos, w = g.world;
    if (k === 'ambush') { const v = g.player.vehicle, h = v ? v.s.yaw : g.player.yaw, r = w.roads.nearestPoint(me.x + Math.sin(h) * 130, me.z + Math.cos(h) * 130); return w.height(r.x, r.z) > 1.5 ? [r.x, r.z] : null; }
    if (k === 'raid') { const near = TOWNS.map(o => ({ o, d: Math.hypot(o.x - me.x, o.z - me.z) })).filter(x => x.d < 2800).sort((a, b) => a.d - b.d).slice(0, 3); if (!near.length) return null; const o = pick(near).o, r = w.roads.nearestPoint(o.x + (Math.random() - 0.5) * o.cols * o.block * 0.6, o.z + (Math.random() - 0.5) * o.rows * o.block * 0.6); return [r.x, r.z]; }
    for (let i = 0; i < 400; i++) { const e = pick(w.roads.edges); if (e.urban || e.len < 60) continue; w.roads.sample(e, e.a, 20 + Math.random() * (e.len - 40), P); const off = (34 + Math.random() * 26) * (Math.random() < 0.5 ? 1 : -1), x = P.x - P.dz * off, z = P.z + P.dx * off, d = Math.hypot(x - me.x, z - me.z), y = w.height(x, z);
      if (d < 320 || d > 1900 || y < 3 || Math.abs(w.height(x + 9, z) - w.height(x - 9, z)) > 6 || Math.abs(w.height(x, z + 9) - w.height(x, z - 9)) > 6 || g.nearSafeZone(x, z) || runwayDistance(x, z) < 60 || SITES.some(s => Math.hypot(s.x - x, s.z - z) < 90) || TOWNS.some(o => townDistance(o, x, z) < 25)) continue; return [x, z]; }
    return null;
  }

  update(dt: number) {
    const g = this.game, e = this.now, me = g.player.pos; if (!MISSIONS.length || g.missions.active || g.missions.index < WAR.over || g.missions.job || g.cinematic || g.ui.open) return;
    if (!e) { if ((this.next -= dt) > 0 || g.air.jet || g.player.down || g.partner.down || g.aliens.list.some(a => a.alive)) return; this.next = this.start() ? 0 : 8; return; }
    const d = Math.hypot(e.x - me.x, e.z - me.z), plan = PLANS[e.kind];
    if (!e.met) {
      if (d < SEEN && !g.air.jet) { e.met = true; g.missions.spawnWave(pick(plan.waves), e.x, e.z, e.id); return; }
      if ((e.left -= dt) < 0) { g.hud.toast(t('They got away'), 'bad'); this.clear(); } return;
    }
    const left = g.aliens.list.filter(a => a.alive && a.wave === e.id);
    if (left.length) { if (d > 900 && left.every(a => a.pos.distanceTo(me) > 700)) { g.hud.toast(t('They got away'), 'bad'); this.clear(); } return; }
    g.addCash(plan.pay); g.career.add(120); g.hud.toast(t(ATHENS ? 'Athens safer: {pay}' : CITY ? 'Thessaloniki safer: {pay}' : 'Island safer: {pay}', { pay: euros(plan.pay) }), 'good'); g.audio.play('mission', { vol: 0.6 }); if (Math.random() < 0.6) g.voice.say(['ev_5']); g.stats.encounters = (g.stats.encounters ?? 0) + 1; this.now = null; e.prop?.removeFromParent(); this.next = 100 + Math.random() * 110; g.save();
  }
}
