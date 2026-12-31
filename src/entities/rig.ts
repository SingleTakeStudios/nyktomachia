import * as THREE from 'three';
import type {Assets} from '../core/assets.ts';

const LOCOMOTION = new Set(['Walk', 'Jog', 'Run']);

/** Animated model: clip crossfades, one-shots and hit flash. Aliens use it directly; people use `Human`, which adds procedural poses. */
export class Rig {
  readonly root = new THREE.Group();
  readonly body: THREE.Group;
  protected mixer: THREE.AnimationMixer;
  protected bones: Record<string, THREE.Object3D> = {};
  protected oneShot = 0;
  protected currentName = '';
  private actions = new Map<string, THREE.AnimationAction>();
  private current: THREE.AnimationAction | null = null;
  private materials: THREE.MeshStandardMaterial[] = [];
  private flash = 0;

  constructor(
    assets: Assets,
    model: string,
    clips: THREE.AnimationClip[],
    scale = 1,
    tint?: (name: string, m: THREE.MeshStandardMaterial) => void,
  ) {
    this.body = assets.skinned(model);
    this.body.scale.multiplyScalar(scale);
    this.root.add(this.body);
    this.mixer = new THREE.AnimationMixer(this.body);
    this.body.traverse(o => {
      if (o.type === 'Bone' || o.children.length) this.bones[o.name] ??= o;
      if (o instanceof THREE.Mesh) {
        o.frustumCulled = false;
        const m = (o.material as THREE.MeshStandardMaterial).clone();
        tint?.(m.name, m);
        o.material = m;
        this.materials.push(m);
      }
    });
    for (const c of clips) this.actions.set(c.name, this.mixer.clipAction(c));
  }
  get clip() {
    return this.currentName;
  }
  has(name: string) {
    return this.actions.has(name);
  }

  play(name: string, fade = 0.18, speed = 1) {
    if (this.oneShot > 0) return;
    const a = this.actions.get(name);
    if (!a) return;
    a.timeScale = speed;
    if (this.currentName === name) return;
    const old = this.current,
      step =
        old && LOCOMOTION.has(name) && LOCOMOTION.has(this.currentName)
          ? old.time / old.getClip().duration
          : 0;
    a.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    a.enabled = true;
    a.time = step * a.getClip().duration; // keep the feet in step when walking turns into running
    if (old) old.crossFadeTo(a, fade, false);
    this.current = a;
    this.currentName = name;
  }
  /** Plays once; looping clips requested meanwhile are ignored until `hold` seconds have passed. */
  once(name: string, speed = 1, hold?: number) {
    const a = this.actions.get(name);
    if (!a) return;
    a.reset().setLoop(THREE.LoopOnce, 1).play();
    a.clampWhenFinished = true;
    a.timeScale = speed;
    if (this.current && this.current !== a)
      this.current.crossFadeTo(a, 0.1, false);
    this.current = a;
    this.currentName = name;
    this.oneShot = hold ?? a.getClip().duration / speed;
  }
  /** For bodies without a death movement: 0 is upright, 1 lies on its back, or on its side if it stands on many legs. */
  topple(k: number, girth: number, side = false) {
    const a = 1.5 * k * k;
    if (side) this.body.rotation.z = a * 1.15;
    else this.body.rotation.x = -a;
    this.body.position.y = girth * Math.sin(a);
    this.mixer.timeScale = 1 - 0.9 * k;
    for (const m of this.materials)
      m.emissiveIntensity =
        (m.userData.shine ??= m.emissiveIntensity) * (1 - k);
  }
  release() {
    this.oneShot = 0;
    this.currentName = '';
  }
  /** Opacity, for models whose materials were made transparent. */
  fade(o: number) {
    for (const m of this.materials)
      if (m.transparent) {
        m.opacity = o;
        m.depthWrite = o > 0.5;
      }
    this.body.traverse(x => {
      if (x instanceof THREE.Mesh) x.castShadow = o > 0.4;
    });
  }
  hitFlash() {
    this.flash = 1;
  }

  update(dt: number) {
    this.oneShot -= dt;
    this.mixer.update(dt);
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 7);
      for (const m of this.materials) {
        if (m.emissiveMap) {
          m.color
            .copy((m.userData.coat ??= m.color.clone()) as THREE.Color)
            .multiplyScalar(1 + this.flash * 1.6);
          continue;
        }
        const b = (m.userData.glow ??= m.emissive.clone()) as THREE.Color,
          f = this.flash * 0.3;
        m.emissive.setRGB(b.r + f, b.g + f * 0.45, b.b + f * 0.45);
      }
    }
  }
  dispose() {
    this.mixer.stopAllAction();
    this.root.removeFromParent();
    for (const m of this.materials) m.dispose();
  }
}
