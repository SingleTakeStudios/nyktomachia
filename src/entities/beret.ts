import * as THREE from 'three';

let parts: {cloth: THREE.Mesh; badge: THREE.Mesh} | null = null;
const make = () => {
  const soft = new THREE.SphereGeometry(0.119, 28, 14, 0, Math.PI * 2, 0, 1.95),
    p = soft.getAttribute('position');
  // flat on top, tight at the band, and pulled down over the right ear
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      over = Math.max(0, -x / 0.119);
    p.setXYZ(i, x * (1 + over * 0.2), y * 0.57 - over * over * 0.05, z);
  }
  soft.computeVertexNormals();
  const cloth = new THREE.Mesh(
      soft,
      new THREE.MeshStandardMaterial({
        color: 0x3f8fdb,
        roughness: 0.95,
        side: THREE.DoubleSide,
      }),
    ),
    badge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.006, 16).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: 0xd9b650,
        roughness: 0.35,
        metalness: 0.8,
      }),
    );
  cloth.castShadow = true;
  badge.position.set(0.04, 0.02, 0.108);
  return {cloth, badge};
};
/** The blue beret of the UN army, for someone who has just been put together and still stands straight. */
export function beret(root: THREE.Object3D, head: THREE.Object3D) {
  parts ??= make();
  const hat = new THREE.Group();
  hat.add(parts.cloth.clone(), parts.badge.clone());
  root.updateWorldMatrix(true, true);
  const q = new THREE.Quaternion(),
    s = new THREE.Vector3(),
    at = new THREE.Vector3();
  head.matrixWorld.decompose(at, q, s);
  const up = root.getWorldQuaternion(new THREE.Quaternion());
  at.add(new THREE.Vector3(0, 0.162, 0.008).applyQuaternion(up));
  hat.position.copy(head.worldToLocal(at));
  hat.quaternion
    .copy(q.invert().multiply(up))
    .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, 0, 0)));
  hat.scale.setScalar(1 / s.x);
  head.add(hat);
}
