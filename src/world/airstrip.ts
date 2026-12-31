import * as THREE from 'three';
import {STRIP, onStrip} from './strip.ts';

/** The painted runway: threshold bars, numbers, centre line, touchdown marks and edge lights. It follows the ground. */
export function airstrip(
  height: (x: number, z: number) => number,
): THREE.Object3D {
  const L = STRIP.half * 2,
    W = STRIP.width * 2,
    big = STRIP.half > 300,
    c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    k = 3;
  c.width = L * k;
  c.height = W * k;
  x.fillStyle = '#3b3d40';
  x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = `rgba(${Math.random() < 0.5 ? '20,20,22' : '120,118,112'},.12)`;
    x.fillRect(
      Math.random() * c.width,
      Math.random() * c.height,
      2 + Math.random() * 22,
      1 + Math.random() * 3,
    );
  }
  x.fillStyle = 'rgba(15,15,17,.35)';
  for (const e of [90, L - 170])
    for (const z of [W / 2 - 4, W / 2 + 2])
      x.fillRect(e * k, z * k, 90 * k, 2 * k);
  x.fillStyle = '#e8e6de';
  x.fillRect(0, k, c.width, 0.6 * k);
  x.fillRect(0, (W - 1.6) * k, c.width, 0.6 * k);
  const bar = (W - 4) / 10;
  for (let i = 60; i < L - 70; i += 34)
    x.fillRect(i * k, (W / 2 - 0.4) * k, 20 * k, 0.8 * k);
  for (const e of [8, L - 32])
    for (let i = 0; i < 10; i++)
      x.fillRect(e * k, (2 + (i + 0.2) * bar) * k, 24 * k, bar * 0.6 * k);
  if (big)
    for (const e of [120, L - 150])
      for (const z of [W / 2 - 8, W / 2 + 5.5])
        x.fillRect(e * k, z * k, 30 * k, 2.5 * k);
  const deg = (((Math.PI - STRIP.yaw) * 180) / Math.PI + 720) % 360,
    name = (a: number) => String(Math.round(a / 10) || 36).padStart(2, '0'); // compass heading: north is -z
  x.font = `700 ${Math.min(12, W * 0.42) * k}px sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const [e, n, r] of [
    [46, name(deg), 1],
    [L - 46, name((deg + 180) % 360), -1],
  ] as const) {
    x.save();
    x.translate(e * k, (W / 2) * k);
    x.rotate((r * Math.PI) / 2);
    x.fillText(n, 0, 0);
    x.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const g = new THREE.PlaneGeometry(L, W, Math.ceil(L / 8), 4),
    p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [px, pz] = onStrip(p.getX(i), p.getY(i));
    p.setXYZ(i, px, height(px, pz) + 0.08, pz);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      map,
      roughness: 0.92,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  );
  m.receiveShadow = true;
  const lamps = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.16, 6, 4),
      new THREE.MeshBasicMaterial({color: new THREE.Color(2.4, 2.1, 1.3)}),
      2 * Math.floor(L / 30),
    ),
    at = new THREE.Matrix4();
  for (let i = 0; i < lamps.count; i++) {
    const [px, pz] = onStrip(
      -STRIP.half + 15 + Math.floor(i / 2) * 30,
      (i % 2 ? 1 : -1) * (STRIP.width + 0.8),
    );
    lamps.setMatrixAt(i, at.makeTranslation(px, height(px, pz) + 0.2, pz));
  }
  lamps.frustumCulled = false;
  m.add(lamps);
  return m;
}
