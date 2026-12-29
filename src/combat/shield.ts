import * as THREE from 'three';
import { damp } from '../core/math.ts';
import { SHIP } from '../world/mothership.ts';
import { shieldVert, shieldFrag } from '../shaders/index.ts';

/** Half axes of the dome round the mothership: across, and up and down. */
export const SHELL = { wide: SHIP.r * 1.04, tall: 560 } as const;
const RIPPLES = 8;

/** Where a ray from outside first meets the shield, in metres, or null. From inside nothing is stopped, so the ship can shoot out. */
export function shellHit(from: { x: number; y: number; z: number }, dir: { x: number; y: number; z: number }, max: number): number | null {
  const px = (from.x - SHIP.x) / SHELL.wide, py = (from.y - SHIP.y) / SHELL.tall, pz = (from.z - SHIP.z) / SHELL.wide, dx = dir.x / SHELL.wide, dy = dir.y / SHELL.tall, dz = dir.z / SHELL.wide;
  const c = px * px + py * py + pz * pz - 1, b = px * dx + py * dy + pz * dz, a = dx * dx + dy * dy + dz * dz, q = b * b - a * c; if (c <= 0 || b >= 0 || q < 0) return null; const t = (-b - Math.sqrt(q)) / a; return t <= max ? t : null;
}
/** Height of the dome above (or depth below) the rim of the ship, `d` metres from its axis. */
export const shellHeight = (d: number) => SHELL.tall * Math.sqrt(Math.max(0, 1 - (d / SHELL.wide) ** 2));
/** For something at `p` with radius `r`: how to get out of the dome, or null when it is outside. `n` points outwards. */
export function shellPush(p: { x: number; y: number; z: number }, r: number): { x: number; y: number; z: number; n: { x: number; y: number; z: number } } | null {
  const A = SHELL.wide + r, B = SHELL.tall + r, x = (p.x - SHIP.x) / A, y = (p.y - SHIP.y) / B, z = (p.z - SHIP.z) / A, k = Math.hypot(x, y, z); if (k >= 1 || k < 1e-6) return null;
  const u = 1.0005 / k, nx = x / A, ny = y / B, nz = z / A, l = Math.hypot(nx, ny, nz); return { x: SHIP.x + x * u * A, y: SHIP.y + y * u * B, z: SHIP.z + z * u * A, n: { x: nx / l, y: ny / l, z: nz / l } };
}

/** The dome you can see: a faint skin that lights up and ripples wherever something strikes it. */
export class Shield {
  readonly mesh: THREE.Mesh; up = false; private u = { a: { value: 0 }, hits: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, 0, 99)) } }; private next = 0;
  constructor(scene: THREE.Scene) {
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, defines: { RIPPLES }, uniforms: this.u,
      vertexShader: shieldVert,
      fragmentShader: shieldFrag }));
    this.mesh.position.set(SHIP.x, SHIP.y, SHIP.z); this.mesh.scale.set(SHELL.wide, SHELL.tall, SHELL.wide); this.mesh.visible = false; this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh);
  }
  strike(p: THREE.Vector3) { this.u.hits.value[this.next]!.set(p.x, p.y, p.z, 0); this.next = (this.next + 1) % RIPPLES; }
  flash(k: number) { this.u.a.value = Math.max(this.u.a.value, k); }
  hide() { this.up = this.mesh.visible = false; this.u.a.value = 0; for (const h of this.u.hits.value) h.w = 99; }
  update(dt: number) { for (const h of this.u.hits.value) h.w += dt; this.u.a.value = damp(this.u.a.value, this.up ? 0.2 : 0, 2.5, dt); this.mesh.visible = this.u.a.value > 0.01; }
}
