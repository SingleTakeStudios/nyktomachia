import * as THREE from 'three';
import {clamp} from '../../core/math.ts';
import type {Game} from '../../game.ts';
import type {Box} from '../collision.ts';
import {PLATFORM} from './layout.ts';

/** The platform of the window cleaners. While it is in use its floor replaces the ground beside the Needle, and rises with whoever stands on it. */
export class WindowLift {
  on = false;
  y = 0;
  /** Where it is going. */ to = 0;
  private game: Game;
  private group = new THREE.Group();
  private rails: Box[] = [];
  private t = 0;
  constructor(game: Game) {
    this.game = game;
    const {hw, hd} = PLATFORM,
      mat = (c: number, glow = 0) =>
        new THREE.MeshStandardMaterial({
          color: c,
          roughness: 0.6,
          metalness: 0.3,
          emissive: c,
          emissiveIntensity: glow,
        }),
      steel = mat(0x8c949c),
      plank = mat(0xd8c096, 0.16),
      red = mat(0xd8452e),
      lamp = mat(0xffd9a0, 1.6);
    const part = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      m: THREE.Material,
    ) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      this.group.add(o);
    };
    part(hw * 2, 0.3, hd * 2, 0, -0.16, 0, plank);
    for (const z of [-hd, 0, hd])
      part(hw * 2 + 0.4, 0.5, 0.4, 0, -0.5, z, steel);
    for (const y of [0.55, 1.1]) {
      part(hw * 2, 0.08, 0.08, 0, y, hd, red);
      for (const s of [-1, 1]) part(0.08, 0.08, hd * 2, s * hw, y, 0, red);
    }
    for (let x = -hw; x <= hw; x += hw / 4)
      part(0.1, 1.15, 0.1, x, 0.55, hd, red);
    for (const s of [-1, 1])
      for (const z of [-hd / 2, 0, hd / 2])
        part(0.1, 1.15, 0.1, s * hw, 0.55, z, red);
    for (const s of [-1, 1]) {
      part(0.12, 340, 0.12, s * (hw - 1), 170, -hd + 0.6, steel);
      part(0.5, 0.35, 0.5, s * (hw - 1), 1.4, -hd + 0.6, lamp);
    }
    part(1.6, 0.9, 1, -hw + 3, 0.45, hd - 1.4, steel);
    part(2, 1.1, 1.1, hw - 4, 0.5, hd - 2, plank);
    const col = game.world.collision;
    for (const [x, z, w, d] of [
      [0, hd + 0.4, hw * 2 + 2, 0.8],
      [0, -hd - 0.4, hw * 2 + 2, 0.8],
      [hw + 0.4, 0, 0.8, hd * 2 + 2],
      [-hw - 0.4, 0, 0.8, hd * 2 + 2],
    ] as const) {
      const b = col.addBox(PLATFORM.x + x, PLATFORM.z + z, w, d, 0, -999, -998);
      b.fence = true;
      this.rails.push(b);
    }
    this.group.visible = false;
    game.scene.add(this.group);
  }
  get moving() {
    return this.on && Math.abs(this.to - this.y) > 0.05;
  }
  start() {
    const g = this.game,
      foot = g.world.collision.ground(PLATFORM.x, PLATFORM.z);
    this.on = true;
    this.y = this.to = foot + 0.6;
    this.place();
    g.placeCouple(PLATFORM.x - 2, PLATFORM.z + 1, 0);
  }
  stop() {
    if (!this.on) return;
    this.on = false;
    this.group.visible = false;
    this.game.world.deck = null;
    for (const b of this.rails) {
      b.y0 = -999;
      b.y1 = -998;
    }
  }
  private place() {
    this.group.visible = true;
    this.group.position.set(PLATFORM.x, this.y, PLATFORM.z);
    const r = 46; // wider than the planks, for those who fly
    this.game.world.deck = {
      x0: PLATFORM.x - r,
      x1: PLATFORM.x + r,
      z0: PLATFORM.z - PLATFORM.hd - 1,
      z1: PLATFORM.z + r,
      y: this.y,
    };
    for (const b of this.rails) {
      b.y0 = this.y - 3;
      b.y1 = this.y + 30;
    }
  }
  update(dt: number) {
    if (!this.on) return;
    const g = this.game;
    this.t += dt;
    if (!this.moving) return;
    const was = this.y,
      v = clamp(Math.abs(this.to - this.y) * 0.8, 0.6, 9);
    this.y += clamp(this.to - this.y, -v * dt, v * dt);
    this.place();
    g.fx.shake = Math.max(g.fx.shake, 0.05 + 0.04 * Math.sin(this.t * 1.7));
    for (const h of [g.player, g.partner])
      if (Math.abs(h.pos.y - was) < 1.5) h.pos.y = this.y;
    for (const n of g.squad.list ?? [])
      if (Math.abs(n.pos.y - was) < 1.5) n.pos.y = this.y;
    for (const a of g.aliens.list)
      if (
        a.alive &&
        Math.hypot(a.pos.x - PLATFORM.x, a.pos.z - PLATFORM.z) < 60
      )
        a.pos.y += this.y - was;
  }
}
