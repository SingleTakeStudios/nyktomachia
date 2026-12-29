import * as THREE from 'three';
import { ATHENS, HEROES, THESSALONIKI, WAR, otherHero } from '../config.ts';
import type { Game } from '../game.ts';
import { language, t } from '../i18n/i18n.ts';
import greek from './lines.el.json';
import lines from './lines.json';
import type { LineId } from './missions.ts';

const NAMES: Record<string, string> = { dora: 'Dora', sgt: 'Sgt. Drakos', prof: 'Prof. Galanis', radio: 'Radio Meltemi', nar: 'Narrator', sol: 'Soldier', envoy: 'UN envoy', irini: 'Irini', stratos: 'Stratos', mother: 'The pilot\'s mother', ...(ATHENS ? { civ_f: 'Athenian', civ_m: 'Athenian' } : THESSALONIKI ? { civ_f: 'Passer-by', civ_m: 'Passer-by' } : { civ_f: 'Islander', civ_m: 'Islander' }) };

/** Dialogue queue, subtitles and contextual barks. Story lines always win over barks. */
export class VoiceDirector {
  private queue: LineId[] = []; private busy = 0; private barkAt = new Map<string, number>(); private game: Game; private quiet = 0; private radioT = 45; private civT = 0; private token = 0; private speaker: string | null = null;
  constructor(game: Game) {
    this.game = game; const b = this.bark.bind(this), e = game.events;
    e.on('alienKilled', k => { if (k.by === 'partner') b(Math.random() < 0.5 ? 'b_kill1' : 'b_kill2', 22); else if (k.by === 'player' && Math.random() < 0.3) b('b_nice', 30); });
    e.on('partnerDowned', () => b('b_down', 4)); e.on('partnerRevived', () => b('b_saved', 4)); e.on('playerRevived', () => b('b_revive', 4)); e.on('vehicleCrash', c => { if (c.impact > 9) b('b_crash', 35); }); e.on('vehicleAirtime', () => b('b_air', 40));
    e.on('playerHurt', () => { if (game.player.health < 35) b('b_hurt', 45); }); e.on('overdrive', () => b('b_over', 1)); e.on('heroSwapped', () => b('b_swap', 25));
  }
  say(ids: LineId[]) { this.queue.push(...ids); }
  /** Speaks next, ahead of anything already waiting. */
  interject(id: LineId) { this.queue.unshift(id); }
  /** Forgets lines that no longer make sense. */
  drop(...ids: (LineId | undefined)[]) { this.queue = this.queue.filter(q => !ids.includes(q)); }
  pending(id: LineId) { return this.queue.includes(id); }
  /** Hero id or role of whoever is talking right now. */
  get speaking() { return this.busy > 0.2 ? this.speaker : null; }
  /** Seconds of the current line still to be heard. */
  get left() { return this.queue.length ? Math.max(this.busy, 1.5) : Math.max(0, this.busy); }
  get talking() { return this.busy > 0 || this.queue.length > 0; }
  clear() { this.queue = []; this.busy = 0; this.token++; this.game.audio.hush(); this.game.hud.subtitle('', ''); }
  bark(id: LineId, gap: number) {
    const now = this.game.time;
    if (this.talking || this.quiet > 0 || this.game.cinematic || now - (this.barkAt.get(id) ?? -999) < gap) return;
    if (lines[id][0] === 'partner' && this.game.partner.down && id !== 'b_down') return;
    this.barkAt.set(id, now); this.play(id); this.quiet = 3.5;
  }
  /** Someone on the street reacts, positioned in the world. */
  civilian(at: THREE.Vector3, female: boolean) { if (this.talking || this.civT > 0 || at.distanceTo(this.game.player.pos) > 20) return; this.civT = 7; this.play(this.game.invaded ? (female ? 'c_ped3' : 'c_ped4') : female ? 'c_ped1' : 'c_ped2'); }
  private play(id: LineId) {
    const [role, text] = lines[id] as [string, string], g = this.game, hero = role === 'lead' ? g.player.id : role === 'partner' ? otherHero(g.player.id) : null, who = hero ?? role, tk = ++this.token; this.speaker = who;
    this.busy = 1.2 + text.length * 0.06; g.hud.subtitle(t(hero ? HEROES[hero].name : NAMES[role] ?? role), language() === 'el' ? greek[id] : text, hero ?? 'radio');
    void g.audio.say(`${language() === 'el' ? 'el/' : ''}${id}.${who}`).then(d => { if (d && tk === this.token) this.busy = d + 0.25; });
  }
  update(dt: number) {
    this.quiet -= dt; this.civT -= dt; for (const h of [this.game.player, this.game.partner]) h.rig.speaking = this.speaking === h.id;
    if (this.busy > 0) { this.busy -= dt; if (this.busy <= 0 && !this.queue.length) this.game.hud.subtitle('', ''); return; }
    const next = this.queue.shift(); if (next) { this.play(next); return; }
    const g = this.game, v = g.player.vehicle;
    if (!v || g.aliens.list.some(a => a.alive)) return;
    if ((this.radioT -= dt) < 0 && !g.missions.scripted) { this.radioT = 70 + Math.random() * 50; const set: LineId[] = THESSALONIKI ? ['rt_1', 'rt_2', 'b_drive', 'b_drive2', 'b_drive3'] : ATHENS ? ['ra_1', 'ra_2', 'ra_3', 'b_drive', 'b_drive2', 'b_drive3'] : g.invaded ? ['r_b1', 'r_b2', 'r_b3', 'b_drive', 'b_drive2', 'b_drive3'] : g.missions.index >= WAR.over ? ['r_c1', 'r_c2', 'r_c3', 'b_drive2', 'b_fast'] : ['r_a1', 'r_a2', 'r_a3', 'b_fast']; this.bark(set[Math.floor(Math.random() * set.length)]!, 240); }
  }
}
