import * as THREE from 'three';
import { clamp, damp, dampAngle } from '../core/math.ts';
import type { Game } from '../game.ts';
import type { Foe, Source } from './foe.ts';
import { Rig } from './rig.ts';

export type AlienKind = 'grunt' | 'brute' | 'drone' | 'walker' | 'titan';
interface AlienSpec { model: string; scale: number; health: number; speed: number; radius: number; height: number; fly: number; melee: number; shot: { dmg: number; every: number; burst: number; speed: number; range: number; spread: number; size: number } | null; keep: number; cash: number; clips: { idle: string; walk: string; run: string; attack: string; death: string } }
const LEG = { idle: 'Idle', walk: 'Walk', run: 'Run', attack: 'Weapon', death: 'Death' };
export const ALIENS: Record<AlienKind, AlienSpec> = {
  grunt: { model: 'alien_grunt', scale: 0.6, health: 75, speed: 4.2, radius: 0.55, height: 2, fly: 0, melee: 0, shot: { dmg: 9, every: 2.1, burst: 3, speed: 34, range: 42, spread: 0.045, size: 0.16 }, keep: 17, cash: 15, clips: LEG },
  brute: { model: 'alien_brute', scale: 0.95, health: 330, speed: 6.4, radius: 1, height: 3.4, fly: 0, melee: 32, shot: null, keep: 0, cash: 50, clips: { ...LEG, attack: 'Punch' } },
  drone: { model: 'alien_drone', scale: 1.5, health: 60, speed: 8, radius: 0.8, height: 1.3, fly: 6, melee: 0, shot: { dmg: 7, every: 2.4, burst: 4, speed: 40, range: 50, spread: 0.05, size: 0.12 }, keep: 19, cash: 20, clips: { ...LEG, attack: 'Shoot', death: 'Dead' } },
  walker: { model: 'alien_walker', scale: 2.6, health: 280, speed: 3.4, radius: 1.4, height: 2.6, fly: 0, melee: 0, shot: { dmg: 24, every: 2.9, burst: 1, speed: 26, range: 65, spread: 0.02, size: 0.4 }, keep: 26, cash: 60, clips: { ...LEG, attack: 'Shoot' } },
  titan: { model: 'alien_titan', scale: 5.6, health: 3000, speed: 3.6, radius: 3.4, height: 7, fly: 0, melee: 45, shot: { dmg: 26, every: 2.6, burst: 4, speed: 32, range: 95, spread: 0.06, size: 0.6 }, keep: 20, cash: 500, clips: { ...LEG, attack: 'Shoot' } },
};
const DARK: Record<string, [number, number]> = { Main: [0x3a2c52, 0], Main2: [0x241c36, 0], Edge: [0x14101f, 0], Material: [0x3a2c52, 0], Eye: [0x3df5e6, 3], 'Material.003': [0x3df5e6, 3], 'Material.001': [0x241c36, 0], 'Material.002': [0x3a2c52, 0], 'Material.004': [0x14101f, 0], Orange: [0xb04dff, 1.5], LightGreen: [0x3df5e6, 2], Eye_White: [0x9ff7ff, 1.4], Alien_Main: [0x5b2f86, 0], Alien_Secondary: [0x2f8a4a, 0.12] };

/** Metres between footfalls and body weight, a person being 1. Nothing for those that fly. */
const TREAD: Partial<Record<AlienKind, [stride: number, weight: number]>> = { grunt: [1.05, 0.7], brute: [1.9, 4], walker: [1.1, 3], titan: [4.2, 14] };

