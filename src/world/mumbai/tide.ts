import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import {damp} from '../../core/math.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';

/** The middle of the flood in metres above the sea, how far it rises and falls round it, and how long one tide takes. */
export const FLOOD = {mid: 6, swing: 0.8, period: 150};
/** The water that the ship has poured over Mumbai. It comes and goes with the tide, gets lower once the beam is cut, and runs off when the ship is down. */
export class Tide implements CityEffect {
  level = FLOOD.mid;
  private t = 0;
  private game: Game;
  private rising = false;
  constructor(game: Game) {
    this.game = game;
    this.settle();
  }
  private get want() {
    const g = this.game;
    if (!g.scenes?.ship.visible) return 0;
    return (
      (g.missions && g.missions.index >= WAR.beam
        ? FLOOD.mid - 1.3
        : FLOOD.mid) -
      Math.cos((this.t / FLOOD.period) * Math.PI * 2) * FLOOD.swing
    );
  }
  update(dt: number) {
    const g = this.game;
    this.t += dt;
    const was = this.level;
    this.level = damp(
      this.level,
      this.want,
      g.scenes.ship.visible ? 0.8 : 0.35,
      dt,
    );
    if (this.level < 0.02) this.level = 0;
    this.set();
    const up = this.level > was + dt * 0.004;
    if (
      up &&
      !this.rising &&
      g.scenes.ship.visible &&
      !g.cinematic &&
      g.missions.index < WAR.over
    )
      g.hud.toast(t('The tide is coming in'), 'info');
    this.rising = up;
  }
  private set() {
    this.game.world.collision.sea = this.level;
    this.game.world.rain!.want =
      this.game.scenes?.ship.visible === false ? 0 : 1;
  }
  /** Puts the water where the story says it is, without waiting. It begins at low tide. */
  settle() {
    this.t = 0;
    this.level = this.want;
    this.set();
  }
}

const DRUM = new THREE.CylinderGeometry(0.3, 0.3, 0.92, 12).rotateX(
    Math.PI / 2,
  ),
  BLUE = new THREE.MeshStandardMaterial({color: 0x2467b8, roughness: 0.5}),
  ORANGE = new THREE.MeshStandardMaterial({color: 0xe8792b, roughness: 0.5}),
  ROPE = new THREE.MeshStandardMaterial({color: 0xc9b27c, roughness: 0.9});
/** Empty oil drums along both sides of a van. With them it floats. */
export function drums(): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(DRUM, i % 2 ? BLUE : ORANGE);
      m.position.set(s * 1.3, 0.62, i * 1 - 1.5);
      m.castShadow = true;
      g.add(m);
    }
    for (const z of [-1.1, 1.1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.06), ROPE);
      r.position.set(s * 1.62, 0.62, z);
      g.add(r);
    }
  }
  return g;
}
