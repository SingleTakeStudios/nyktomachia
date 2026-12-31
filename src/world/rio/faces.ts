import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import {damp} from '../../core/math.ts';
import type {Human} from '../../entities/human.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';
import {DRUMS} from './layout.ts';

/** How far a drum is heard, how long a face stays, and how often somebody in the street is nobody. */
const HEARD = 16,
  STAY = 50,
  EVERY = 34,
  SHELL = new THREE.SphereGeometry(1, 20, 16),
  HEAD = new THREE.Vector3(),
  Q = new THREE.Quaternion();
/** The ship over Rio takes faces. Everyone who lives under it is smooth as an egg, so nobody knows who is a person, and some are not. A drum gives the faces back for a while. */
export class Faces implements CityEffect {
  /** 1 everybody is blank, 0 everybody is somebody. */
  blank = 0;
  /** Seconds the last drum still holds. */ known = 0;
  /** Set by a cutscene. */ force: boolean | null = null;
  private game: Game;
  private masks = new Map<Human, THREE.Mesh>();
  private next = EVERY;
  private told = false;
  private drums = new THREE.Group();
  private clock = 0;
  constructor(game: Game) {
    this.game = game;
    const skin = new THREE.MeshStandardMaterial({
        color: 0xe8b23a,
        roughness: 0.5,
      }),
      head = new THREE.MeshStandardMaterial({color: 0xf4efe2, roughness: 0.7});
    for (const [x, z] of DRUMS) {
      const d = new THREE.Group(),
        y = game.world.height(x, z);
      for (const [a, b, r] of [
        [0, 0, 0.42],
        [0.95, 0.3, 0.3],
        [-0.8, 0.45, 0.34],
      ] as const) {
        const o = new THREE.Mesh(
            new THREE.CylinderGeometry(r, r, 0.8, 20),
            skin,
          ),
          top = new THREE.Mesh(
            new THREE.CylinderGeometry(r * 0.97, r * 0.97, 0.03, 20),
            head,
          );
        o.position.set(a, 0.45, b);
        top.position.set(a, 0.87, b);
        o.castShadow = true;
        d.add(o, top);
      }
      d.position.set(x, y, z);
      this.drums.add(d);
    }
    game.scene.add(this.drums);
  }
  get on() {
    const g = this.game;
    return !!g.scenes?.ship.visible && (g.missions?.index ?? 0) < WAR.over;
  }
  settle() {
    this.blank = this.on ? 1 : 0;
    this.known = 0;
    this.next = EVERY;
  }
  /** Puts an egg over the face of somebody new. */
  veil(h: Human, root: THREE.Object3D) {
    const bone = h.head;
    if (!bone) return;
    root.updateMatrixWorld(true);
    bone.getWorldPosition(HEAD);
    root.getWorldQuaternion(Q);
    const m = new THREE.Mesh(
      SHELL,
      new THREE.MeshStandardMaterial({
        color: [0xc99a78, 0x9a6a4a, 0xe0b594, 0x7a5038][this.masks.size % 4]!,
        roughness: 0.62,
      }),
    );
    m.quaternion.copy(Q);
    m.scale.set(0.088, 0.128, 0.104);
    m.position.set(0, 0.075, 0.034).applyQuaternion(Q).add(HEAD);
    m.castShadow = true;
    this.game.scene.add(m);
    bone.attach(m);
    m.userData.size = m.scale.clone();
    this.masks.set(h, m);
    this.fit(m, this.blank);
  }
  forget(h: Human) {
    const m = this.masks.get(h);
    if (m) {
      m.removeFromParent();
      (m.material as THREE.Material).dispose();
      this.masks.delete(h);
    }
  }
  private fit(m: THREE.Mesh, k: number) {
    m.visible = k > 0.03;
    m.scale
      .copy(m.userData.size as THREE.Vector3)
      .multiplyScalar(0.8 + 0.2 * k);
  }
  update(dt: number) {
    const g = this.game,
      on = this.on,
      p = g.player.pos,
      want =
        this.force !== null
          ? this.force
            ? 1
            : 0
          : on && this.known <= 0
            ? 1
            : 0;
    this.clock += dt;
    const was = this.blank;
    this.blank = damp(this.blank, want, 2.6, dt);
    if (Math.abs(this.blank - want) < 0.01) this.blank = want;
    if (this.blank !== was)
      for (const m of this.masks.values()) this.fit(m, this.blank);
    this.drums.visible = on;
    if (!on || g.cinematic) return;
    this.known = Math.max(0, this.known - dt);
    const near = DRUMS.findIndex(
      ([x, z]) => Math.hypot(x - p.x, z - p.z) < HEARD,
    );
    if (near >= 0) {
      const d = this.drums.children[near]!;
      d.scale.y = 1 + Math.max(0, Math.sin(this.clock * 13)) * 0.05;
      if (this.known < STAY - 12) {
        this.known = STAY;
        g.audio.play('ui_ok');
        g.hud.toast(t('The drums: faces come back'), 'good');
      }
    }
    if (this.known > 0) {
      this.next = EVERY;
      return;
    }
    if (!this.told) {
      this.told = true;
      g.hud.hint(
        t(
          'Nobody here has a face, and some of them are not people. Stay near the drums to see who is who.',
        ),
      );
    }
    if (
      (this.next -= dt) > 0 ||
      g.world.deck ||
      g.air.flying ||
      g.missions.setPiece ||
      g.player.down ||
      g.aliens.list.filter(a => a.alive).length > 2
    )
      return;
    this.next = 4;
    const one = g.pedestrians.list.find(q => {
      const d = q.pos.distanceTo(p);
      return d > 9 && d < 34 && !q.down && q.talk <= 0;
    });
    if (!one) return;
    this.next = EVERY;
    const {x, z} = one.pos;
    one.dispose();
    g.pedestrians.list.splice(g.pedestrians.list.indexOf(one), 1);
    g.missions.spawnWave({stalker: 1}, x, z, 'nobody', false);
    g.audio.play('alien_call', {vol: 0.5, rate: 1.1});
    g.hud.toast(t('That was nobody'), 'bad');
  }
}
