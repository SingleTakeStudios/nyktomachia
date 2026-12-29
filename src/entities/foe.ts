import type { Vector3 } from 'three';
import type { Human } from './human.ts';
import type { Vehicle } from './vehicles.ts';

/** Anyone the aliens will attack: the couple, soldiers and armed islanders. */
export interface Foe { readonly pos: Vector3; readonly vel: Vector3; readonly vehicle: Vehicle | null; readonly down: boolean; eye(out?: Vector3): Vector3; hurt(amount: number): void }
/** Anyone who can fire a weapon. */
export interface Shooter { readonly rig: Human; readonly aiming: boolean; readonly vehicle: Vehicle | null }
/** Who gets the credit for damage. */
export type Source = 'player' | 'partner' | 'ally' | 'none';