export class Alien {
  readonly pos = new THREE.Vector3(); readonly vel = new THREE.Vector3(); readonly rig: Rig; readonly kind: AlienKind; readonly spec: AlienSpec;
  health: number; yaw = 0; alive = true; dying = 0; wave = ''; private cool: number; private burst = 0; private windup = 0; private strafe = Math.random() < 0.5 ? 1 : -1; private think = 0; private sees = false; private stuck = 0; private alt: number; private foe: Foe | null = null; private pace = 0;
  constructor(game: Game, kind: AlienKind, x: number, z: number) {
    this.kind = kind; this.spec = ALIENS[kind]; this.health = this.spec.health * game.difficulty.alienHealth; this.cool = 0.8 + Math.random() * 2;
    this.rig = new Rig(game.assets, this.spec.model, game.assets.animations(this.spec.model), this.spec.scale, (n, m) => { const c = DARK[n]; if (c) { m.color.set(c[0]); if (c[1]) { m.emissive.set(c[0]); m.emissiveIntensity = c[1]; } } else if (kind === 'brute') m.color.set(0xb06a8a); });
    this.alt = this.spec.fly ? this.spec.fly * (0.75 + Math.random() * 0.5) : 0; this.pos.set(x, game.world.height(x, z) + this.alt, z); game.scene.add(this.rig.root);
  }
  farFrom(p: THREE.Vector3) { return this.pos.distanceTo(p) > 160; }
  aimPoint(out: THREE.Vector3) { return out.copy(this.pos).setY(this.pos.y + this.spec.height * (this.kind === 'titan' ? 0.68 : 0.62)); }
  /** Ray vs upright capsule approximated by a cylinder; returns distance and whether it was a weak-point hit. */
  hitTest(o: THREE.Vector3, d: THREE.Vector3, max: number): { t: number; weak: boolean } | null {
    const dx = this.pos.x - o.x, dz = this.pos.z - o.z, hl = d.x * d.x + d.z * d.z || 1e-6, t = (dx * d.x + dz * d.z) / hl;
    if (t < 0 || t > max) return null;
    const cx = o.x + d.x * t - this.pos.x, cz = o.z + d.z * t - this.pos.z, r = this.spec.radius, m2 = cx * cx + cz * cz; if (m2 > r * r) return null;
    const te = Math.max(0, t - Math.sqrt((r * r - m2) / hl)), y = o.y + d.y * te - this.pos.y; return y > -0.2 && y < this.spec.height ? { t: te, weak: y > this.spec.height * 0.66 } : null;
  }

  update(g: Game, dt: number): boolean {
    const s = this.spec, r = this.rig;
    if (!this.alive) {
      this.dying += dt; if (s.fly) { this.vel.y -= 14 * dt; this.pos.y = Math.max(g.world.height(this.pos.x, this.pos.z), this.pos.y + this.vel.y * dt); }
      r.root.position.copy(this.pos); if (this.dying > 2.4) r.root.position.y -= (this.dying - 2.4) * 1.2; r.update(dt); return this.dying < 4;
    }
    const think = (this.think -= dt) <= 0; if (think || !this.foe || this.foe.down) this.foe = g.nearestFoe(this.pos, this.wave !== '');
    const foe = this.foe, t = foe.eye(), dx = t.x - this.pos.x, dz = t.z - this.pos.z, d = Math.hypot(dx, dz) || 1, face = Math.atan2(dx, dz);
    if (think) { this.think = 0.3 + Math.random() * 0.3; const e = this.aimPoint(new THREE.Vector3()); this.sees = d < 110 && g.world.collision.clear(e.x, e.y, e.z, t.x, t.y, t.z); if (Math.random() < 0.18) this.strafe *= -1; }
    let mx = 0, mz = 0, speed = s.speed; const ux = dx / d, uz = dz / d;
    if (!this.sees || d > (s.shot ? (this.kind === 'titan' ? s.shot.range * 0.8 : Math.min(s.shot.range * 0.8, 36)) : 0) + 0.1) { mx = ux; mz = uz; if (d > 30) speed *= 1.35; }
    else if (d < s.keep * 0.6) { mx = -ux; mz = -uz; } else { mx = uz * this.strafe * 0.6; mz = -ux * this.strafe * 0.6; }
    if (!s.shot && d < s.radius + 1.3) { mx = mz = 0; }
    for (const o of g.aliens.list) if (o !== this && o.alive) { const ex = this.pos.x - o.pos.x, ez = this.pos.z - o.pos.z, q = Math.hypot(ex, ez), min = s.radius + o.spec.radius + 0.6; if (q < min && q > 0.01) { mx += (ex / q) * 0.9; mz += (ez / q) * 0.9; } }
    if (this.stuck > 0.4) { const mm = mx; mx = mz * this.strafe; mz = -mm * this.strafe; }
    if (this.windup > 0 && s.melee && !s.shot) speed *= 0.3;
    this.vel.x = damp(this.vel.x, mx * speed, 5, dt); this.vel.z = damp(this.vel.z, mz * speed, 5, dt); const bx = this.pos.x, bz = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; const ground = Math.max(g.world.height(this.pos.x, this.pos.z), s.fly ? 0 : -1);
    const col = { x: this.pos.x, y: this.pos.y, z: this.pos.z }; g.world.collision.resolve(col, s.radius, s.height); this.pos.x = col.x; this.pos.z = col.z;
    this.stuck = Math.hypot(this.pos.x - bx, this.pos.z - bz) < Math.hypot(this.vel.x, this.vel.z) * dt * 0.35 && Math.hypot(mx, mz) > 0.3 ? this.stuck + dt : Math.max(0, this.stuck - dt * 0.5);
    this.pos.y = s.fly ? damp(this.pos.y, ground + this.alt + Math.sin(g.time * 1.8 + this.alt * 9) * 0.6, 2.5, dt) : ground;
    this.yaw = dampAngle(this.yaw, this.sees || d < 20 ? face : Math.atan2(this.vel.x, this.vel.z), 6, dt);

    this.cool -= dt;
    if (s.shot && this.sees && d < s.shot.range && this.cool <= 0) {
      if (this.burst === 0) { this.burst = s.shot.burst; r.once(s.clips.attack, 1.4, 0.45); }
      const lead = foe.vehicle ? 0.8 : 0.35, ft = d / s.shot.speed, vx = foe.vehicle ? foe.vehicle.s.vx : foe.vel.x, vz = foe.vehicle ? foe.vehicle.s.vz : foe.vel.z;
      const from = this.aimPoint(new THREE.Vector3()).addScaledVector(new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), s.radius + 0.3), dir = new THREE.Vector3(t.x + vx * ft * lead, t.y - 0.35, t.z + vz * ft * lead).sub(from).normalize();
      dir.x += (Math.random() - 0.5) * s.shot.spread * 2; dir.y += (Math.random() - 0.5) * s.shot.spread; dir.z += (Math.random() - 0.5) * s.shot.spread * 2;
      g.combat.plasma(from, dir.normalize().multiplyScalar(s.shot.speed), s.shot.dmg, s.shot.size, this.kind === 'walker' || this.kind === 'titan' ? 3 : 0);
      this.burst--; this.cool = this.burst > 0 ? 0.16 : s.shot.every * (0.8 + Math.random() * 0.5) * g.difficulty.alienCadence;
    }
    if (s.melee && d < s.radius + 2 && this.windup <= 0 && (s.shot === null || this.cool > 0.5)) { this.windup = 0.95; r.release(); r.once(s.shot ? 'Attack' : s.clips.attack, 1.1, 0.8); }
    if (this.windup > 0) { const w = this.windup; this.windup -= dt; if (w > 0.5 && this.windup <= 0.5 && d < s.radius + 2.6) { if (foe.vehicle) g.vehicles.damage(foe.vehicle, s.melee * 1.3); foe.hurt(s.melee * (foe.vehicle ? 0.3 : 1)); if (!foe.vehicle) { foe.vel.x += ux * 9; foe.vel.z += uz * 9; } g.fx.shake += 0.5; g.audio.play('crash', { at: this.pos, vol: 0.6 }); } }
    const sp = Math.hypot(this.vel.x, this.vel.z); r.play(sp < 0.5 ? s.clips.idle : sp > s.speed * 0.8 && !s.fly ? s.clips.run : s.clips.walk, 0.2, clamp(sp / s.speed, 0.6, 1.4));
    const tread = TREAD[this.kind]; if (tread && sp > 0.5 && (this.pace -= sp * dt) < 0) { this.pace = tread[0]; g.steps.fall(this.pos, { force: clamp(sp / s.speed, 0.2, 1), weight: tread[1] }); }
    r.root.position.copy(this.pos); r.root.rotation.y = this.yaw; r.update(dt); return true;
  }
}

