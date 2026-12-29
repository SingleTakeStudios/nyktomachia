import * as THREE from 'three';
import { ATHENS, CITY, FIRST, REGION, STORY, THESSALONIKI } from '../config.ts';
import { MAILBOXES, RUNWAY, TOWNS, doorstep, runwayDistance, site } from '../world/layout.ts';
import { clamp } from '../core/math.ts';
import type { Game } from '../game.ts';
import type { AlienKind } from '../entities/aliens.ts';
import { euros, t } from '../i18n/i18n.ts';
import type { SaveData } from '../core/save.ts';
import type { Recipient } from '../entities/customers.ts';
import type { SquadOrder } from '../entities/squad.ts';
import { PAD } from '../world/hullPad.ts';
import { DECK } from '../world/shipDeck.ts';
import { MISSIONS, type LineId, type Mission, type Step, type Wave } from './missions.ts';

const PEACE: Recipient[] = [{ model: 'ped_green_f', role: 'civ_f', line: 'd_village', hello: 'g_f2' }, { model: 'ped_tee_f', role: 'civ_f', line: 'd_village', hello: 'g_f1' }, { model: 'ped_denim_m', role: 'civ_m', line: 'c_thanks2', hello: 'g_m1' }, { model: 'ped_worker_m', role: 'civ_m', line: 'c_ped2', hello: 'g_m2' }];
const WAR: Recipient[] = [{ model: 'ped_hoodie_f', role: 'civ_f', line: 'c_thanks', hello: 'g_wf' }, { model: 'ped_jacket_m', role: 'civ_m', line: 'd_redzone', hello: 'g_wm' }];
const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!;
export interface Marker { x: number; z: number; /** Height above the sea; on the ground without it. */ y?: number; r: number; kind: 'goal' | 'start' | 'job' | 'danger' }
interface Job { x: number; z: number; pay: number; left: number; to: Recipient }
const S = site('landing');

const TITAN_GAP = 52; // it lands up to 7 m off centre
/** Interprets mission data. State is just (mission, step, progress), which makes checkpoints and saves trivial. */
export class MissionRunner {
  index = 0; step = -1; active = false; markers: Marker[] = []; condition = 100; timer = 0; failures = 0; job: Job | null = null;
  private game: Game; private t = 0; private wave = 0; private lineSaid = false; private ambushed = false; private guarded = new Set<string>(); private check = { step: 0, x: 0, z: 0, yaw: 0, phase: false }; private carried: THREE.Object3D | null = null; private destroyed = 0; private seq = 0;
  constructor(game: Game) {
    this.game = game;
    game.events.on('objectDestroyed', e => { const s = this.current; if (s?.do === 'sabotage' && s.ids.includes(e.id)) { game.flags.add(e.id); const n = s.ids.filter(i => game.flags.has(i)).length; game.events.emit('toast', { text: t('Backup generator destroyed ({n}/3)', { n }), tone: 'good' }); const w = s.waves[n]; if (w && n < s.ids.length) this.spawnWave(w, ...s.at, 'hall'); } if (s?.do === 'destroy' && s.ids.includes(e.id)) { game.voice.say([s.lines[this.destroyed]!]); this.destroyed++; game.flags.add(e.id); game.events.emit('toast', { text: t('Spire destroyed ({n}/3)', { n: this.destroyed }), tone: 'good' }); } });
  }
  get mission(): Mission | undefined { return MISSIONS[this.index]; }
  get current(): Step | undefined { return this.active ? this.mission?.steps[this.step] : undefined; }
  /** True while a mission is running, so ambient chatter stays out of the way. */
  get scripted() { return this.active; }

  /** Forgets everything about the running mission: used when a session starts or ends. */
  reset() { this.pending = undefined; this.dropItem(); this.active = false; this.step = -1; this.job = null; this.timer = 0; this.markers = []; this.guarded.clear(); this.condition = 100; }

