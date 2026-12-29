import * as THREE from 'three';
import type { Game } from '../../game.ts';
import { damp } from '../../core/math.ts';
import { RAIL, RAIL_Y } from './layout.ts';

export const CLAMPS = ['clamp1', 'clamp2', 'clamp3'] as const;
const CARS = 4, LONG = 17.5, SPEED = 9.5;
const LENGTH = [0]; for (let i = 1; i < RAIL.length; i++) LENGTH.push(LENGTH[i - 1]! + Math.hypot(RAIL[i]![0] - RAIL[i - 1]![0], RAIL[i]![1] - RAIL[i - 1]![1]));
export const TRACK = LENGTH.at(-1)!;
/** A point on the rail, `d` metres from its beginning. */
export function onRail(d: number, out = { x: 0, z: 0, yaw: 0 }) { d = Math.min(TRACK, Math.max(0, d)); let i = 1; while (i < RAIL.length - 1 && LENGTH[i]! < d) i++; const [ax, az] = RAIL[i - 1]!, [bx, bz] = RAIL[i]!, f = (d - LENGTH[i - 1]!) / (LENGTH[i]! - LENGTH[i - 1]!); out.x = ax + (bx - ax) * f; out.z = az + (bz - az) * f; out.yaw = Math.atan2(bx - ax, bz - az); return out; }

/** A metro train full of people that the ship has taken over. Three clamps on its roofs drive it; without them it brakes. */
export class Train {
  /** How far its nose has come. */ d = 0; running = false; private v = 0; private cars: THREE.Group[] = []; private game: Game; private clamps = new Map<string, number>();
  constructor(game: Game) {
    this.game = game; const mat = (c: number, glow = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.3, emissive: c, emissiveIntensity: glow }), blue = mat(0x2f8fae), pale = mat(0xe8ecef), glass = mat(0x18242c), light = mat(0xffe6b0, 0.9);
    for (let i = 0; i < CARS; i++) { const g = new THREE.Group(); for (const [w, h, l, y, m] of [[2.9, 1.2, LONG - 0.7, 1.3, pale], [2.86, 1.1, LONG - 1, 2.45, light], [2.92, 0.5, LONG - 0.7, 3.2, blue], [2.6, 0.3, LONG - 1.4, 3.6, pale], [2.2, 0.6, LONG - 2, 0.45, glass]] as const) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.y = y; o.castShadow = true; g.add(o); } for (let k = -3; k <= 3; k++) { const o = new THREE.Mesh(new THREE.BoxGeometry(2.96, 1.15, 0.5), blue); o.position.set(0, 2.45, k * 2.3); g.add(o); } this.cars.push(g); game.scene.add(g); }
    this.place();
  }
  private car(i: number) { return onRail(this.d + CARS * LONG - (i + 0.5) * LONG); }
  private place() { const w = this.game.world; this.cars.forEach((c, i) => { const p = this.car(i); c.position.set(p.x, w.collision.ground(p.x, p.z) + RAIL_Y, p.z); c.rotation.y = p.yaw; }); }
  /** Back at the beginning, with its clamps on. */
  start() { const g = this.game; this.reset(); this.running = true; this.v = SPEED; CLAMPS.forEach((id, i) => { const p = this.car(i); g.flags.delete(id); const s = g.aliens.addStructure(id, 'generator', p.x, p.z, 620, 1.9, 3.4); s.mesh.scale.multiplyScalar(0.95); this.clamps.set(id, i); }); this.carry(); }
  reset() { this.running = false; this.v = 0; this.d = 0; for (const id of this.clamps.keys()) { const l = this.game.aliens.structures, i = l.findIndex(s => s.id === id); if (i >= 0) { l[i]!.mesh.removeFromParent(); l.splice(i, 1); } } this.clamps.clear(); this.place(); }
  get left() { return this.game.aliens.structures.filter(s => s.health > 0 && this.clamps.has(s.id)); }
  /** Where to drive to shoot at it: on the ground, a little ahead of its nose. */
  get beside() { return onRail(this.d + CARS * LONG + 8); }
  get stopped() { return !this.running && this.v < 1; }
  get lost() { return this.running && this.d + CARS * LONG >= TRACK - 6 && this.left.length > 0; }
  private carry() { for (const s of this.game.aliens.structures) { const i = this.clamps.get(s.id); if (i === undefined) continue; const c = this.cars[i]!; s.pos.copy(c.position).setY(c.position.y + 3.6); s.mesh.position.copy(s.pos); s.mesh.rotation.y = c.rotation.y; } }
  update(dt: number) { if (!this.running && this.v < 0.05) return; const n = this.left.length; if (this.running && !n) this.running = false; this.v = damp(this.v, this.running ? SPEED - (3 - n) * 1.6 : 0, this.running ? 1.5 : 0.8, dt); this.d = Math.min(this.d + this.v * dt, TRACK - CARS * LONG); this.place(); this.carry(); }
}
