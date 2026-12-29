import * as THREE from 'three';
import { CITY, WAR } from '../config.ts';
import { smoothstep } from '../core/math.ts';
import type { Game } from '../game.ts';
import { t } from '../i18n/i18n.ts';
import { FLEET, type SmallShip } from '../world/links.ts';
import { SHIP, buildMothership, hullBelow, type Hull } from '../world/mothership.ts';
import type { Target } from './airWar.ts';

const FALL = 9, HEALTH = 3400, v = new THREE.Vector3();
const hullOf = (s: { x: number; y: number; z: number; r: number }): Hull => { const k = s.r / SHIP.r; return { x: s.x, y: s.y, z: s.z, r: s.r, wide: SHIP.wide * k, tall: SHIP.tall * k }; };
interface Small { spec: SmallShip; hull: Hull; mesh: THREE.Object3D; core: THREE.Mesh; target: Target | null; fall: number; boom: number }

/** The small motherships over a city. The big one shields them; once it is gone the jet can shoot them down, and some of them hold a gate shut. Which ones have fallen is kept with the player's statistics. */
export class Flotilla {
  readonly ships: Small[]; private game: Game; private told = -99; /** When one of them was last hit: they only fight back. */ hurt = -99; private last: Small | null = null;
  constructor(game: Game) {
    this.game = game; const model = CITY ? buildMothership(game.assets) : null;
    this.ships = FLEET.map(spec => { const hull = hullOf(spec), mesh = model!.clone(); mesh.position.set(spec.x, spec.y, spec.z); mesh.scale.set(hull.wide, hull.tall, hull.wide); mesh.visible = false; const core = new THREE.Mesh(CORE, CORE_SKIN); core.scale.setScalar(spec.r * 0.085); core.position.set(spec.x, hullBelow(0, hull) - 4, spec.z); core.visible = false; game.scene.add(mesh, core); return { spec, hull, mesh, core, target: null, fall: -1, boom: 0 }; });
  }
  private key(id: string) { return `down_${id}`; }
  isDown(id: string) { return !!this.game.stats[this.key(id)]; }
  /** The big ship is gone, so these can be hurt. */
  get exposed() { return this.game.missions.index >= WAR.over; }
  /** The ship that still blocks the way on. */
  get door() { return this.ships.find(s => s.spec.door && !this.isDown(s.spec.id)) ?? null; }
  /** The one being fought, for the bar at the top of the screen. */
  get focus() { const s = this.last; return s?.target && !s.target.dead && this.game.time < this.hurt + 14 ? { name: 'Small mothership', part: Math.max(0, s.target.health / s.target.max) } : null; }
  get left() { return this.ships.filter(s => !s.spec.sealed && !this.isDown(s.spec.id)).length; }

  reset() { this.hurt = this.told = -99; this.last = null; for (const s of this.ships) { s.fall = -1; s.target = null; s.mesh.position.set(s.spec.x, s.spec.y, s.spec.z); s.mesh.rotation.set(0, 0, 0); } }
  show(on: boolean) { for (const s of this.ships) s.mesh.visible = s.core.visible = on && (s.fall >= 0 || !this.isDown(s.spec.id)); }
  /** Whether a hit does anything. Says why when it does not. */
  strike(id: string): boolean {
    const g = this.game, s = this.ships.find(q => q.spec.id === id)!; if (this.exposed && !s.spec.sealed) { this.hurt = g.time; this.last = s; return true; }
    if (g.time > this.told + 8) { this.told = g.time; g.hud.toast(t(s.spec.sealed && this.exposed ? 'This ship guards the way to Xanthi. Its shield will hold until the next episode.' : 'The big mothership shields the small ones. Bring that one down first.'), 'bad'); } return false;
  }
  sink(id: string) {
    const g = this.game, s = this.ships.find(q => q.spec.id === id)!; g.stats[this.key(id)] = 1; s.fall = 0; s.boom = 0; s.core.visible = false; g.addCash(1000); g.career.add(250); g.audio.play('mothership', { vol: 0.9 }); g.fx.shake = 1.2;
    if (s.spec.door) g.hud.banner(t('The wall is open'), t('Fly through the golden gate.')); else g.hud.toast(t('Small mothership destroyed. Still in the sky: {n}', { n: this.left }), 'good'); g.save();
  }
  update(dt: number) {
    const g = this.game, j = g.air.jet; for (const s of this.ships) {
      if (s.fall >= 0) { this.drop(s, dt); continue; } if (!s.mesh.visible) continue; s.mesh.rotation.y += dt * 0.02; s.core.scale.setScalar(s.spec.r * 0.085 * (1 + Math.sin(g.time * 5 + s.spec.x) * 0.1));
      if (j && !g.air.active && !g.cinematic) { if (!s.target || !g.air.targets.includes(s.target)) { const seen = s.target; const mark = new THREE.Object3D(); mark.position.copy(s.core.position); g.scene.add(mark); mark.updateMatrixWorld(true); s.target = g.air.add('small', mark, s.spec.id, s.spec.r * 0.4, HEALTH); if (seen) s.target.health = seen.health; } }
      if (j && !g.cinematic) g.air.bump(j, s.hull);
    }
  }
  private drop(s: Small, dt: number) {
    const g = this.game, k = (s.fall += dt) / FALL, floor = Math.max(0, g.world.height(s.spec.x, s.spec.z)); s.mesh.position.y = s.spec.y - smoothstep(0.05, 1, k) ** 1.7 * (s.spec.y - floor + 40); s.mesh.rotation.z = k * k * 0.5;
    if ((s.boom -= dt) < 0) { s.boom = 0.28; const a = Math.random() * 6.28, d = Math.random() * s.spec.r * 0.8; v.set(s.spec.x + Math.sin(a) * d, s.mesh.position.y - 10, s.spec.z + Math.cos(a) * d); g.combat.explode(v.clone(), 26, 0, true, true); }
    if (k < 1) return; for (let i = 0; i < 6; i++) { const a = i * 1.05; g.combat.explode(new THREE.Vector3(s.spec.x + Math.sin(a) * s.spec.r * 0.5, floor + 20, s.spec.z + Math.cos(a) * s.spec.r * 0.5), 60, 0, true, true); } g.audio.play('explosion', { vol: 1.1, rate: 0.5 }); s.fall = -1; s.mesh.visible = false; s.mesh.rotation.z = 0;
  }
}
const CORE = new THREE.SphereGeometry(1, 24, 16), CORE_SKIN = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.25, 0.5) });
