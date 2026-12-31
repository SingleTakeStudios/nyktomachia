import * as THREE from 'three';
import {smoothstep} from '../core/math.ts';
import {holeDiscFrag, holeDiscVert} from '../shaders/index.ts';
import type {Hull} from '../world/mothership.ts';
import {Blast} from './blast.ts';

/** How far a big mothership falls before it goes, in metres. It never reaches the ground. */
export const FALLS = 4000;
/** Part of the time that it falls; the rest belongs to the black hole. */
const DROP = 0.5,
  PIECES = 460;
interface Piece {
  r: number;
  a: number;
  y: number;
  wait: number;
  size: number;
  spin: number;
}
const m4 = new THREE.Matrix4(),
  p = new THREE.Vector3(),
  q = new THREE.Quaternion(),
  e = new THREE.Euler(),
  s3 = new THREE.Vector3();
const glow = (r: number, g: number, b: number) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(r, g, b),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });

/** The end of a big mothership: it drops four kilometres, its core caves in, and the black hole swallows every piece, so that nothing comes down on the city. Everything follows from `k`, so a cutscene can jump about in it. */
export class Downfall {
  readonly group = new THREE.Group();
  /** Height of whatever is left of it. */ y = 0;
  private readonly ship: THREE.Object3D;
  private readonly hull: Hull;
  private readonly pieces: Piece[];
  private readonly hole = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.MeshBasicMaterial({color: 0x000000, fog: false}),
  );
  private readonly disc = new THREE.Mesh(
    new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {time: {value: 0}, glow: {value: 1}},
      vertexShader: holeDiscVert,
      fragmentShader: holeDiscFrag,
    }),
  );
  private readonly nova = new Blast(new THREE.Color(3.4, 2.6, 5));
  private readonly wave = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 96).rotateX(-Math.PI / 2),
    glow(2, 1.4, 4),
  );
  private readonly scrap: THREE.InstancedMesh;

  constructor(ship: THREE.Object3D, hull: Hull) {
    this.ship = ship;
    this.hull = hull;
    this.pieces = Array.from({length: PIECES}, () => ({
      r: Math.sqrt(Math.random()) * hull.r,
      a: Math.random() * 6.283,
      y: (Math.random() - 0.4) * hull.r * 0.09,
      wait: Math.random() * 0.4,
      size: hull.r * (0.008 + Math.random() ** 3 * 0.04),
      spin: 2 + Math.random() * 9,
    }));
    this.scrap = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.6, 0.25, 1),
      new THREE.MeshStandardMaterial({
        color: 0x4b4168,
        roughness: 0.6,
        metalness: 0.4,
        emissive: 0x3a1450,
      }),
      PIECES,
    );
    this.disc.rotation.set(0.3, 0, 0.16);
    for (const o of [
      this.hole,
      this.disc,
      this.nova.mesh,
      this.wave,
      this.scrap,
    ]) {
      o.frustumCulled = false;
      this.group.add(o);
    }
    this.disc.renderOrder = 6.2;
    this.wave.renderOrder = 6.4;
    this.at(0);
  }
  /** 0 when the core breaks, 1 when the sky is empty. */
  at(k: number): void {
    const h = this.hull,
      drop = Math.min(1, k / DROP),
      c = Math.max(0, (k - DROP) / (1 - DROP)),
      R = h.r;
    this.y = h.y - drop ** 1.8 * FALLS;
    this.group.position.set(h.x, this.y, h.z);
    const eaten = smoothstep(0.08, 0.6, c),
      left = 1 - eaten;
    this.ship.visible = left > 0.02;
    this.ship.position.set(h.x, this.y, h.z);
    this.ship.scale.set(
      h.wide * left,
      h.tall * (1 + eaten * 2.5) * left,
      h.wide * left,
    );
    this.ship.rotation.set(0, c * c * 9, drop * drop * 0.09);
    const size =
      R * 0.17 * smoothstep(0, 0.35, c) * (1 - smoothstep(0.8, 0.9, c));
    this.hole.visible = this.disc.visible = size > 0.01;
    this.hole.scale.setScalar(Math.max(size, 0.001));
    this.disc.scale.setScalar(Math.max(size, 0.001) / 0.175);
    const u = (this.disc.material as THREE.ShaderMaterial).uniforms;
    u.time!.value = c * 9;
    u.glow!.value = 0.5 + smoothstep(0.05, 0.5, c);
    const b = Math.max(0, (c - 0.87) / 0.13);
    this.nova.at(b, R * 0.1, R * 1.7);
    this.wave.visible = b > 0 && b < 1;
    this.wave.scale.setScalar(R * (0.2 + 4.2 * b));
    this.wave.material.opacity = (1 - b) ** 1.5;
    this.scrap.visible = c > 0 && c < 0.9;
    if (this.scrap.visible) {
      this.pieces.forEach((o, i) => {
        const t = Math.min(1, Math.max(0, (c - o.wait * 0.6) / 0.52)),
          r = o.r * (1 - t * t),
          a = o.a + t ** 3 * 8,
          lift = Math.sin(t * Math.PI) * R * 0.05;
        e.set(o.spin * c, o.a + o.spin * c, o.spin * 0.7 * c);
        m4.compose(
          p.set(Math.sin(a) * r, o.y * (1 - t) + lift, Math.cos(a) * r),
          q.setFromEuler(e),
          s3.setScalar(c < 0.02 || t >= 1 ? 0.0001 : o.size * (1 - t * 0.75)),
        );
        this.scrap.setMatrixAt(i, m4);
      });
      this.scrap.instanceMatrix.needsUpdate = true;
    }
  }
  /** Whether the hole is open, and it pulls. */
  static sucks(k: number): boolean {
    return k > DROP && k < 0.94;
  }
  dispose(): void {
    this.group.removeFromParent();
    this.group.traverse(o => {
      if (o instanceof THREE.Mesh) {
        if (o !== this.nova.mesh) o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.scrap.dispose();
    this.ship.rotation.set(0, 0, 0);
  }
}
