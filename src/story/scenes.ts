import * as THREE from 'three';
import { ATHENS, CITY, WAR, type HeroId } from '../config.ts';
import { clamp, damp, smoothstep } from '../core/math.ts';
import type { Hero, Intent } from '../entities/hero.ts';
import { Npc } from '../entities/npc.ts';
import type { Game } from '../game.ts';
import { t } from '../i18n/i18n.ts';
import { FAR, SHIP, type Hull, buildMothership, hullBelow, underShip } from '../world/mothership.ts';
import { buildRoot } from '../world/athens/root.ts';
import { CUTSCENES, type SceneId } from './cutscenes.ts';
import type { LineId } from './missions.ts';
import { SpaceStage } from './space.ts';
import { beamVert, beamFrag } from '../shaders/index.ts';

/** One camera set-up, at least `s` seconds long. `run` gets progress from 0 to 1. A shot with a line lasts until it has been spoken, and the camera slows down to match. */
export interface Shot { s: number; run: (t: number, dt: number) => void; begin?: () => void; say?: LineId; /** Does not wait for the line: it runs on over the next shots. */ flow?: boolean; card?: [title: string, sub: string] }
/** `end` puts the world in the state the game continues from, whether the scene was watched or skipped. */
export interface Cutscene { shots: Shot[]; end?: () => void }

/** Plays cutscenes, and owns what appears in them: the mothership, its beam, the view from space and the extras. */
export class Scenes {
  readonly ship: THREE.Object3D; readonly beam: THREE.Mesh; readonly space: SpaceStage; readonly game: Game; /** What holds the ship to the Acropolis. */ readonly root: THREE.Object3D | null = null;
  /** Set by a scene to have the couple stand and aim. */ drill = false;
  private queue: Shot[] = []; private t = 0; private k = 0; private end: (() => void) | undefined; private done: (() => void) | null = null; private walking = new Map<HeroId, number>(); private cast: { npc: Npc; clip: string; aim: boolean; role: string }[] = []; private props: THREE.Object3D[] = []; private fog = 0; private lift = 0; private pace = 1; private orbit = false;

