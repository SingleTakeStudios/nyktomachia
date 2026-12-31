import * as THREE from 'three';
import type {Assets} from '../../core/assets.ts';
import type {CollisionWorld} from '../collision.ts';
import {CLOCK_TOWER, TRAM} from './layout.ts';

const paint = (c: number, glow = 0) =>
    new THREE.MeshStandardMaterial({
      color: c,
      roughness: 0.6,
      emissive: c,
      emissiveIntensity: glow,
    }),
  GOLD = paint(0xd8a63c, 0.35),
  FACE = paint(0x14161c),
  DARK = paint(0x1b1d22);
const box = (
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
  return o;
};

/** What stands still in Moscow until somebody winds it: the four faces of the great clock, and a tram at the ponds. */
export class GreatClock {
  readonly group = new THREE.Group();
  /** Runs once Vera's spring is in. */ running = false;
  /** Hours on the dial. */ hour = 9 + 20 / 60;
  private hands: {hour: THREE.Object3D; minute: THREE.Object3D}[] = [];
  private tram = new THREE.Group();
  private free = 0;
  private moving = false;
  private solid: ReturnType<CollisionWorld['addCircle']>[] = [];
  private col: CollisionWorld;
  constructor(col: CollisionWorld, assets: Assets) {
    this.col = col;
    const {x, z, yaw, up, half} = CLOCK_TOWER,
      y = col.ground(x, z) + up;
    for (let i = 0; i < 4; i++) {
      const a = -yaw + (i * Math.PI) / 2,
        f = new THREE.Group();
      f.position.set(
        x + Math.sin(a) * (half + 0.25),
        y,
        z + Math.cos(a) * (half + 0.25),
      );
      f.rotation.y = a;
      f.add(new THREE.Mesh(new THREE.CircleGeometry(3.3, 40), FACE));
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.3, 0.22, 8, 48),
        GOLD,
      );
      f.add(ring);
      for (let k = 0; k < 12; k++) {
        const t = (k / 12) * Math.PI * 2,
          m = box(
            k % 3 ? 0.2 : 0.34,
            k % 3 ? 0.55 : 0.85,
            0.08,
            Math.sin(t) * 2.65,
            Math.cos(t) * 2.65,
            0.06,
            GOLD,
          );
        m.rotation.z = -t;
        f.add(m);
      }
      const hand = (len: number, w: number, d: number) => {
        const h = new THREE.Group();
        h.add(box(w, len, 0.08, 0, len / 2 - 0.3, d, GOLD));
        f.add(h);
        return h;
      };
      this.hands.push({
        hour: hand(1.9, 0.34, 0.12),
        minute: hand(2.8, 0.22, 0.2),
      });
      this.group.add(f);
    }
    const t = this.tram;
    t.add(assets.model('tram'));
    for (const s of [-1, 1]) t.add(box(0.1, 0.1, 80, s * 0.76, 0.06, 18, DARK));
    t.rotation.y = TRAM.yaw;
    this.group.add(t);
    this.place();
  }
  private place() {
    const S = Math.sin(TRAM.yaw),
      C = Math.cos(TRAM.yaw),
      d = TRAM.run * this.free,
      x = TRAM.x + S * d,
      z = TRAM.z + C * d,
      y = this.col.ground(x, z);
    this.tram.position.set(x, y, z);
    for (const c of this.solid) this.col.removeCircle(c);
    this.solid = [-5, -2.5, 0, 2.5, 5].map(k =>
      this.col.addCircle(x + S * k, z + C * k, 1.35, y + 3.7),
    );
  }
  /** The second before the crash goes on, on rails that somebody has cleared. */
  go() {
    this.moving = true;
  }
  /** From here on it has stopped safely, for good. */
  parked() {
    if (!this.moving && this.free < 1) this.settle(true);
  }
  /** Puts the tram back, or where it ends up. */
  settle(done: boolean) {
    this.moving = false;
    if (this.free !== (done ? 1 : 0)) {
      this.free = done ? 1 : 0;
      this.place();
    }
  }
  update(dt: number) {
    if (this.running) this.hour = (this.hour + dt / 60) % 12;
    for (const h of this.hands) {
      h.hour.rotation.z = (-this.hour / 12) * Math.PI * 2;
      h.minute.rotation.z = -(this.hour % 1) * Math.PI * 2;
    }
    if (this.moving && this.free < 1) {
      this.free = Math.min(
        1,
        this.free + dt * Math.max(0.03, 0.42 * (1 - this.free)),
      );
      this.place();
    }
  }
}
