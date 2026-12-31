import type {CityEffect} from './cityEffect.ts';
import * as THREE from 'three';
import type {Game} from '../game.ts';

/** Their world from space: a violet sea, copper land, a thin ring, and two small moons. */
function planet(): THREE.Group {
  const W = 1024,
    H = 512,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d')!,
    img = x.createImageData(W, H),
    v = new THREE.Vector3();
  const wave = (p: THREE.Vector3, f: number, q: number) =>
    Math.sin(p.x * f + q) * Math.cos(p.y * f * 1.3 + q * 2) +
    Math.sin(p.z * f * 1.1 - q) * Math.cos(p.x * f * 0.7 + p.y * f);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const a = (i / W) * Math.PI * 2,
        b = (j / H - 0.5) * Math.PI;
      v.set(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
      let n = 0,
        k = 1;
      for (let o = 0, f = 2.3; o < 5; o++, f *= 2.1, k *= 0.55)
        n += wave(v, f, o * 1.7 + 0.4) * k;
      const land = Math.min(1, Math.max(0, (n - 0.25) * 6)),
        ice = Math.min(1, Math.max(0, (Math.abs(v.y) - 0.86) * 9)),
        cloud =
          Math.min(
            1,
            Math.max(
              0,
              (wave(v, 5.1, 3.3) + wave(v, 13, 1.1) * 0.5 - 0.55) * 1.6,
            ),
          ) * 0.75,
        s = 0.85 + wave(v, 31, 0.9) * 0.08,
        q = (j * W + i) * 4;
      [
        [52, 38, 104],
        [186, 104, 62],
      ]
        .reduce((lo, hi) => lo.map((e, m) => e + (hi[m]! - e) * land))
        .forEach((e, m) => {
          const g = [214, 236, 240][m]!;
          img.data[q + m] =
            (e * s * (1 - ice) + g * ice) * (1 - cloud) +
            [232, 214, 236][m]! * cloud;
        });
      img.data[q + 3] = 255;
    }
  x.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  const g = new THREE.Group(),
    ball = new THREE.Mesh(
      new THREE.SphereGeometry(5200, 96, 64),
      new THREE.MeshLambertMaterial({map, fog: false}),
    ),
    air = new THREE.Mesh(
      new THREE.SphereGeometry(5360, 64, 48),
      new THREE.MeshBasicMaterial({
        color: 0x8f7bff,
        transparent: true,
        opacity: 0.16,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(6900, 9400, 128, 1),
    new THREE.MeshBasicMaterial({
      color: 0xd9b48a,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
  );
  ring.rotation.set(1.32, 0.24, 0);
  const moon = (r: number, at: THREE.Vector3Tuple, col: number) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r, 32, 20),
      new THREE.MeshLambertMaterial({color: col, fog: false}),
    );
    m.position.set(...at);
    return m;
  };
  g.add(
    ball,
    air,
    ring,
    moon(520, [9800, 3300, 3600], 0xb9aec4),
    moon(260, [-7600, 5200, 5200], 0xd08f6a),
  );
  g.traverse(o => {
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = false;
  });
  g.position.set(-5200, -1500, -15500);
  return g;
}
/** The stretch of space where the last ship of the fleet waits. The ground is still there, far below, but nobody sees it. */
export class Orbit implements CityEffect {
  on = false;
  private world: THREE.Group | null = null;
  private game: Game;
  constructor(game: Game) {
    this.game = game;
  }
  set(on: boolean) {
    if (on === this.on) return;
    this.on = on;
    document.body.classList.toggle('void', on);
    const g = this.game;
    if (on && !this.world) {
      this.world = planet();
      g.scene.add(this.world);
    }
    if (this.world) this.world.visible = on;
    g.world.show(!on);
    g.world.sky.space = on;
    g.scenes.blockade = on;
    g.scenes.setOccupied(g.invaded);
    g.borders.reset();
  }
  update(dt: number) {
    if (this.on && this.world) this.world.children[0]!.rotation.y += dt * 0.004;
  }
}
