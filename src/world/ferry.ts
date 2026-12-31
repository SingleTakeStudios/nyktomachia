import * as THREE from 'three';
import type {CollisionWorld} from './collision.ts';

/** The pier of Chora and the boat that lies at it, the "Forty Parcels". */
export const PIER = {x: 300, from: 3096, to: 3196, y: 3.6} as const;
/** Ties the boat up at the pier, wherever a scene has left it. */
export function moor(boat: THREE.Object3D) {
  boat.position.set(PIER.x + 12.4, 0.2, PIER.to - 24);
  boat.rotation.y = 0;
}
export function buildHarbour(col: CollisionWorld): {
  group: THREE.Group;
  boat: THREE.Group;
} {
  const group = new THREE.Group(),
    boat = new THREE.Group(),
    mat = (c: number, roughness = 0.7) =>
      new THREE.MeshStandardMaterial({color: c, roughness}),
    box = (
      to: THREE.Object3D,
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
      to.add(o);
      return o;
    };
  const stone = mat(0x8f897e, 0.95),
    white = mat(0xe9e7df, 0.5),
    orange = mat(0xf26a21, 0.5),
    dark = mat(0x16222c, 0.35),
    red = mat(0x7a2a22, 0.7),
    wood = mat(0x8a6a48, 0.9),
    L = PIER.to - PIER.from,
    mid = (PIER.from + PIER.to) / 2;
  box(group, 9, 9, L, PIER.x, PIER.y - 4.5, mid, stone);
  for (let z = PIER.from + 12; z < PIER.to; z += 16)
    for (const s of [-1, 1])
      box(group, 0.45, 0.7, 0.45, PIER.x + s * 4, PIER.y + 0.35, z, dark);
  col.addBox(PIER.x, mid, 9, L, 0, -6, PIER.y);
  // hull: a box that narrows to the bow
  const hull = (
    w: number,
    h: number,
    len: number,
    y: number,
    m: THREE.Material,
  ) => {
    const g = new THREE.BoxGeometry(w, h, len, 1, 1, 10),
      p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const f = p.getZ(i) / len + 0.5,
        k = f > 0.7 ? Math.sqrt(Math.max(0, 1 - ((f - 0.7) / 0.3) ** 2)) : 1;
      p.setX(i, p.getX(i) * Math.max(k, 0.04) * (p.getY(i) < 0 ? 0.86 : 1));
      if (f > 0.7 && p.getY(i) > 0) p.setY(i, p.getY(i) + (f - 0.7) * 5);
    }
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, m);
    o.position.y = y;
    o.castShadow = o.receiveShadow = true;
    boat.add(o);
  };
  hull(13, 2.4, 56, -0.6, red);
  hull(13, 4.2, 56, 2.6, white);
  hull(13.1, 0.7, 56.1, 3.3, orange);
  box(boat, 12, 0.2, 40, 0, 4.8, -6, wood);
  box(boat, 10.4, 3, 22, 0, 6.4, -14, white);
  box(boat, 10.5, 0.9, 20, 0, 6.8, -14, dark);
  box(boat, 9.4, 2.8, 14, 0, 9.3, -12, white);
  box(boat, 9.5, 1, 12, 0, 9.7, -12, dark);
  box(boat, 7.6, 2.4, 6, 0, 11.9, -8, white);
  box(boat, 7.7, 1.1, 5, 0, 12.2, -8, dark);
  box(boat, 2.6, 4.2, 3.6, 0, 12.9, -16, orange);
  box(boat, 2.7, 0.8, 3.7, 0, 15, -16, dark);
  box(boat, 0.25, 7, 0.25, 0, 16, -8, white);
  for (let z = -26; z < 14; z += 2)
    for (const s of [-1, 1]) box(boat, 0.08, 1.1, 0.08, s * 6.2, 5.4, z, white);
  for (const s of [-1, 1]) {
    box(boat, 0.08, 0.08, 40, s * 6.2, 5.95, -6, white);
    for (const z of [-20, -12]) box(boat, 1.2, 1, 4.4, s * 5.6, 8.6, z, orange);
  }
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = '#17242e';
  x.font = '700 46px sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('FORTY PARCELS', 256, 34);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const s of [-1, 1]) {
    const n = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 1.4),
      new THREE.MeshStandardMaterial({map, transparent: true}),
    );
    n.position.set(s * 6.62, 4.35, 6);
    n.rotation.y = (s * Math.PI) / 2;
    boat.add(n);
  }
  moor(boat);
  group.add(boat);
  return {group, boat};
}