/** A destructible alien building (spires, shield nodes). */
export interface Structure { id: string; pos: THREE.Vector3; health: number; max: number; radius: number; height: number; mesh: THREE.Object3D }

/** Owns every hostile thing, plus the "threat" director that sends patrols once the island has fallen. */
export class AlienSystem {
  readonly list: Alien[] = []; readonly structures: Structure[] = []; threat = 0; patrols = false;
  private game: Game; private t = 8;
  constructor(game: Game) { this.game = game; game.events.on('shotFired', e => { this.threat = Math.min(5, this.threat + e.loud * 0.012); }); game.events.on('alienKilled', () => { this.threat = Math.min(5, this.threat + 0.12); }); }
  spawn(kind: AlienKind, x: number, z: number, wave = '', pod = false): Alien {
    const p = { x, y: this.game.world.height(x, z) + 0.5, z }; this.game.world.collision.resolve(p, ALIENS[kind].radius + 0.3, 3);
    const a = new Alien(this.game, kind, p.x, p.z); a.wave = wave; this.list.push(a);
    if (pod) { this.game.fx.explosion(a.pos.clone(), 2.5, true); this.game.audio.play('explosion', { at: a.pos, vol: 0.5, range: 220 }); this.game.fx.tracer(a.pos.clone().add(new THREE.Vector3(20, 160, 10)), a.pos, 0xb04dff, 0.5, 0.45); }
    return a;
  }
  addStructure(id: string, model: string, x: number, z: number, health: number, radius: number, height: number): Structure {
    const mesh = this.game.assets.model(model), y = this.game.world.height(x, z); mesh.position.set(x, y, z); this.game.scene.add(mesh); const s = { id, pos: mesh.position.clone(), health, max: health, radius, height, mesh }; this.structures.push(s); return s;
  }
  nearestVisible(from: THREE.Vector3, r: number): Alien | null {
    let best: Alien | null = null, bd = r; const p = new THREE.Vector3();
    for (const a of this.list) if (a.alive) { const d = a.pos.distanceTo(from); if (d < bd) { a.aimPoint(p); if (this.game.world.collision.clear(from.x, from.y, from.z, p.x, p.y, p.z)) { best = a; bd = d; } } }
    return best;
  }
  damage(a: Alien, amount: number, by: Source) {
    const byPlayer = by === 'player';
    if (!a.alive) return;
    a.health -= amount; a.rig.hitFlash();
    if (a.health > 0) { if (a.kind === 'grunt' && Math.random() < 0.25) a.rig.once('HitReact', 1.4, 0.3); return; }
    a.alive = false; a.vel.set(0, 2, 0); a.rig.release(); a.rig.once(a.spec.clips.death, 1, 1e9); this.game.audio.play('alien_die', { at: a.pos, rate: a.kind === 'titan' ? 0.4 : a.kind === 'brute' ? 0.65 : 1 });
    if (a.kind === 'drone' || a.kind === 'walker' || a.kind === 'titan') this.game.combat.explode(a.aimPoint(new THREE.Vector3()), a.kind === 'titan' ? 9 : 3, 0, byPlayer, true);
    this.game.events.emit('alienKilled', { kind: a.kind, pos: a.pos, by });
  }
  damageStructure(s: Structure, amount: number) {
    if (s.health <= 0) return;
    s.health -= amount;
    if (s.health <= 0) { for (let i = 0; i < 5; i++) setTimeout(() => { this.game.combat.explode(s.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 3 + i * Math.max(0.6, (s.height - 9) / 4), (Math.random() - 0.5) * 6)), 8, 0, true, true); if (i === 4) { s.mesh.removeFromParent(); this.structures.splice(this.structures.indexOf(s), 1); } }, i * 260); this.game.events.emit('objectDestroyed', { id: s.id, pos: s.pos }); }
  }
  clear(wave?: string) { for (let i = this.list.length - 1; i >= 0; i--) if (wave === undefined || this.list[i]!.wave === wave) { this.list[i]!.rig.dispose(); this.list.splice(i, 1); } }
  /** Patrols lose the trail: called when the player restarts from a checkpoint. */
  calm() { this.threat = Math.min(this.threat, 1); this.t = 25; }
  waveAlive(wave: string) { return this.list.filter(a => a.alive && a.wave === wave).length; }

  update(dt: number) {
    const g = this.game, me = g.player.pos;
    for (let i = this.list.length - 1; i >= 0; i--) { const a = this.list[i]!; if (!a.update(g, dt) || (!a.wave && a.pos.distanceTo(me) > 260)) { a.rig.dispose(); this.list.splice(i, 1); } }
    this.threat = Math.max(0, this.threat - dt * (this.list.some(a => a.alive && a.pos.distanceTo(me) < 70) ? 0.008 : 0.05));
    if (!this.patrols || g.cinematic || g.missions.setPiece || (this.t -= dt) > 0) return;
    // Reinforcements stop while plenty are already here, so a long fight cannot turn into a siege.
    const here = this.list.filter(a => a.alive && !a.farFrom(me)), room = 9 - here.length; let heavy = 2 - here.filter(a => a.kind === 'walker').length; if (room < 2) { this.t = 6; return; }
    const lvl = this.threat; this.t = 26 - lvl * 3.4 + Math.random() * 8;
    if (this.list.filter(a => a.alive).length > 5 + lvl * 2) return;
    const v = g.player.vehicle, h = v && v.speed > 8 ? v.s.yaw + (Math.random() - 0.5) * 0.6 : Math.random() * 6.28, r = v ? 130 : 75, x = me.x + Math.sin(h) * r, z = me.z + Math.cos(h) * r;
    if (g.world.height(x, z) < 1.5 || g.nearSafeZone(x, z)) return;
    const n = Math.min(room, 2 + Math.floor(lvl * 0.9)); for (let i = 0; i < n; i++) { const roll = Math.random() * (1 + lvl * 0.35); this.spawn(roll > 1.9 && heavy-- > 0 ? 'walker' : roll > 1.45 ? 'brute' : roll > 0.65 ? 'drone' : 'grunt', x + (Math.random() - 0.5) * 16, z + (Math.random() - 0.5) * 16, '', i === 0); }
    g.audio.play('alien_call', { at: new THREE.Vector3(x, me.y, z), range: 200 }); if (lvl > 2) g.voice.bark('b_threat', 40);
  }
}
