import {Supply} from '../../core/enums.ts';
import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';
import type {LineId} from '../../story/missions.ts';

/** Who calls. The ship knows every voice and every word. It has never understood manners. */
const FALSE: LineId[] = ['lw_1', 'lw_2', 'lw_3', 'lw_4', 'lw_5'],
  TRUE: LineId[] = ['lt_1', 'lt_2', 'lt_3', 'lt_4'],
  LASTS = 80,
  NEAR = 9;
/** The ship over London takes trust. The radio calls in the voices of friends and says where to go. Half of it is a trap: those who say please are not who they say they are. */
export class Calls implements CityEffect {
  /** The call that is waiting for somebody to come. */
  now: {x: number; z: number; real: boolean; left: number} | null = null;
  private game: Game;
  private next = 45;
  private n = 0;
  private told = false;
  private light: THREE.Mesh;
  private box: THREE.Group;
  private time = 0;
  constructor(game: Game) {
    this.game = game;
    this.light = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.5, 60, 24, 1, true).translate(0, 30, 0),
      new THREE.MeshBasicMaterial({
        color: 0x4ac8ff,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    this.box = phoneBox();
    this.light.visible = this.box.visible = false;
    game.scene.add(this.light, this.box);
  }
  get on() {
    const g = this.game;
    return !!g.scenes?.ship.visible && (g.missions?.index ?? 0) < WAR.over;
  }
  get markers() {
    const c = this.now;
    return c ? [{x: c.x, z: c.z, r: 0, kind: 'job' as const}] : [];
  }
  settle() {
    this.hang();
    this.next = 45;
  }
  private hang() {
    this.now = null;
    this.light.visible = this.box.visible = false;
  }
  /** The telephone rings, somewhere near. */
  ring(real = this.n % 2 === 0) {
    const g = this.game,
      p = g.player.pos;
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * 6.28,
        d = 110 + Math.random() * 130,
        r = g.world.roads.nearestPoint(
          p.x + Math.sin(a) * d,
          p.z + Math.cos(a) * d,
        ),
        k = r.edge.half + 1.4,
        x = r.x + Math.cos(r.yaw) * k,
        z = r.z - Math.sin(r.yaw) * k;
      if (
        Math.hypot(x - p.x, z - p.z) < 70 ||
        g.world.collision.indoors(x, z) ||
        g.world.height(x, z) < 1.5 ||
        Math.max(Math.abs(x), Math.abs(z)) > 2350
      )
        continue;
      const list = real ? TRUE : FALSE,
        y = g.world.height(x, z);
      this.now = {x, z, real, left: LASTS};
      this.light.position.set(x, y, z);
      this.box.position.set(x, y, z);
      this.box.rotation.y = r.yaw + Math.PI / 2;
      this.light.visible = this.box.visible = true;
      g.audio.play('horn', {vol: 0.35, rate: 2.2});
      g.voice.say([list[Math.floor(this.n / 2) % list.length]!]);
      this.n++;
      g.hud.toast(t('A call. Somebody wants you at the blue light'), 'good');
      if (!this.told) {
        this.told = true;
        g.hud.hint(
          t(
            'The ship speaks in the voices of friends. It knows every word but no manners: whoever says please is not who they say they are.',
          ),
        );
      }
      return true;
    }
    return false;
  }
  update(dt: number) {
    const g = this.game,
      c = this.now;
    this.time += dt;
    if (!this.on || g.world.deck) {
      if (c) this.hang();
      return;
    }
    if (g.cinematic) return;
    if (c) {
      (this.light.material as THREE.MeshBasicMaterial).opacity =
        0.2 + 0.1 * Math.sin(this.time * 5);
      if ((c.left -= dt) <= 0) {
        this.hang();
        this.next = 40;
        return;
      }
      if (
        Math.hypot(c.x - g.player.pos.x, c.z - g.player.pos.z) < NEAR &&
        Math.abs(g.player.pos.y - this.box.position.y) < 6
      )
        this.answer(c.real);
      return;
    }
    if (
      g.air.flying ||
      g.player.down ||
      g.missions.setPiece ||
      g.voice.talking ||
      g.aliens.list.some(a => a.alive && a.pos.distanceTo(g.player.pos) < 90) ||
      (this.next -= dt) > 0
    )
      return;
    this.next = this.ring() ? 60 : 5;
  }
  /** Whoever is there, is there. */
  answer(real: boolean) {
    const g = this.game,
      {x, z} = this.now!;
    this.hang();
    this.next = 55 + Math.random() * 30;
    if (real) {
      g.pickups.drop(Supply.Medkit, x + 1.6, z + 0.6, 90);
      g.pickups.drop(Supply.Ammo, x - 1.4, z + 1, 90);
      g.pickups.drop(Supply.Grenade, x + 0.3, z - 1.7, 90);
      g.addCash(180);
      g.hud.toast(t('It was really a friend'), 'good');
      g.audio.play('deliver');
    } else {
      g.hud.toast(t('Nobody you know'), 'bad');
      g.missions.spawnWave({stalker: 2, grunt: 2}, x, z, 'caller', false);
      g.audio.play('alien_call', {vol: 0.8});
    }
  }
}
/** The red box. It has survived everything, including the telephone. */
export function phoneBox(): THREE.Group {
  const g = new THREE.Group(),
    red = new THREE.MeshStandardMaterial({color: 0xb01522, roughness: 0.45}),
    glass = new THREE.MeshStandardMaterial({
      color: 0xffe9b8,
      emissive: 0xffd890,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
    put = (
      w: number,
      h: number,
      d: number,
      y: number,
      m: THREE.Material,
      x = 0,
      z = 0,
    ) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y + h / 2, z);
      o.castShadow = true;
      g.add(o);
    };
  put(0.78, 1.72, 0.78, 0.3, glass);
  put(0.94, 0.3, 0.94, 0, red);
  put(0.94, 0.36, 0.94, 2.02, red);
  put(0.78, 0.14, 0.78, 2.38, red);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) put(0.1, 1.76, 0.1, 0.28, red, x * 0.41, z * 0.41);
  for (let i = 1; i < 6; i++) {
    put(0.84, 0.035, 0.84, 0.3 + i * 0.29, red);
  }
  for (const s of [-0.14, 0.14]) {
    put(0.03, 1.72, 0.83, 0.3, red, s);
    put(0.83, 1.72, 0.03, 0.3, red, 0, s);
  }
  return g;
}
