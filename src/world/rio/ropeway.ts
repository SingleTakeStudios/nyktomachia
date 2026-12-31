import * as THREE from 'three';
import type {Assets} from '../../core/assets.ts';
import type {CollisionWorld} from '../collision.ts';
import {STATIONS} from './landmarks.ts';

const ROPE = new THREE.MeshStandardMaterial({color: 0x20242a, roughness: 0.6});
/** The cable car to the Sugarloaf: from the beach to the first hill, and from there to the top. */
export function ropeway(assets: Assets, col: CollisionWorld): THREE.Group {
  const g = new THREE.Group(),
    ends = STATIONS.map(
      ([x, z]) => new THREE.Vector3(x, col.ground(x, z) + 11.5, z),
    );
  span(g, assets, ends[0]!, ends[1]!, 14);
  span(g, assets, ends[1]!, ends[2]!, 30);
  return g;
}
/** Two ropes that sag, and a cabin hanging from each. */
function span(
  g: THREE.Group,
  assets: Assets,
  a: THREE.Vector3,
  b: THREE.Vector3,
  sag: number,
) {
  const d = new THREE.Vector3().subVectors(b, a),
    side = new THREE.Vector3(-d.z, 0, d.x).normalize();
  for (const s of [-1, 1]) {
    const at = (t: number) =>
      a
        .clone()
        .addScaledVector(d, t)
        .addScaledVector(side, s * 3)
        .setY(a.y + d.y * t - sag * 4 * t * (1 - t));
    g.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            Array.from({length: 21}, (_, i) => at(i / 20)),
          ),
          60,
          0.12,
          5,
        ),
        ROPE,
      ),
    );
    const car = assets.model('gondola');
    car.position.copy(at(s > 0 ? 0.42 : 0.62));
    car.rotation.y = Math.atan2(d.x, d.z);
    g.add(car);
  }
}