  /** Puts the story at mission `i`, waiting at its start marker (or starting immediately). */
  prepare(i: number) { this.index = i; this.game.story = Math.max(this.game.story, FIRST[REGION] + i); this.failures = 0; this.active = false; this.step = -1; this.destroyed = 0; if (this.mission && !this.mission.start && !this.hold) this.begin(); }
  /** Someone who flies in hears nothing of the story until they stand on the ground. */
  hold = false; private pending: SaveData['at'];
  get waiting() { return this.hold && (!!this.pending || (!!this.mission && !this.mission.start)); }
  release() { if (!this.hold) return; const go = this.waiting, at = this.pending; this.hold = false; this.pending = undefined; if (!go) return; if (at) this.resume(at); else this.begin(); }
  /** Continues a mission from one of its saved checkpoints. */
  resume(at: NonNullable<SaveData['at']>) {
    if (this.hold) { this.pending = at; return; }
    const s = this.mission?.steps[at.step]; if (s?.do !== 'checkpoint') return; this.active = true; this.check = { step: at.step, x: s.at?.[0] ?? at.x, z: s.at?.[1] ?? at.z, yaw: s.yaw ?? at.yaw, phase: true }; this.tries = 0; this.rewind();
    const song = this.mission!.steps.slice(0, at.step).findLast(q => q.do === 'music'); if (song?.do === 'music') this.game.score(song.song);
  }
  /** Where to continue from if the game is closed now. */
  get place(): SaveData['at'] { return this.pending ? { ...this.pending } : this.active && this.check.phase ? { step: this.check.step, x: this.check.x, z: this.check.z, yaw: this.check.yaw, flags: [...this.game.flags] } : undefined; }
  private begin() { this.check.phase = false;  this.active = true; this.job = null; this.dropItem(); this.game.events.emit('missionStart', { id: this.mission!.id }); this.next(); if (!this.game.cinematic) this.title(); }
  /** Shows the mission's name; one that opens with a cutscene shows it afterwards. */
  private title() { this.game.hud.banner(t(this.mission!.title), t(this.mission!.brief)); }
  private next() {
    const m = this.mission!; this.step++; this.t = 0; this.wave = 0; this.lineSaid = false; this.ambushed = false; this.seq++; this.markers = [];
    if (this.step >= m.steps.length) {
      this.active = false; this.game.addCash(m.reward); this.game.audio.play('mission', { vol: 0.8 }); this.game.hud.complete(t(m.title), m.reward); this.game.events.emit('missionDone', { id: m.id }); this.prepare(this.index + 1); this.game.save();
      if (this.game.story >= STORY) this.game.finished(); return;
    }
    this.enter(this.current!);
  }

