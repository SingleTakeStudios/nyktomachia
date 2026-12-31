import * as THREE from 'three';

import type {LaserTier} from './lasers.ts';

/** The name the lasers go by on a jet. */
export const PODS = 'Lasers';
const SHELL = new THREE.CylinderGeometry(0.17, 0.2, 2.6, 14).rotateX(
    Math.PI / 2,
  ),
  CORE = new THREE.SphereGeometry(0.15, 14, 10),
  PYLON = new THREE.BoxGeometry(0.08, 0.36, 0.9),
  STEEL = new THREE.MeshStandardMaterial({
    color: 0x3a4148,
    metalness: 0.7,
    roughness: 0.4,
  });
/** Two lasers made from the hearts of alien towers, where the beams leave the wings. */
export function laserPods(tier: LaserTier): THREE.Group {
  const g = new THREE.Group(),
    glow = new THREE.MeshBasicMaterial({
      color: new THREE.Color(...tier.color).multiplyScalar(0.8),
    });
  g.name = PODS;
  g.userData.tier = tier;
  for (const x of [-3.4, 3.4]) {
    const shell = new THREE.Mesh(SHELL, STEEL),
      core = new THREE.Mesh(CORE, glow),
      pylon = new THREE.Mesh(PYLON, STEEL);
    shell.position.set(x, 0.7, -0.4);
    core.position.set(x, 0.7, 0.92);
    pylon.position.set(x, 0.98, -0.6);
    g.add(shell, core, pylon);
  }
  return g;
}