  constructor(game: Game) {
    this.game = game; this.space = new SpaceStage(game.assets); this.ship = buildMothership(game.assets); this.ship.visible = false; const gy = game.world.height(SHIP.x, SHIP.z) - 2, high = hullBelow(0) - gy;
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(CITY ? 40 : 74, ATHENS ? 9 : 26, high, 48, 1, true).translate(0, high / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
      vertexShader: beamVert,
      fragmentShader: beamFrag }));
    this.beam.renderOrder = 6; this.beam.position.set(SHIP.x, gy, SHIP.z); this.beam.visible = false; this.beam.frustumCulled = false; game.scene.add(this.ship, this.beam); if (ATHENS) { this.root = buildRoot(high); this.root.position.copy(this.beam.position); this.root.visible = false; game.scene.add(this.root); }
  }
  /** The beam dies with the shield, at the end of the eighth mission. */
  setOccupied(on: boolean) {
    const g = this.game, s = this.ship, over = g.missions.index >= WAR.over || g.flags.has('shipdown'), far = this.far = over && !on && !CITY && g.missions.index < WAR.gate && !g.flags.has('gate'); s.visible = far || (on && !over); this.beam.visible = on && g.missions.index < WAR.beam && !over; if (this.root) this.root.visible = this.beam.visible; s.rotation.z = 0;
    if (far) { s.position.set(FAR.x, FAR.y, FAR.z); s.scale.set(FAR.wide, FAR.tall, FAR.wide); } else { s.position.set(SHIP.x, SHIP.y, SHIP.z); s.scale.set(SHIP.wide, SHIP.tall, SHIP.wide); } // afterwards there is one on the horizon, on the way to Athens
  }
  /** The ship on show is the second one, out at sea. */ far = false;
  get hull(): Hull { return this.far ? FAR : SHIP; }
  /** The ship is in its place, not on its way in or out. */
  get steady() { const h = this.hull; return this.ship.visible && this.ship.position.y === h.y && this.ship.position.x === h.x; }
  /** Light and shadow under the hull. Seen from outside, the ground beneath it is drawn dark instead. */
  private overcast(dt: number) { const g = this.game, c = g.camera.position, s = this.ship, on = s.visible && !this.orbit && s.position.x === SHIP.x ? clamp((3400 - s.position.y) / 1500, 0, 1) : 0, sky = g.world.sky, k = on * underShip(c.x, c.y, c.z); sky.shade = damp(sky.shade, k, 1.5, dt); g.world.terrain.cover.value.set(SHIP.x, SHIP.z, SHIP.r, on * (1 - k)); }
  get playing() { return this.queue.length > 0; }
  get inSpace() { return this.orbit; }

  // ---------- tools for writing scenes ----------
  look(from: THREE.Vector3, to: THREE.Vector3, fov = 50) { const c = this.game.camera; c.position.copy(from); c.lookAt(to); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } }
  /** Cuts between the island and orbit. */
  setSpace(on: boolean) { this.orbit = on; this.space.fleet.visible = this.space.star.group.visible = this.space.occupation.visible = false; this.space.warmth.value = 1; this.game.renderer.stage(on ? this.space.scene : null); }
  /** Thins the haze for high shots; 1 is normal. */
  haze(k: number) { this.fog ||= this.game.world.sky.fog.density; this.game.world.sky.fog.density = this.fog * k; }
  walk(h: Hero, speed: number) { this.walking.set(h.id, speed); }
  extra(model: string, x: number, z: number, yaw: number, role = ''): { npc: Npc; clip: string; aim: boolean; role: string } { const a = { npc: new Npc(this.game, model, x, z, yaw), clip: 'Idle', aim: false, role }; this.cast.push(a); return a; }
  prop(model: string, x: number, z: number, yaw = 0, scale = 1) { const m = this.game.assets.model(model); m.position.set(x, this.game.world.height(x, z), z); m.rotation.y = yaw; m.scale.multiplyScalar(scale); this.game.scene.add(m); this.props.push(m); return m; }
  /** Tells a hero what to do while the camera has the stage. */
  direct(h: Hero, it: Intent) { if (this.drill) { it.aim = true; it.aimYaw = h.yaw; it.aimPitch = 0.01; } const w = this.walking.get(h.id); if (w) { it.mx = (Math.sin(h.yaw) * w) / 3.9; it.mz = (Math.cos(h.yaw) * w) / 3.9; } }

  /** Holds the view the player already had while the picture goes dark, so a scene does not start with a cut. */
  leave(s = 1.5): Shot { return { s, run: t => this.game.renderer.set('fade', smoothstep(0, 0.92, t)) }; }
  /** The other way round: comes out of the dark on the view the player is about to have. */
  back(s = 1.8, begin?: () => void): Shot { const g = this.game; return { s, begin: () => { begin?.(); g.cam.snap(); }, run: (t, dt) => { g.cam.update(dt); g.renderer.set('fade', 1 - smoothstep(0.08, 1, t)); } }; }

  // ---------- playback ----------
  play(id: SceneId): Promise<void> {
    const g = this.game, c = CUTSCENES[id](this); this.lift = 0; g.cinematic = true; g.hud.show(false); document.body.classList.add('cine'); this.queue = c.shots; this.end = c.end; this.cue(); return new Promise(r => { this.done = r; });
  }
  private cue() { const s = this.queue[0]!; this.t = this.k = 0; this.walking.clear(); s.begin?.(); if (s.say) this.game.voice.say([s.say]); this.game.hud.card(...(s.card ? [t(s.card[0]), t(s.card[1])] as const : ['', ''] as const)); }
  skip() { if (!this.playing) return; for (const s of this.queue) { s.begin?.(); s.run(1, 0); } this.game.voice.clear(); this.game.renderer.set('fade', 1); this.pace = 2.4; this.finish(); }
  /** Drops a running cutscene without resolving it, for when the session itself ends. */
  abort() { if (!this.playing) return; this.done = null; this.end = undefined; this.game.renderer.set('fade', 0); this.finish(); }
  private finish() {
    const g = this.game, end = this.end, d = this.done; this.queue = []; this.end = undefined; this.done = null; g.cinematic = false; this.drill = false; this.walking.clear(); if (this.orbit) this.setSpace(false); if (this.fog) this.haze(1); g.world.sky.fill = 0;
    for (const a of this.cast) a.npc.dispose(); this.cast = []; for (const p of this.props) p.removeFromParent(); this.props = []; end?.();
    g.hud.card('', ''); g.hud.show(true); this.lift = g.renderer.get('fade'); g.renderer.set('veil', 0); g.fx.shake = 0; document.body.classList.remove('cine'); g.cam.snap(); d?.();
  }
  update(dt: number) {
    ((this.beam.material as THREE.ShaderMaterial).uniforms.t!).value += dt; this.ship.rotation.y += dt * 0.004; this.overcast(dt); if (this.lift > 0) { this.lift = Math.max(0, this.lift - dt * this.pace); if (!this.lift) this.pace = 1; this.game.renderer.set('fade', this.lift); } const s = this.queue[0]; if (!s) return;
    if (this.orbit) this.space.update(dt); for (const a of this.cast) { a.npc.rig.speaking = a.role !== '' && this.game.voice.speaking === a.role; a.npc.act(dt, a.clip, a.aim); }
    const left = Math.max(s.s - this.t, s.say && !s.flow && this.t < s.s + 14 ? this.game.voice.left : 0); this.t += dt; this.k = left > dt ? Math.min(1, this.k + ((1 - this.k) * dt) / left) : 1; s.run(this.k, dt); if (left > dt) return;
    this.queue.shift(); if (this.queue.length) this.cue(); else this.finish();
  }
}