  private enter(s: Step) {
    const g = this.game; if ('hint' in s && s.hint) g.hud.hint(t(s.hint));
    switch (s.do) {
      case 'say': g.voice.say(s.lines); this.next(); break;
      case 'time': g.world.sky.hour = s.hour; this.next(); break;
      case 'invasion': g.setInvasion(s.level > 0, s.patrols ?? false); this.next(); break;
      case 'music': g.score(s.song); this.next(); break;
      case 'spawn': if (!g.vehicles.byTag(s.tag)) g.vehicles.spawn(s.vehicle, s.at[0], s.at[1], s.yaw, s.tag); this.next(); break;
      case 'pickup': for (const [k, x, z] of s.items) g.pickups.drop(k, x, z); this.next(); break;
      case 'give': if (s.weapon) { g.arsenal.give(s.weapon); g.events.emit('toast', { text: t('New weapon: {name}', { name: t(g.combat.specs[s.weapon].name) }), tone: 'good' }); } if (s.grenades) g.arsenal.grenades = Math.min(8, g.arsenal.grenades + s.grenades); if (s.cash) g.addCash(s.cash); this.next(); break;
      case 'checkpoint': this.check = { step: this.step, x: s.at?.[0] ?? g.player.pos.x, z: s.at?.[1] ?? g.player.pos.z, yaw: s.yaw ?? g.player.yaw, phase: this.check.phase || !!s.phase }; this.tries = 0; if (s.phase) { g.save(); g.hud.banner(t(s.phase), t(this.mission!.title)); } g.events.emit('checkpoint', null); this.next(); break;
      case 'scene': void g.playScene(s.id).then(() => { if (s.id === 'intro') this.title(); this.next(); }); break;
      case 'escape': this.timer = s.seconds; break;
      case 'defend': this.timer = s.seconds; this.t = s.every - 2; if (s.squad) this.muster(s.squad); break;
      case 'airstrike': g.air.begin(s.stage, s.lines, s.far); break;
      case 'wall': g.borders.breakOpen(); this.next(); break;
      case 'aboard': g.deck.go(s.place); if (s.place) { if (s.place === 'hull') g.placeCouple(...PAD.exit, Math.PI); else g.placeCouple(...DECK.arrive, 0); for (const h of [g.player, g.partner]) { if (h.down) h.revive(h.maxHealth); h.health = h.maxHealth; } } this.next(); break;
      case 'land': if (!g.air.flying) g.air.launch('home'); break;
      case 'sabotage': this.spawnWave(s.waves[Math.min(s.waves.length - 1, s.ids.filter(i => g.flags.has(i)).length)]!, ...s.at, 'hall'); break;
      case 'enter': for (const r of s.raid ?? []) this.spawnWave(r.wave, ...r.at, 'raid'); break;
      case 'goto': case 'deliver': this.timer = s.timer ?? 0; if (s.do === 'deliver') this.condition = 100; else for (const r of s.raid ?? []) this.spawnWave(r.wave, ...r.at, 'raid'); break;
      case 'waves': if (s.squad) this.muster(s.squad); break;
      default: break;
    }
  }

