import type {CityEffect} from '../cityEffect.ts';
import * as THREE from 'three';
import {WAR} from '../../config.ts';
import {clamp, damp} from '../../core/math.ts';
import type {Game} from '../../game.ts';
import {t} from '../../i18n/i18n.ts';
import {TOKYO_LAYOUT} from './layout.ts';

/** Seconds it takes to forget everything next to a spire, and to remember it all far away from one. */
const FORGET = 95,
  RECALL = 40,
  NEAR_SPIRE = 230,
  NEAR_SHIP = 420;
/** What comes back when somebody looks at the pictures in a booth. English is the key of the Greek. */
export const RECALLED = [
  'the smell of bread in Serres',
  'a tram that stood still in Moscow',
  'the kites over Shanghai',
  'the boat that turned round in the harbour of Chora',
  'the eight twelve from Mumbai',
  'who broke the steering wheel',
  'a light on top of the Needle',
  'the first letter you ever carried',
  'why you came',
];
/** The ship over Tokyo takes memory. Near its spires, and under it, the couple forget where they were going: words fade, the map empties, the colours go. Together they hold on for longer, and a photo booth brings it all back. */
export class Memory implements CityEffect {
  /** 1 is everything, 0 is nothing. */
  level = 1;
  private game: Game;
  private t = 0;
  private seen = 0;
  private told = 0;
  private last = {x: 0, z: 0};
  /** The booths, by district. */
  readonly booths: {x: number; z: number; y: number}[];
  readonly group = new THREE.Group();
  constructor(game: Game) {
    this.game = game;
    const w = game.world;
    this.booths = TOKYO_LAYOUT.towns.map(v => {
      const [x, z] = TOKYO_LAYOUT.door(v.id, 1, 0);
      return {x, z, y: w.height(x, z)};
    });
    const box = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.7, 2.2, 1).translate(0, 1.1, 0),
        new THREE.MeshStandardMaterial({color: 0xd8dde0, roughness: 0.4}),
        this.booths.length,
      ),
      lit = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.5, 1.2, 1.06).translate(0, 1.35, 0),
        new THREE.MeshStandardMaterial({
          map: pictures(),
          emissive: 0xffd9a0,
          emissiveIntensity: 0.9,
          emissiveMap: pictures(),
        }),
        this.booths.length,
      ),
      ray = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.5, 0.5, 26, 12, 1, true).translate(
          0,
          13,
          0,
        ),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(1.6, 1, 0.45),
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
        this.booths.length,
      ),
      m = new THREE.Matrix4();
    this.booths.forEach((b, i) => {
      m.makeRotationY(i * 1.9).setPosition(b.x, b.y, b.z);
      for (const k of [box, lit, ray]) k.setMatrixAt(i, m);
    });
    box.castShadow = true;
    for (const k of [box, lit, ray]) {
      k.computeBoundingSphere();
      this.group.add(k);
    }
    game.scene.add(this.group);
    this.settle();
  }
  get on() {
    const g = this.game;
    return !!g.scenes?.ship.visible && (g.missions?.index ?? 0) < WAR.over;
  }
  /** Too little is left to know the way. */
  get lost() {
    return this.level < 0.36;
  }
  /** How strongly the place where somebody stands takes, 0 to 1. */
  pull(x: number, z: number) {
    const g = this.game;
    if (!this.on || g.world.deck || g.air.flying) return 0;
    let k = 0;
    for (const s of g.aliens.structures)
      if (s.health > 0 && /^spire/.test(s.id))
        k = Math.max(
          k,
          1.3 - Math.hypot(s.pos.x - x, s.pos.z - z) / NEAR_SPIRE,
        );
    const c = g.scenes.ship.position;
    if ((g.missions?.index ?? 0) < WAR.beam)
      k = Math.max(k, 1.3 - Math.hypot(c.x - x, c.z - z) / NEAR_SHIP);
    return clamp(k, 0, 1);
  }
  settle() {
    this.level = 1;
    this.told = 0;
  }
  update(dt: number) {
    const g = this.game,
      p = g.player.pos;
    this.t += dt;
    this.group.visible = !g.world.deck;
    if (g.cinematic) return;
    const k = this.pull(p.x, p.z),
      both = g.partner.pos.distanceTo(p) < 9 && !g.partner.down;
    this.level = clamp(
      this.level +
        (k > 0.02 ? -k / FORGET / (both ? 1.6 : 1) : 1 / RECALL) * dt,
      0,
      1,
    );
    if (this.level === 1) this.last = {x: p.x, z: p.z};
    for (const b of this.booths)
      if (this.level < 0.97 && Math.hypot(b.x - p.x, b.z - p.z) < 4.5) {
        this.level = 1;
        this.told = 0;
        g.audio.play('pickup');
        g.hud.toast(
          t('You remember {what}', {
            what: t(RECALLED[this.seen++ % RECALLED.length]!),
          }),
          'good',
        );
      }
    if (this.level < 0.7 && this.told === 0) {
      this.told = 1;
      g.hud.hint(
        t(
          'You are forgetting. Leave the spire, stay close to each other, or find a photo booth.',
        ),
      );
    }
    if (this.level > 0.95) this.told = 0;
    if (this.level <= 0 && !g.player.vehicle && !g.player.down) {
      this.level = 0.6;
      g.hud.toast(t('You forgot where you were going'), 'bad');
      const b = this.booths
        .slice()
        .sort(
          (a, c) =>
            Math.hypot(a.x - this.last.x, a.z - this.last.z) -
            Math.hypot(c.x - this.last.x, c.z - this.last.z),
        )[0]!;
      g.placeCouple(b.x + 2, b.z + 2, g.player.yaw);
    }
    if (
      this.dim !==
        (this.dim = damp(
          this.dim,
          this.on ? clamp((0.85 - this.level) * 1.1, 0, 0.8) : 0,
          2,
          dt,
        )) ||
      this.dim > 0.003
    )
      g.renderer.set('mute', Math.max(this.dim, 0));
  }
  private dim = 0;
  /** A text as far as it is still known: letters go missing, a few at a time, and not always the same ones. */
  fade(s: string): string {
    if (!this.on || this.level > 0.82) return s;
    const gone = (0.82 - this.level) * 1.25,
      slot = Math.floor(this.t * 0.8);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i]!,
        r =
          Math.abs(
            Math.sin((i + 1) * 12.9898 + slot * 0.37 * ((i % 3) + 1)) *
              43758.5453,
          ) % 1;
      out += /[\p{L}\d]/u.test(c) && r < gone ? '·' : c;
    }
    return out;
  }
}
/** Four small faces, twice. */
let film: THREE.CanvasTexture | null = null;
function pictures() {
  if (film) return film;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 200;
  const p = c.getContext('2d')!;
  p.fillStyle = '#f3ead8';
  p.fillRect(0, 0, 256, 200);
  for (let i = 0; i < 6; i++) {
    const x = 10 + (i % 3) * 82,
      y = 8 + Math.floor(i / 3) * 96;
    p.fillStyle = [
      '#8fb6c9',
      '#d9a68c',
      '#a9c08f',
      '#c79bb8',
      '#e0c27a',
      '#93a7cf',
    ][i]!;
    p.fillRect(x, y, 72, 84);
    p.fillStyle = '#5a4236';
    p.beginPath();
    p.arc(x + 25, y + 38, 14, 0, 7);
    p.arc(x + 49, y + 42, 13, 0, 7);
    p.fill();
    p.fillRect(x + 8, y + 56, 56, 28);
  }
  film = new THREE.CanvasTexture(c);
  film.colorSpace = THREE.SRGBColorSpace;
  return film;
}
