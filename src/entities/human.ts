import {Grasp, HandPlace, WeaponId} from '../core/enums.ts';
import * as THREE from 'three';
import type {Assets} from '../core/assets.ts';
import {gunModel} from '../combat/gunParts.ts';
import type {GunHold, WeaponSpec} from '../combat/weapons.ts';
import {clamp, damp, smoothstep} from '../core/math.ts';
import {RELOADS, between, lift, track} from './reload.ts';
import {Rig} from './rig.ts';

export interface GunVisual {
  object: THREE.Object3D;
  hold: GunHold;
  id: WeaponId;
}
/** A weapon model turned so its barrel points along +Z, ready for `setGun`. */
export function gunVisual(assets: Assets, spec: WeaponSpec): GunVisual {
  return {object: gunModel(assets, spec), hold: spec.hold, id: spec.id};
}
type Side = 'L' | 'R';
type V3 = THREE.Vector3;
type Q4 = THREE.Quaternion;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  X = v3(1, 0, 0),
  Y = v3(0, 1, 0),
  Z = v3(0, 0, 1),
  SIDES: readonly Side[] = ['L', 'R'];

/**
 * Orientation whose axes are (fingers, palm, across): where the fingers point, which way the palm faces, and their cross product.
 * Describing hands this way means no code ever needs to know how a bone's own axes happen to lie.
 */
function handFrame(fingers: V3, palm: V3): Q4 {
  const f = fingers.clone().normalize(),
    p = palm.clone().addScaledVector(f, -palm.dot(f)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(f, p, f.clone().cross(p)),
  );
}
/** Hand orientations in gun space: +Z barrel, +Y up, +X the shooter's left. */
const GRIP = handFrame(v3(0.1, -0.3, 1), v3(1, 0, 0)); // right hand around the pistol grip
const CRADLE = handFrame(v3(-0.62, 0.3, 0.72), v3(0.1, 1, 0)); // left hand under the handguard
const CUP = handFrame(v3(-0.3, -0.32, 0.9), v3(-1, 0, -0.15)); // left hand wrapped over the right on a pistol
/** Left hand while reloading: what it holds from below, from above, or from the side, and reaching into a pouch on the hip (body space). */
const GRASP: Record<Grasp, Q4> = {
    under: handFrame(v3(-0.55, 0.45, 0.6), v3(-0.35, 1, 0)),
    over: handFrame(v3(-0.9, -0.1, 0.4), v3(-0.1, -1, 0)),
    side: handFrame(v3(-0.1, 0.1, 1), v3(-1, 0.1, 0)),
  },
  POUCH = handFrame(v3(-0.15, -1, 0.25), v3(-1, 0.1, -0.1));
const PALM: Record<Side, V3> = {R: v3(0.085, 0.035, 0), L: v3(0.085, 0.035, 0)}; // wrist to palm centre, in hand-frame axes

const h0 = [0, 0, 0] as const;
const FIST = [0.95, 1.25, 0.75],
  TRIGGER = [0.35, 0.75, 0.5],
  THUMB = [0.3, 0.4, 0.35],
  RELAXED = [0.22, 0.3, 0.2];
interface Finger {
  bone: THREE.Object3D;
  rest: Q4;
  axis: V3;
  digit: number;
  joint: number;
}