  update(dt: number) {
    this.jobs(dt); const m = this.mission;
    if (!this.active) { const met = this.game.encounters.markers; if (!m || met.length) { this.markers = met; return; } if (!m.start) return; this.markers = [{ x: m.start!.at[0], z: m.start!.at[1], r: 5, kind: 'start' }]; if (!this.job && this.near(m.start!.at, 6) && !this.game.player.down && !this.game.ui.open) this.begin(); return; }
    const s = this.current!, g = this.game; this.t += dt;
    if (this.timer > 0 && (this.timer -= dt) <= 0 && s.do !== 'defend') { this.fail(t(s.do === 'escape' ? 'Caught in the blast' : 'Too late. The parcel is cold.')); return; }
    if ('lines' in s && s.lines && !this.lineSaid && s.do !== 'destroy' && s.do !== 'airstrike' && this.t > (s.do === 'waves' ? 5 : 4)) { this.lineSaid = true; g.voice.say(s.lines); }
    switch (s.do) {
      case 'wait': if (this.t > s.s && !g.voice.talking) this.next(); break;
      case 'enter': { const v = g.vehicles.byTag(s.tag) ?? g.callVehicle(s.tag); this.markers = [{ x: v.s.x, z: v.s.z, r: 0, kind: 'goal' }]; if (g.player.vehicle === v) this.next(); break; }
      case 'goto':
        this.markers = [{ x: s.at[0], z: s.at[1], r: s.r, kind: 'goal' }];
        if (s.ambush && !this.ambushed && this.t > 14 && g.player.vehicle && g.player.vehicle.speed > 12) { this.ambushed = true; const h = g.player.vehicle.s.yaw; this.spawnWave(s.ambush, g.player.pos.x + Math.sin(h) * 110, g.player.pos.z + Math.cos(h) * 110, ''); }
        if (this.near(s.at, s.r) && (!s.onFoot || !g.player.vehicle)) this.next(); break;
      case 'deliver':
        this.markers = [{ x: s.at[0], z: s.at[1], r: 1.6, kind: 'goal' }]; this.carry(s.item ?? 'parcel', !g.player.vehicle && !g.player.down && this.near(s.at, 70));
        if (s.to && this.near(s.at, 150)) g.customers.expect(s.to, ...s.at, s.item === 'beacon' ? 0 : Math.PI, s.item === 'beacon');
        if (this.near(s.at, 2) && !g.player.vehicle && g.customers.reach(...s.at)) { this.handOver(...s.at); if (s.tip) { const tip = Math.round(s.tip * (0.3 + 0.7 * (this.condition / 100))); g.addCash(tip); g.events.emit('delivery', { tip }); g.hud.toast(t('Delivered in {n}% condition: {pay}', { n: Math.round(this.condition), pay: euros(tip) }), 'good'); } g.audio.play('deliver'); g.player.rig.once('Interact', 1.4, 0.7); this.next(); } break;
      case 'waves': {
        const id = `w${this.seq}`; if (this.wave === 0 || (g.aliens.waveAlive(id) === 0 && this.t > 2)) { if (this.wave >= s.list.length) { this.next(); break; } this.spawnWave(s.list[this.wave++]!, s.at[0], s.at[1], id); this.t = Math.min(this.t, 1); }
        this.markers = g.aliens.list.filter(a => a.alive && a.wave === id && !a.hidden).map(a => ({ x: a.pos.x, z: a.pos.z, r: 0, kind: 'danger' as const })); break; }
      case 'defend': {
        const id = `d${this.seq}`; this.markers = [{ x: s.at[0], z: s.at[1], r: s.r, kind: 'goal' }];
        if (this.t >= s.every && this.timer > 6 && g.aliens.waveAlive(id) < 8) { this.t = 0; const a = Math.random() * 6.28; this.spawnWave(s.wave, s.at[0] + Math.sin(a) * s.r, s.at[1] + Math.cos(a) * s.r, id); }
        if (!this.near(s.at, s.r * 1.6)) g.hud.warn(t('Get back to the area')); if (this.timer <= 0) { for (const a of g.aliens.list) if (a.wave === id) g.aliens.damage(a, 1e4, 'none'); this.next(); } break; }
      case 'destroy': {
        const left = s.ids.filter(i => !g.flags.has(i)); this.markers = left.map(i => ({ x: site(i).x, z: site(i).z, r: 0, kind: 'danger' as const }));
        for (const i of left) { const p = site(i); if (!this.guarded.has(i) && this.near([p.x, p.z], 150)) { this.guarded.add(i); this.spawnWave(s.guard, p.x, p.z, 'guard'); this.muster(s.squad, p); g.pickups.drop('ammo', p.x + 22, p.z + 6); g.pickups.drop('medkit', p.x + 24, p.z + 2); } } if (!left.length) this.next(); break; }
      case 'takeoff': { this.markers = []; const j = g.vehicles.byTag('jet'); if (!j) { this.fail(t('The jet was lost')); break; } if (!g.air.jet) { if (!g.player.vehicle) this.markers = [{ x: j.s.x, z: j.s.z, r: 0, kind: 'goal' }]; } else if (!j.s.grounded && j.s.y > g.world.height(j.s.x, j.s.z) + 45) this.next(); break; }
      case 'airstrike':
        this.markers = g.air.goals.map(x => ({ x: x.pos.x, y: x.pos.y, z: x.pos.z, r: 0, kind: 'danger' as const }));
        if (g.air.won) this.next(); else if (!g.air.jet) this.fail(t('The jet was lost')); break;
      case 'sabotage': { const left = g.aliens.structures.filter(x => x.health > 0 && s.ids.includes(x.id)); this.markers = left.map(x => ({ x: x.pos.x, z: x.pos.z, r: 0, kind: 'danger' as const })); if (s.ids.every(i => g.flags.has(i))) this.next(); break; }
      case 'take': this.markers = [{ x: s.at[0], z: s.at[1], r: 1.6, kind: 'goal' }]; if (this.near(s.at, 2.4) && !g.player.down) { g.prompt = t(s.prompt); if (g.input.pressed('use')) { g.flags.add(s.flag); g.player.rig.once('Interact', 1.4, 0.7); g.audio.play('pickup'); g.audio.play('alien_call', { vol: 0.7 }); this.next(); } } break;
      case 'land': { const j = g.vehicles.byTag('jet'); if (!j) { this.fail(t('The jet was lost')); break; } const down = j.s.grounded; this.markers = [down && runwayDistance(j.s.x, j.s.z) > 0 && !g.player.vehicle ? { x: j.s.x, z: j.s.z, r: 0, kind: 'goal' } : { x: RUNWAY.x, z: RUNWAY.z, r: 0, kind: 'goal' }]; if (down && g.air.jet && Math.abs(j.s.z - RUNWAY.z) < 60 && Math.abs(j.s.x - RUNWAY.x) < RUNWAY.half + 40 && j.flight.speed < 22) this.next(); break; }
      case 'escape': this.markers = []; if (!this.near(s.from, s.r)) { this.timer = 0; this.next(); } break;
      default: break;
    }
  }

