import {WeaponId} from '../core/enums.ts';
import * as THREE from 'three';
import type {Assets} from '../core/assets.ts';
import type {WeaponSpec} from './weapons.ts';

type Test = (name: string, x: number, y: number, z: number) => boolean;
/** Which triangles of a gun move on their own, by where all three corners lie in gun space (+Z barrel, +Y up). */
const CUTS: Partial<Record<WeaponId, Record<string, Test>>> = {
  pistol: {item: n => n === 'Magazine', slide: n => n === 'Slide'},
  rifle: {item: n => n === 'Magazine'},
  shotgun: {
    slide: (_, x, y, z) =>
      z > 0.21 && z < 0.41 && y < 0.05 && Math.hypot(x, y - 0.033) < 0.04,
  },
  launcher: {
    drum: (n, _x, y, z) =>
      n === 'Barrel' || n === 'Sight' || (z > 0.27 && y > 0.07),
  },
  arc: {item: n => n === 'Cell'},
};
/** Where a turning part has its hinge. The barrel of the launcher swings out to the left to be loaded. */
const HINGE: Partial<Record<WeaponId, readonly [number, number, number]>> = {
  launcher: [0.03, 0.05, 0],
};
const metal = (color: number, roughness = 0.5) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness: 0.5});
const round = (
  r: number,
  l: number,
  body: number,
  tip: number,
  tipL: number,
) => {
  const o = new THREE.Group(),
    a = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, l, 12).rotateX(Math.PI / 2),
      metal(body, 0.7),
    ),
    b = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.72, r * 1.03, tipL, 12).rotateX(
        Math.PI / 2,
      ),
      metal(tip, 0.35),
    );
  b.position.z = l / 2;
  o.add(a, b);
  return o;
};
/** Things the models do not have: a shell, a grenade round. */
const MADE: Partial<Record<WeaponId, () => THREE.Object3D>> = {
  shotgun: () => {
    const o = round(0.0095, 0.05, 0xb3261e, 0xd2a13a, 0.016);
    o.position.set(0, 0.03, 0.04);
    return o;
  },
  launcher: () => {
    const o = round(0.021, 0.075, 0x5a6b3a, 0xd9a441, 0.035);
    o.position.set(0.066, 0.069, 0.045);
    return o;
  },
};

/** Takes the triangles that pass out of a mesh and returns them as their own mesh, in gun space. */
function cut(mesh: THREE.Mesh, test: Test): THREE.Mesh | null {
  const g = mesh.geometry,
    pos = g.attributes.position!,
    n = g.index?.count ?? pos.count,
    v = new THREE.Vector3(),
    stay: number[] = [],
    go: number[] = [];
  for (let i = 0; i < n; i += 3) {
    const t = [0, 1, 2].map(k => (g.index ? g.index.getX(i + k) : i + k));
    (t.every(k => {
      v.fromBufferAttribute(pos, k).applyMatrix4(mesh.matrixWorld);
      return test(mesh.name, v.x, v.y, v.z);
    })
      ? go
      : stay
    ).push(...t);
  }
  if (!go.length) return null;
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    if (name.startsWith('skin')) continue;
    const f = new Float32Array(go.length * a.itemSize);
    go.forEach((k, i) => {
      for (let c = 0; c < a.itemSize; c++)
        f[i * a.itemSize + c] = a.getComponent(k, c);
    });
    out.setAttribute(name, new THREE.BufferAttribute(f, a.itemSize));
  }
  out.applyMatrix4(mesh.matrixWorld);
  const left = g.clone();
  left.setIndex(stay);
  mesh.geometry = left;
  mesh.visible = stay.length > 0;
  const m = new THREE.Mesh(out, mesh.material);
  m.castShadow = mesh.castShadow;
  return m;
}
const built = new Map<string, THREE.Group>();
/** A weapon with its barrel along +Z. Moving parts are children named `item` (what goes in when reloading), `slide` and `drum`. */
export function gunModel(assets: Assets, spec: WeaponSpec): THREE.Group {
  let o = built.get(spec.id);
  if (!o) {
    o = new THREE.Group();
    const m = assets.model(spec.model);
    m.scale.multiplyScalar(spec.scale);
    m.rotation.y = spec.turn;
    o.add(m);
    o.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    m.traverse(c => {
      if (c instanceof THREE.Mesh) meshes.push(c);
    });
    for (const [name, test] of Object.entries(CUTS[spec.id] ?? {})) {
      const p = new THREE.Group();
      p.name = name;
      const h = name === 'drum' ? HINGE[spec.id] : undefined;
      if (h) p.position.set(...h);
      for (const c of meshes) {
        const q = cut(c, test);
        if (!q) continue;
        if (h) q.geometry.translate(-h[0], -h[1], -h[2]);
        p.add(q);
      }
      o.add(p);
    }
    const made = MADE[spec.id]?.();
    if (made) {
      const p = new THREE.Group();
      p.name = 'item';
      p.add(made);
      o.add(p);
    }
    built.set(spec.id, o);
  }
  return o.clone(true);
}