/** A person. Motion-captured clips supply the body; this class layers weapon handling, seats, parcels, gaze and blinking on top. */
/** Older people: `grey~` in front of a model's name turns the hair silver. */
const grey = (name: string, m: THREE.MeshStandardMaterial) => {
  if (name === 'Clothes') return;
  const hair = name === 'Hair';
  m.customProgramCacheKey = () => `grey-${name}`; // most of the hair is painted on the head: whatever is dark there, but for the eyes
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>\nfloat lum = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.96, .97, 1.) * (lum * 1.6 + .2), ${hair ? '1.' : 'smoothstep(.075, .03, lum)'});`,
    );
  };
};
/** How loud the voice that is being heard is right now, set by the game. Without sound the mouth moves by itself. */
export const lips: {level: () => number | null} = {level: () => null};
export class Human extends Rig {
  aimPitch = 0;
  aiming = 0;
  seated: 'car' | 'bike' | null = null;
  carrying = false;
  /** Direction of travel relative to facing, so the legs can run sideways while the chest stays on target. */
  legYaw = 0;
  gaze = 0;
  /** Half the width of whatever is being carried. */ load = 0.22;
  reload = -1;
  speaking = false;
  private gun: GunVisual | null = null;
  private clean = new Map<THREE.Object3D, Q4>();
  private toHand = {} as Record<Side, Q4>;
  private fingers: Record<Side, Finger[]> = {L: [], R: []};
  private kick = 0;
  private blink = 1 + Math.random() * 3;
  private lids: {bone: THREE.Object3D; y: V3}[] = [];
  private t = Math.random() * 10;
  private gazeNow = 0;
  private lip = 0;
  private legNow = 0;

  constructor(assets: Assets, model: string, sex: 'm' | 'f', scale = 1) {
    const base = model.replace('grey~', '');
    super(
      assets,
      base,
      assets.humanClips(base, sex),
      scale,
      base === model ? undefined : grey,
    );
    this.root.updateMatrixWorld(true);
    for (const s of SIDES) {
      const w = this.bones[`Wrist${s}`]!,
        at = (n: string) => this.local(this.bones[n]!),
        wrist = at(`Wrist${s}`),
        f = at(`Finger${s}20`).sub(wrist).normalize(),
        across = at(`Finger${s}10`).sub(at(`Finger${s}40`));
      const palm =
        s === 'L' ? f.clone().cross(across) : across.clone().cross(f); // palms face the thighs when the arms hang
      const frame = handFrame(f, palm);
      this.toHand[s] = this.turn(w).invert().multiply(frame);
      const p = v3(0, 1, 0).applyQuaternion(frame),
        curl = f.clone().cross(p);
      for (let digit = 0; digit < 5; digit++)
        for (let joint = 0; joint < 3; joint++) {
          const bone = this.bones[`Finger${s}${digit}${joint}`];
          if (!bone) continue;
          const next = this.bones[`Finger${s}${digit}${joint + 1}`],
            own =
              digit === 0 && next
                ? this.local(next)
                    .sub(this.local(bone))
                    .normalize()
                    .cross(
                      p
                        .clone()
                        .addScaledVector(across.clone().normalize(), -0.6),
                    )
                    .normalize()
                : curl;
          this.fingers[s].push({
            bone,
            rest: bone.quaternion.clone(),
            axis: own
              .clone()
              .applyQuaternion(this.turn(bone).invert())
              .normalize(),
            digit,
            joint,
          });
        }
    }
    for (const s of SIDES) {
      const b = this.bones[`Foot${s}`];
      if (b) this.feet[s].rest = this.local(b).y;
    }
    for (const n of ['LidTopL', 'LidTopR']) {
      const b = this.bones[n];
      if (b) this.lids.push({bone: b, y: b.position.clone()});
    }
  }

  // ---------- weapon ----------
  /** Called whenever a foot comes down, with how hard: 0 strolling, 1 sprinting. */
  footfall: ((force: number) => void) | null = null;
  private feet: Record<Side, {rest: number; up: boolean}> = {
    L: {rest: 0, up: false},
    R: {rest: 0, up: false},
  };
  /** Called with the name of a sound at each step of a reload. */
  cue: ((sound: string) => void) | null = null;
  private was = -1;
  private parts: Partial<Record<'item' | 'slide' | 'drum', THREE.Object3D>> =
    {};
  private loose: {mesh: THREE.Object3D; vel: V3; spin: number; life: number}[] =
    [];
  setGun(g: GunVisual | null) {
    if (this.gun) this.root.remove(this.gun.object);
    this.gun = g;
    this.was = -1;
    this.parts = {};
    if (g) {
      for (const n of ['item', 'slide', 'drum'] as const)
        this.parts[n] = g.object.getObjectByName(n);
      this.settle();
      g.object.rotation.order = 'YXZ';
      this.root.add(g.object);
    }
  }
  showGun(v: boolean) {
    if (this.gun) this.gun.object.visible = v;
  }
  recoil(v = 1) {
    this.kick = Math.min(1.4, this.kick + v);
  }
  muzzle(out: V3) {
    if (!this.gun)
      return out.copy(this.root.position).setY(this.root.position.y + 1.3);
    const m = this.gun.hold.muzzle;
    return this.gun.object.localToWorld(out.set(m[0], m[1], m[2]));
  }

  // ---------- character-space helpers (metres, +Z forward, +X left) ----------
  private local(b: THREE.Object3D): V3 {
    return this.root.worldToLocal(b.getWorldPosition(v3()));
  }
  private turn(b: THREE.Object3D): Q4 {
    return this.root
      .getWorldQuaternion(new THREE.Quaternion())
      .invert()
      .multiply(b.getWorldQuaternion(new THREE.Quaternion()));
  }
  private keep(b: THREE.Object3D) {
    if (!this.clean.has(b)) this.clean.set(b, b.quaternion.clone());
  }
  /** Applies a character-space rotation on top of whatever the bone is doing. */
  private spin(b: THREE.Object3D, r: Q4) {
    this.keep(b);
    const p = this.turn(b.parent!);
    b.quaternion.premultiply(p.clone().invert().multiply(r).multiply(p));
    b.updateMatrixWorld(true);
  }
  private bend(name: string, axis: V3, angle: number) {
    const b = this.bones[name];
    if (b && Math.abs(angle) > 1e-4)
      this.spin(b, new THREE.Quaternion().setFromAxisAngle(axis, angle));
  }

  /** Two-bone IK plus hand orientation. Half of any wrist twist goes to the forearm, as it does in a real arm. */
  private place(s: Side, target: V3, hand: Q4, weight: number, pole: V3) {
    const up = this.bones[`UpperArm${s}`]!,
      low = this.bones[`LowerArm${s}`]!,
      wr = this.bones[`Wrist${s}`]!;
    const from = this.local(wr),
      q0 = this.turn(wr),
      goal = from.clone().lerp(target, weight),
      q1 = q0
        .clone()
        .slerp(hand.clone().multiply(this.toHand[s].clone().invert()), weight);
    const sh = this.local(up),
      el = this.local(low),
      a = sh.distanceTo(el),
      b = el.distanceTo(from),
      dir = goal.clone().sub(sh),
      d = clamp(dir.length(), Math.abs(a - b) + 0.01, (a + b) * 0.998);
    dir.normalize();
    const along = (a * a - b * b + d * d) / (2 * d),
      off = Math.sqrt(Math.max(0, a * a - along * along)),
      natural = el.clone().sub(sh),
      hint = natural
        .addScaledVector(dir, -natural.dot(dir))
        .normalize()
        .lerp(
          pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(),
          weight,
        )
        .normalize();
    const elbow = sh
        .clone()
        .addScaledVector(dir, along)
        .addScaledVector(hint, off),
      end = sh.clone().addScaledVector(dir, d),
      arc = (p: V3, q: V3) =>
        new THREE.Quaternion().setFromUnitVectors(p.normalize(), q.normalize());
    this.spin(up, arc(el.clone().sub(sh), elbow.clone().sub(sh)));
    const e2 = this.local(low);
    this.spin(low, arc(this.local(wr).sub(e2), end.clone().sub(e2)));
    const axis = end.clone().sub(elbow).normalize(),
      need = q1.clone().multiply(this.turn(wr).invert()),
      twist =
        2 *
        Math.atan2(need.x * axis.x + need.y * axis.y + need.z * axis.z, need.w),
      wrapped = Math.atan2(Math.sin(twist), Math.cos(twist));
    this.spin(
      low,
      new THREE.Quaternion().setFromAxisAngle(
        axis,
        clamp(wrapped, -2.4, 2.4) * 0.5,
      ),
    );
    this.spin(wr, q1.multiply(this.turn(wr).invert()));
  }
  /** Puts the palm on a point. */
  private palmAt(s: Side, point: V3, hand: Q4, weight: number, pole: V3) {
    this.place(
      s,
      point.clone().sub(PALM[s].clone().applyQuaternion(hand)),
      hand,
      weight,
      pole,
    );
  }
  private curl(s: Side, shape: number[], weight: number, trigger = false) {
    const q = new THREE.Quaternion();
    for (const f of this.fingers[s]) {
      const c =
        f.digit === 0 ? THUMB : trigger && f.digit === 1 ? TRIGGER : shape;
      this.keep(f.bone);
      f.bone.quaternion.slerp(
        q.setFromAxisAngle(f.axis, c[f.joint]!).premultiply(f.rest),
        weight,
      );
    }
  }

  // ---------- layers ----------
  private legs(dt: number) {
    const d = this.legYaw - this.legNow;
    this.legNow +=
      Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-10 * dt));
    if (Math.abs(this.legNow) > 0.01) {
      this.bend('Hips', Y, this.legNow);
      this.bend('Torso', Y, -this.legNow * 0.5);
      this.bend('Chest', Y, -this.legNow * 0.5);
    }
  }
  /** Watches the ankles: a foot that was lifted and is back at its resting height has just been put down. */
  private tread() {
    const force = this.seated
      ? undefined
      : ({Walk: 0.15, Jog: 0.55, Run: 1} as Record<string, number>)[
          this.currentName
        ];
    for (const s of SIDES) {
      const f = this.feet[s],
        b = this.bones[`Foot${s}`];
      if (!b) continue;
      if (force === undefined) {
        f.up = false;
        continue;
      }
      const y = this.local(b).y - f.rest;
      if (y > 0.05) f.up = true;
      else if (f.up && y < 0.026) {
        f.up = false;
        this.footfall?.(force);
      }
    }
  }
  private seat() {
    const bike = this.seated === 'bike',
      hips = this.bones.Hips!;
    hips.updateMatrixWorld(true);
    if (!bike) return;
    this.bend('Hips', X, 0.3);
    this.bend('Head', X, -0.3);
    for (const s of SIDES) {
      const k = s === 'L' ? 1 : -1;
      this.bend(`UpperLeg${s}`, X, -1.5);
      this.bend(`UpperLeg${s}`, Y, k * 0.3);
      this.bend(`LowerLeg${s}`, X, 1.55);
      this.bend(`Foot${s}`, X, -0.1);
    }
  }
  /** Rests the hands on something fixed in character space: handlebars, a parcel, the rider in front. */
  private rest(
    x: number,
    y: number,
    z: number,
    fingers: V3,
    palm: V3,
    grip: number[],
    weight: number,
  ) {
    for (const s of SIDES) {
      const k = s === 'L' ? 1 : -1;
      this.palmAt(
        s,
        v3(x * k, y, z),
        handFrame(
          v3(fingers.x * k, fingers.y, fingers.z),
          v3(palm.x * k, palm.y, palm.z),
        ),
        weight,
        v3(k * 0.6, -1, -0.2),
      );
      this.curl(s, grip, weight);
    }
  }
  /** In free fall: how much of the pose is a head-first dive, lying flat on the wind, and hanging in the harness. */
  readonly aloft = {dive: 0, spread: 0, hang: 0};
  /** Fixes something, placed in character space, to the back. */
  strap(o: THREE.Object3D) {
    this.root.add(o);
    this.root.updateMatrixWorld(true);
    this.bones.Chest!.attach(o);
  }
  private soar() {
    const {dive, spread, hang} = this.aloft,
      sum = dive + spread + hang;
    if (sum < 0.02) return;
    const d = dive / sum,
      f = spread / sum,
      h = hang / sum,
      w = Math.min(1, sum),
      wind = 1 - h,
      X3 = (a: number, b: number, c: number) => a * d + b * f + c * h;
    this.bend('Torso', X, X3(0.05, -0.18, 0.05) * w);
    this.bend('Chest', X, X3(0.02, -0.16, 0) * w);
    this.bend('Neck', X, X3(-0.25, -0.25, 0.1) * w);
    this.bend('Head', X, X3(-0.4, -0.3, 0.15) * w);
    for (const s of SIDES) {
      const k = s === 'L' ? 1 : -1,
        n = Math.sin(this.t * 23 + k) * 0.025 * wind,
        m = Math.sin(this.t * 17 + k * 2) * 0.05 * wind;
      this.bend(`UpperLeg${s}`, Z, k * X3(0.05, 0.3, 0.08) * w);
      this.bend(`UpperLeg${s}`, X, (X3(0.12, 0.2, -0.3) + m) * w);
      this.bend(`LowerLeg${s}`, X, (X3(0.18, 0.85, 0.45) + m) * w);
      this.bend(`Foot${s}`, X, X3(0.6, 0.5, 0.35) * w);
      const hand = v3(
          k * X3(0.36, 0.66, 0.25),
          X3(0.88, 1.62, 1.88) + n,
          X3(-0.3, -0.04, 0.08) + n,
        ),
        out = v3(k * X3(0.2, 0.75, 0.05), X3(-1, 0.65, 1), X3(-0.35, 0.05, 0)),
        palm = v3(-k * X3(1, 0, 0.1), 0, X3(0, 1, 1));
      this.palmAt(
        s,
        hand,
        handFrame(out.normalize(), palm.normalize()),
        w,
        v3(k * X3(1, 0.7, 1), X3(-0.2, -0.3, -0.3), X3(-0.6, -0.4, 0.1)),
      );
      this.curl(s, h > 0.5 ? FIST : RELAXED, w);
    }
  }
  handrest: 'bars' | 'waist' = 'bars';
  /** Someone leaning out of a car has their legs inside it, where the solid bodywork cannot show them. */
  hideLegs(on: boolean) {
    for (const s of SIDES)
      this.bones[`UpperLeg${s}`]?.scale.setScalar(on ? 0.001 : 1);
  }
  /** Moves a first-person camera from the eyes to just above and left of the raised gun, so it never hides the crosshair. */
  sightline(cam: V3, yaw: number, pitch: number) {
    if (!this.gun?.object.visible) return;
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      g = this.gun.object.localToWorld(v3(...this.gun.hold.grip)),
      f = v3(s * Math.cos(pitch), Math.sin(pitch), c * Math.cos(pitch)),
      up = v3(-s * Math.sin(pitch), Math.cos(pitch), -c * Math.sin(pitch));
    cam.lerp(
      g
        .addScaledVector(f, -0.36)
        .addScaledVector(up, 0.2)
        .add(v3(c * 0.13, 0, -s * 0.13)),
      smoothstep(0, 1, this.aiming) * (1 - lift(this.reload)),
    );
  }
  /** Where this person's eyes are, in world space. */
  get head(): THREE.Object3D | undefined {
    return this.bones.Head;
  }
  eyes(out: V3) {
    const h = this.bones.Head!;
    h.getWorldPosition(out);
    return out.add(
      v3(0, 0.1, 0.13).applyQuaternion(
        this.root.getWorldQuaternion(new THREE.Quaternion()),
      ),
    );
  }

  private weapon(g: GunVisual, dt: number) {
    const h = g.hold,
      o = g.object,
      a = smoothstep(0, 1, this.aiming),
      long = h.kind === 'long',
      pitch = -this.aimPitch,
      chest = this.bones.Chest!;
    this.kick = damp(this.kick, 0, 14, dt);
    // Bladed stance: right shoulder back behind a long gun, squarer for a pistol. The head stays on target.
    const blade = (long ? -0.5 : -0.15) * a;
    this.bend('Torso', Y, blade * 0.5);
    this.bend('Chest', Y, blade * 0.5);
    this.bend('Neck', Y, -blade * 0.5);
    this.bend('Head', Y, -blade * 0.5);
    this.bend('Torso', X, pitch * a * 0.35 + 0.06 * a);
    this.bend('Chest', X, pitch * a * 0.35);
    this.bend('Head', X, pitch * a * 0.25 - 0.04 * a);
    if (long) this.bend('Head', v3(0, 0, 1), 0.12 * a);
    const grip = v3(...h.grip),
      sh = this.local(this.bones.UpperArmR!),
      shL = this.local(this.bones.UpperArmL!),
      mid = sh.clone().add(shL).multiplyScalar(0.5),
      re = lift(this.reload),
      plan = RELOADS[g.id];
    const aimQ = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(pitch - this.kick * 0.05, 0, 0, 'YXZ'),
      ),
      aimP = v3();
    if (long) {
      // stock into the shoulder pocket, just inside the joint
      const pocket = sh
        .clone()
        .lerp(mid, 0.3)
        .add(v3(0, 0.035, 0.075));
      aimP.copy(pocket).sub(v3(0, h.butt[0], h.butt[1]).applyQuaternion(aimQ));
    } else
      aimP
        .copy(mid)
        .add(v3(-0.045, 0.1, 0.47).applyAxisAngle(X, pitch))
        .sub(grip.clone().applyQuaternion(aimQ));
    aimP.add(v3(0, 0, -0.035 * this.kick).applyQuaternion(aimQ));

    const readyQ = new THREE.Quaternion(),
      readyP = v3();
    if (long) {
      // low ready: muzzle down and to the left, following the chest as it moves
      const c = this.local(chest);
      readyQ.setFromEuler(new THREE.Euler(0.62, 0.95, 0, 'YXZ'));
      readyP
        .copy(c)
        .add(v3(-0.15, -0.24, 0.24))
        .sub(grip.clone().applyQuaternion(readyQ));
    } else {
      // a pistol simply hangs in the right hand
      const hand = this.turn(this.bones.WristR!).multiply(this.toHand.R);
      readyQ.copy(hand).multiply(GRIP.clone().invert());
      readyP
        .copy(this.local(this.bones.WristR!))
        .add(PALM.R.clone().applyQuaternion(hand))
        .sub(grip.clone().applyQuaternion(readyQ));
    }
    o.quaternion.copy(readyQ).slerp(aimQ, a);
    o.position.copy(readyP).lerp(aimP, a);
    if (re > 0) {
      // the gun comes up in front of the chest, turned so the left hand can work on it
      const workQ = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(
            plan.tilt[0] + pitch * a * 0.4,
            plan.tilt[1],
            plan.tilt[2],
            'YXZ',
          ),
        ),
        workP = mid
          .clone()
          .add(v3(...plan.hold))
          .sub(grip.clone().applyQuaternion(workQ));
      o.quaternion.slerp(workQ, re);
      o.position.lerp(workP, re);
      this.bend('Neck', X, 0.12 * re);
      this.bend('Head', X, 0.2 * re);
      this.bend('Head', Y, 0.12 * re);
    }
    o.updateMatrix();

    const at = (p: readonly [number, number, number]) =>
        v3(...p).applyMatrix4(o.matrix),
      q = (f: Q4) => o.quaternion.clone().multiply(f),
      left = long ? 1 : Math.max(a, re);
    this.palmAt(
      'R',
      at(h.grip),
      q(GRIP),
      long ? 1 : Math.max(a, re),
      v3(-0.75, -1, -0.1),
    );
    this.curl('R', FIST, 1, true);
    if (left > 0.02) {
      const w = left * (this.carrying ? 0 : 1),
        hand = at(h.fore),
        turn = q(long ? CRADLE : CUP);
      if (this.reload >= 0) this.work(g, hand, turn, at, q);
      this.palmAt(
        'L',
        hand,
        turn,
        w,
        v3(0.55 + 0.75 * re, -1 + 0.2 * re, -0.1 * re),
      );
      this.curl('L', long ? [0.55, 0.8, 0.5] : FIST, w);
    }
  }

  /** One moment of a reload: moves the left hand from the handguard to where it has to be, and the gun's parts with it. */
  private work(
    g: GunVisual,
    hand: V3,
    turn: Q4,
    at: (p: readonly [number, number, number]) => V3,
    q: (f: Q4) => Q4,
  ) {
    const plan = RELOADS[g.id],
      t = clamp(this.reload, 0, 1),
      [from, to, k] = between(plan, t),
      {item, slide, drum} = this.parts,
      pull = plan.slide ? track(plan.slide, t) * plan.travel! : 0,
      port = v3(...plan.port),
      bolt = plan.bolt ?? h0;
    if (slide) slide.position.z = -pull;
    if (drum) drum.rotation.z = track(plan.drum!, t) * (Math.PI / 3);
    const hip = this.local(this.bones.Hips!).add(v3(0.2, 0.03, 0.1)),
      fore =
        g.hold.kind === 'long' && slide
          ? at([g.hold.fore[0], g.hold.fore[1], g.hold.fore[2] - pull])
          : hand.clone(),
      rest = turn.clone();
    const spot = (p: HandPlace): [V3, Q4] =>
      p === HandPlace.Fore
        ? [fore, rest]
        : p === HandPlace.Belt
          ? [hip, POUCH]
          : p === HandPlace.Port
            ? [at(plan.port), q(GRASP[plan.grasp])]
            : p === HandPlace.Out
              ? [
                  at([
                    plan.port[0] + plan.out[0],
                    plan.port[1] + plan.out[1],
                    plan.port[2] + plan.out[2],
                  ]),
                  q(GRASP[plan.grasp]),
                ]
              : [
                  at([
                    bolt[0],
                    bolt[1],
                    bolt[2] -
                      (p === HandPlace.Pulled ? (plan.travel ?? 0.07) : 0),
                  ]),
                  q(GRASP.over),
                ];
    const [a, qa] = spot(from),
      [b, qb] = spot(to);
    hand.copy(a).lerp(b, k);
    turn.copy(qa).slerp(qb, k);
    if (item) {
      const held = plan.held.some(([x, y]) => t >= x && t < y);
      item.visible =
        held || (!!plan.empty && (t < plan.empty[0] || t >= plan.empty[1]));
      item.position.set(0, 0, 0);
      if (held)
        item.position
          .copy(hand)
          .applyMatrix4(g.object.matrix.clone().invert())
          .sub(port);
    }
    if (this.was < 0 && t > 0.5) this.was = t; // joined halfway: nothing that already happened is replayed
    for (const [x, sound] of plan.cues)
      if (this.was < x && t >= x) this.cue?.(sound);
    if (
      plan.drop !== undefined &&
      this.was < plan.drop &&
      t >= plan.drop &&
      item
    )
      this.shed(item);
    this.was = t;
  }
  /** Everything back where it belongs, also when a reload is cut short. */
  private settle() {
    const {item, slide, drum} = this.parts;
    this.was = -1;
    if (item) {
      item.position.set(0, 0, 0);
      item.visible = !!this.gun && !!RELOADS[this.gun.id].empty;
    }
    if (slide) slide.position.z = 0;
    if (drum) drum.rotation.z = 0;
  }
  /** Lets the old magazine fall to the ground. */
  private shed(item: THREE.Object3D) {
    const world = this.root.parent;
    if (!world) return;
    this.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(item),
      c = box.getCenter(v3()),
      mesh = new THREE.Group(),
      m = item.clone(true);
    m.visible = true;
    item.matrixWorld.decompose(m.position, m.quaternion, m.scale);
    m.position.sub(c);
    mesh.position.copy(c);
    mesh.add(m);
    world.add(mesh);
    this.loose.push({
      mesh,
      vel: v3(0.4, -0.3, 0.2).applyQuaternion(this.root.quaternion),
      spin: 4 + Math.random() * 4,
      life: 6,
    });
  }
  private fall(dt: number) {
    for (let i = this.loose.length - 1; i >= 0; i--) {
      const l = this.loose[i]!,
        floor = this.root.position.y + 0.016;
      if ((l.life -= dt) < 0) {
        l.mesh.removeFromParent();
        this.loose.splice(i, 1);
        continue;
      }
      if (l.mesh.position.y <= floor && l.vel.y <= 0) continue;
      l.vel.y -= 9.8 * dt;
      l.mesh.position.addScaledVector(l.vel, dt);
      l.mesh.rotation.x += l.spin * dt;
      if (l.mesh.position.y <= floor) {
        l.mesh.position.y = floor;
        l.mesh.rotation.set(0, l.spin, Math.PI / 2);
        l.vel.set(0, 0, 0);
      }
    }
  }
  override dispose() {
    for (const l of this.loose) l.mesh.removeFromParent();
    this.loose.length = 0;
    super.dispose();
  }

  private face(dt: number) {
    this.t += dt;
    this.gazeNow = damp(
      this.gazeNow,
      clamp(this.gaze, -1, 1) * (1 - this.aiming),
      5,
      dt,
    );
    if (Math.abs(this.gazeNow) > 0.01) {
      this.bend('Neck', Y, this.gazeNow * 0.4);
      this.bend('Head', Y, this.gazeNow * 0.6);
    }
    if ((this.blink -= dt) < -0.16) this.blink = 1.8 + Math.random() * 3.6;
    const shut = this.blink < 0 ? Math.sin((-this.blink / 0.16) * Math.PI) : 0;
    for (const l of this.lids) {
      l.bone.position.copy(l.y);
      if (shut > 0) {
        const p = l.bone.parent!,
          down = v3(0, -0.0115 * shut, 0)
            .applyQuaternion(
              this.root.getWorldQuaternion(new THREE.Quaternion()),
            )
            .applyQuaternion(
              p.getWorldQuaternion(new THREE.Quaternion()).invert(),
            );
        l.bone.position.add(down);
      }
    }
    const loud = this.speaking
      ? (lips.level() ??
        0.35 +
          0.35 * Math.sin(this.t * 17) * Math.sin(this.t * 6.1) +
          0.2 * Math.sin(this.t * 29))
      : 0;
    this.lip = damp(this.lip, Math.max(0, loud), 28, dt);
    if (this.lip > 0.01) this.bend('Jaw', X, this.lip * 0.44);
  }

  override update(dt: number) {
    // The mixer skips bones whose animated value did not change, so last frame's procedural bends must be undone first.
    for (const [b, q] of this.clean) b.quaternion.copy(q);
    this.clean.clear();
    super.update(dt);
    this.root.updateMatrixWorld(true);
    this.legs(dt);
    if (this.footfall) this.tread();
    if (this.seated) this.seat();
    this.soar();
    const armed =
        this.gun?.object.visible && (this.oneShot <= 0 || this.aiming > 0.3),
      free = 1 - this.aiming;
    if (this.carrying && free > 0.05)
      this.rest(
        this.load + 0.012,
        0.99,
        0.42,
        v3(-0.05, -0.35, 1),
        v3(-1, 0.12, 0),
        RELAXED,
        free,
      );
    else if (this.seated === 'bike' && free > 0.05) {
      if (this.handrest === 'bars')
        this.rest(
          0.23,
          1.12,
          0.38,
          v3(-0.35, -0.35, 1),
          v3(0, -1, -0.3),
          FIST,
          free,
        );
      else
        this.rest(
          0.17,
          0.98,
          0.4,
          v3(-0.5, -0.1, 1),
          v3(-1, 0, -0.3),
          RELAXED,
          free,
        );
    }
    if (this.was >= 0 && (this.reload < 0 || !armed)) this.settle();
    if (this.loose.length) this.fall(dt);
    if (armed) this.weapon(this.gun!, dt);
    else if (this.gun?.object.visible) this.follow(this.gun);
    this.face(dt);
  }
  /** During rolls and throws the gun just stays in the right hand. */
  private follow(g: GunVisual) {
    const hand = this.turn(this.bones.WristR!).multiply(this.toHand.R),
      o = g.object;
    o.quaternion.copy(hand).multiply(GRIP.clone().invert());
    o.position
      .copy(this.local(this.bones.WristR!))
      .add(PALM.R.clone().applyQuaternion(hand))
      .sub(v3(...g.hold.grip).applyQuaternion(o.quaternion));
    this.curl('R', FIST, 1, true);
  }
}