  get objective(): string {
    if (this.job) return t('Side job: deliver the parcel'); const m = this.mission; if (!this.active) return this.waiting ? t('Jump out where you want to land') : this.game.encounters.objective || t(m ? m.start?.text ?? '' : !CITY ? 'The way to Athens is open: take the jet and fly through the gap in the wall.' : THESSALONIKI ? 'Thessaloniki is free. Hunt the last small motherships from the jet, or take a side job at any drop box.' : this.game.borders.fleet.door ? 'Athens is free. Take the jet and shoot down the small mothership in the north: it holds the gate to Thessaloniki.' : ATHENS ? 'Athens is free, and the way north to Thessaloniki is open. Side jobs are waiting at every drop box.' : ''); if (!m) return ''; const s = this.current;
    return s && 'text' in s ? s.do === 'deliver' && !this.game.player.vehicle && this.carried ? `${t(s.text)} ${t('(walk it to the door)')}` : s.do === 'destroy' ? `${t(s.text)} (${this.destroyed}/3)` : s.do === 'sabotage' ? `${t(s.text)} (${s.ids.filter(i => this.game.flags.has(i)).length}/3)` : s.do === 'airstrike' ? `${t(s.text)}${this.game.air.tally}` : t(s.text) : '';
  }
  get goal(): Marker | null { if (this.job) return { x: this.job.x, z: this.job.z, r: 2, kind: 'job' }; const p = this.game.player.pos; let b: Marker | null = null, bd = Infinity; for (const m of this.markers) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; b = m; } } return b; }
  /** Scripted fights bring their own enemies, so roaming patrols stay out of them. */
  get setPiece() { const d = this.current?.do; return this.active && (d === 'waves' || d === 'defend' || d === 'takeoff' || d === 'airstrike' || d === 'land' || this.game.deck.on); }
  get showCondition() { return this.job !== null || (this.current?.do === 'deliver' && (this.current.tip ?? 0) > 0); }
  bumpParcel(amount: number) { if (!this.showCondition) return; this.condition = clamp(this.condition - amount * 0.45, 0, 100); }

  fail(why: string) { this.game.failed(why); }
  /** Rewinds to the last checkpoint after a failure. */
  retry() {
    const g = this.game; this.failures++; this.dropItem(); this.timer = 0; this.guarded.clear(); g.encounters.clear(); g.customers.clear(); g.aliens.clear(); g.squad.clear(); g.aliens.calm(); g.combat.clear(); g.air.clear(); g.voice.clear();
    if (++this.tries > 1) g.player.armor = Math.max(g.player.armor, 60); // struggling here: a little help
    if (!this.active) { const b = nearestMailbox(g.player.pos.x, g.player.pos.z); g.placeCouple(b.x + 2, b.z + 3, 0); this.job = null; return; }
    this.rewind();
  }
  /** Puts the world back to how it was at the checkpoint, and carries on from there. */
  private rewind() {
    const g = this.game, done = this.mission!.steps.slice(0, this.check.step), door = done.findLastIndex(s => s.do === 'aboard'), gate = done[door]; g.deck.go(gate?.do === 'aboard' ? gate.place : null); g.pickups.clear(); g.placeCouple(this.check.x, this.check.z, this.check.yaw);
    for (const s of done.slice(door + 1)) { if (s.do === 'pickup') for (const [k, x, z] of s.items) g.pickups.drop(k, x, z); if (s.do === 'spawn') { const v = g.vehicles.byTag(s.tag); if (s.tag === 'jet') { if (v) g.vehicles.remove(v); g.vehicles.spawn('jet', ...s.at, s.yaw, 'jet'); } else if (!v) g.callVehicle(s.tag); } }
    const later = this.mission!.steps.slice(this.check.step); if (!this.mission!.steps.some(s => s.do === 'aboard') && later.some(s => s.do === 'enter' || s.do === 'goto')) { const tag = this.mission!.id === 'm2' ? 'bike' : 'van', v = g.vehicles.byTag(tag); if (!v || Math.hypot(v.s.x - this.check.x, v.s.z - this.check.z) > 60) { if (v) g.vehicles.remove(v); g.callVehicle(tag); } }
    this.step = this.check.step; this.next();
  }

  // ---------- side jobs ----------
  offerJob(): string {
    const g = this.game; if (this.active) return t('Finish the current mission first.'); const p = g.player.pos; let spot: [number, number] = [0, 0], d = 0;
    for (let i = 0; i < 40; i++) { const t = TOWNS[Math.floor(Math.random() * TOWNS.length)]!; spot = doorstep(t.id, Math.floor(Math.random() * t.cols), Math.floor(Math.random() * t.rows)); d = Math.hypot(spot[0] - p.x, spot[1] - p.z); if (d > 350 && d < 3800) break; }
    this.job = { x: spot[0], z: spot[1], pay: Math.round(40 + d * 0.06) * (g.invaded ? 2 : 1), left: 50 + d / 15, to: pick(g.invaded ? WAR : PEACE) }; this.condition = 100; if (!g.vehicles.byTag('van')) g.callVehicle('van'); return t('Job accepted: {pay} for a delivery {km} km away.', { pay: euros(this.job.pay), km: (d / 1000).toFixed(1) });
  }
  private jobs(dt: number) {
    const j = this.job, g = this.game; if (!j) return; j.left -= dt; if (this.near([j.x, j.z], 150)) g.customers.expect(j.to, j.x, j.z, Math.PI); this.timer = Math.max(0, j.left); this.carry('parcel', !g.player.vehicle && this.near([j.x, j.z], 70));
    if (j.left <= 0) { this.job = null; this.dropItem(); this.timer = 0; g.audio.play('fail', { vol: 0.6 }); g.hud.toast(t('Job expired'), 'bad'); return; }
    if (this.near([j.x, j.z], 2) && !g.player.vehicle && g.customers.reach(j.x, j.z)) { const pay = Math.round(j.pay * (0.3 + 0.7 * (this.condition / 100)) * (1 + Math.min(0.5, j.left / 120))); this.job = null; this.timer = 0; this.handOver(j.x, j.z); g.addCash(pay); g.audio.play('deliver'); g.player.rig.once('Interact', 1.4, 0.7); g.hud.toast(t('Side job done: {pay}', { pay: euros(pay) }), 'good'); g.events.emit('delivery', { tip: pay }); g.save(); }
  }

  /** Flying over a place is not being there. */
  private near(p: readonly [number, number], r: number) { if (this.game.air.flying) return false; const q = this.game.player.pos; return Math.hypot(q.x - p[0], q.z - p[1]) < r; }
  private tries = 0; private calls = 0;
  /** Brings allied fighters in behind the player, or on the player's side of a target. */
  private muster(o: SquadOrder, target?: { x: number; z: number }) {
    const g = this.game, p = g.player.pos, yaw = target ? Math.atan2(target.x - p.x, target.z - p.z) : g.cam.yaw, from = target ?? { x: p.x, z: p.z }, back = target ? 44 : 9; g.squad.clear();
    g.squad.deploy(o, from.x - Math.sin(yaw) * back + Math.cos(yaw) * (target ? 9 : 0), from.z - Math.cos(yaw) * back - Math.sin(yaw) * (target ? 9 : 0), yaw);
    g.hud.toast(t(o.who === 'army' ? 'Reinforcements: {n} soldiers with you' : ATHENS ? 'Reinforcements: {n} Athenians with you' : CITY ? 'Reinforcements: {n} locals with you' : 'Reinforcements: {n} islanders with you', { n: o.n }), 'good'); g.voice.say([`al_${(this.calls++ % 3) + 1}` as LineId]);
  }
  spawnWave(w: Wave, x: number, z: number, id: string) {
    const p = this.game.player.pos, gap = Math.hypot(x - p.x, z - p.z); if ((w.titan || w.colossus) && gap < TITAN_GAP) { const a = gap > 1 ? Math.atan2(x - p.x, z - p.z) : 0; x = p.x + Math.sin(a) * TITAN_GAP; z = p.z + Math.cos(a) * TITAN_GAP; } // never land it on the player
    const more = this.game.difficulty.numbers; w = Object.fromEntries(Object.entries(w).map(([k, c]) => [k, k === 'titan' || k === 'colossus' ? c : Math.max(1, Math.round(c * more))])) as Wave;
    let i = 0; const n = Object.values(w).reduce((a, b) => a + b, 0); for (const [k, c] of Object.entries(w)) for (let j = 0; j < c; j++, i++) { const a = (i / n) * 6.28, r = 7 + (i % 3) * 5; this.game.aliens.spawn(k as AlienKind, x + Math.sin(a) * r, z + Math.cos(a) * r, id, i % 2 === 0 && !this.game.deck.on); } this.game.audio.play('alien_call', { vol: 0.5 }); }
  private carry(item: string, on: boolean) {
    const r = this.game.player.rig; if (on && this.carried?.parent !== r.root) { this.dropItem(); this.carried = item === 'letter' ? envelope() : this.game.assets.model(item); this.carried.position.set(0, 0.92, 0.42); this.carried.scale.setScalar(item === 'beacon' ? 0.62 : item === 'letter' ? 1 : 0.7); r.load = new THREE.Box3().setFromObject(this.carried).getSize(new THREE.Vector3()).x / 2; r.root.add(this.carried); r.carrying = true; } else if (!on && this.carried) this.dropItem();
  }
  /** Gives whatever is being carried to the person at the door. */
  private handOver(x: number, z: number) { const i = this.carried; this.carried = null; this.dropItem(); this.game.customers.deliver(i, x, z); }
  private dropItem() { this.carried?.removeFromParent(); this.carried = null; this.game.player.rig.carrying = this.game.partner.rig.carrying = false; }
}
/** A white envelope with a stamp, held flat. */
function envelope(): THREE.Object3D { const g = new THREE.Group(), part = (w: number, d: number, y: number, x: number, z: number, c: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.006, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })); m.position.set(x, y, z); m.castShadow = true; g.add(m); }; part(0.26, 0.17, 0.1, 0, 0, 0xf3ead6); part(0.035, 0.045, 0.105, 0.1, -0.05, 0xb8432f); part(0.12, 0.012, 0.105, -0.02, 0.02, 0x4a5a78); g.rotation.x = 0.45; return g; }
export const nearestMailbox = (x: number, z: number) => MAILBOXES.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b));
export const LANDING = S;
