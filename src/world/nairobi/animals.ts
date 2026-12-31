import {AnimalKind} from '../../core/enums.ts';
import * as THREE from 'three';
import type {Assets} from '../../core/assets.ts';
import {Rig} from '../../entities/rig.ts';

/** One kind of animal: how fast it walks and runs, how wide it is, how hard it hits and how much room it takes in a row. `size` scales the model, `pace` is how fast its feet move in its own walk and run, and `eyes` says where the eyes are and how big. */
interface Spec {
  walk: number;
  run: number;
  r: number;
  hit: number;
  gap: number;
  size: number;
  pace: readonly [number, number];
  head: RegExp;
  eyes: readonly [number, number, number, number];
}
export const SPECS: Record<AnimalKind, Spec> = {
  elephant: {
    walk: 1.7,
    run: 9.5,
    r: 1.3,
    hit: 34,
    gap: 4.6,
    size: 1.9,
    pace: [1.5, 7],
    head: /^DEF-head/,
    eyes: [0.42, 2.7, 2.2, 0.06],
  },
  zebra: {
    walk: 1.5,
    run: 13,
    r: 0.6,
    hit: 12,
    gap: 2.3,
    size: 1,
    pace: [1.2, 7.1],
    head: /^Head$/,
    eyes: [0.105, 1.465, 1.04, 0.028],
  },
  giraffe: {
    walk: 1.8,
    run: 11,
    r: 0.9,
    hit: 24,
    gap: 3.8,
    size: 1,
    pace: [1.35, 5.7],
    head: /^neck_C1/,
    eyes: [0.27, 4.85, 2.25, 0.065],
  },
  lion: {
    walk: 1.4,
    run: 13,
    r: 0.6,
    hit: 22,
    gap: 2.4,
    size: 1,
    pace: [1.1, 6.6],
    head: /^head/,
    eyes: [0.1, 1.245, 1.06, 0.035],
  },
  rhino: {
    walk: 1.5,
    run: 11.5,
    r: 1,
    hit: 30,
    gap: 3.4,
    size: 1,
    pace: [0.5, 1.6],
    head: /^head/,
    eyes: [0.28, 0.88, 1.24, 0.04],
  },
};
const HELD = new THREE.Color(2.6, 0.7, 3.6),
  EYE = new THREE.SphereGeometry(1, 10, 8),
  GLOW = new THREE.MeshBasicMaterial({color: HELD});

/** An animal on its own skeleton. Whoever is held by the ship has eyes that shine. */
export class Animal {
  readonly rig: Rig;
  private readonly spec: Spec;
  private readonly eyes: THREE.Mesh[] = [];
  constructor(assets: Assets, kind: AnimalKind, vary = 1) {
    const s = (this.spec = SPECS[kind]),
      rig = (this.rig = new Rig(
        assets,
        kind,
        assets.animations(kind),
        s.size * vary,
      ));
    rig.root.updateMatrixWorld(true);
    let head: THREE.Object3D | null = null;
    rig.body.traverse(o => {
      if (s.head.test(o.name)) head ??= o;
    });
    const [x, y, z, r] = s.eyes;
    for (const q of [-1, 1]) {
      const o = new THREE.Mesh(EYE, GLOW);
      o.scale.setScalar(r * vary);
      o.position.set(q * x * vary, y * vary, z * vary);
      rig.root.add(o);
      o.updateMatrixWorld(true);
      (head as THREE.Object3D | null)?.attach(o);
      this.eyes.push(o);
    }
    rig.play('Idle');
  }
  set held(on: boolean) {
    for (const e of this.eyes) e.visible = on;
  }
  /** Feet that follow the speed it really has. Whoever has no movement for something uses its walk, slower or faster. */
  move(speed: number, dt: number, rest = 'Idle') {
    const {rig, spec: s} = this,
      run = speed > s.walk * 1.8,
      want = run
        ? 'Run'
        : speed > 0.15
          ? 'Walk'
          : rig.has(rest)
            ? rest
            : 'Idle',
      clip = rig.has(want) ? want : 'Walk';
    rig.play(
      clip,
      0.3,
      run
        ? speed / s.pace[1]
        : want === 'Walk'
          ? speed / s.pace[0]
          : clip === want
            ? 1
            : 0,
    );
    rig.update(dt);
  }
}
