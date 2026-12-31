import * as THREE from 'three';
import type {Assets} from '../core/assets.ts';
import {REGION} from '../config.ts';
import {RegionId} from '../core/enums.ts';
import type {CollisionWorld} from './collision.ts';
import {BEN} from './london/landmarks.ts';
import {EIFFEL} from './paris/landmarks.ts';

/** Towers that stand once in the world, from models made by tools/blender/landmarks.py. What one walks into is in the landmarks of their city. */
const MONUMENTS: Partial<
  Record<
    RegionId,
    {model: string; at: readonly [x: number, z: number, yaw: number]}
  >
> = {
  [RegionId.Paris]: {model: 'eiffel', at: EIFFEL},
  [RegionId.London]: {model: 'bigben', at: BEN},
};
/** The monument of this place, if it has one. */
export function monument(
  assets: Assets,
  col: CollisionWorld,
): THREE.Group | null {
  const it = MONUMENTS[REGION];
  if (!it) return null;
  const [x, z, yaw] = it.at,
    m = assets.model(it.model);
  m.position.set(x, col.ground(x, z), z);
  m.rotation.y = -yaw;
  m.updateMatrixWorld(true);
  return m;
}
