import * as THREE from 'three';
import type { Assets } from '../core/assets.ts';
import { ALIENS } from './aliens.ts';
import { Rig } from './rig.ts';

/** One of those who did not want this war. Told from the others at a glance: a pale coat, and eyes as warm as a lamp in a window. */
export class Ally {
  readonly rig: Rig; readonly pos = new THREE.Vector3(); yaw = 0; clip: string = ALIENS.grunt.clips.idle;
  constructor(assets: Assets, scale = 1) { const s = ALIENS.grunt; this.rig = new Rig(assets, s.model, assets.animations(s.model), s.scale * scale, (n, m) => { if (/eye/i.test(n)) { m.color.set(0xffb347); m.emissive.set(0xffa030); m.emissiveIntensity = 3.2; } else { m.color.set(/second/i.test(n) ? 0x6d7f8a : 0xc9c2b4); m.emissiveIntensity = 0; } }); }
  place(x: number, y: number, z: number, yaw: number) { this.pos.set(x, y, z); this.yaw = yaw; this.update(0); return this; }
  update(dt: number) { this.rig.root.position.copy(this.pos); this.rig.root.rotation.y = this.yaw; this.rig.play(this.clip); this.rig.update(dt); }
}
