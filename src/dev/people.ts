import {WeaponId} from '../core/enums.ts';
// Dev-only character studio (dev-people.html): inspects poses, grips and faces up close. Not part of the production build.
import * as THREE from 'three';
import {WEAPONS} from '../combat/weapons.ts';
import {Assets} from '../core/assets.ts';
import {Human, gunVisual} from '../entities/human.ts';
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.05, 100),
  gl = new THREE.WebGLRenderer({
    canvas: document.querySelector('canvas')!,
    antialias: true,
    preserveDrawingBuffer: true,
  });
gl.setSize(innerWidth, innerHeight);
gl.shadowMap.enabled = true;
gl.toneMapping = THREE.ACESFilmicToneMapping;
scene.background = new THREE.Color(0x9fb4c4);
const sun = new THREE.DirectionalLight(0xfff0dd, 3);
sun.position.set(3, 5, 4);
sun.castShadow = true;
sun.shadow.normalBias = 0.03;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun, new THREE.HemisphereLight(0xcfe4ff, 0x8a7a66, 1.6));
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({color: 0x9a948a}),
);
floor.receiveShadow = true;
scene.add(floor);
const assets = new Assets();
await assets.load(() => {});
let people: Human[] = [];
export interface Setup {
  model: string;
  clip?: string;
  gun?: WeaponId;
  aim?: number;
  pitch?: number;
  x?: number;
  yaw?: number;
  carry?: boolean;
  seated?: 'car' | 'bike';
  leg?: number;
  time?: number;
  reload?: number;
  rest?: 'bars' | 'waist';
  once?: string;
}
const setup = (list: Setup[]) => {
  for (const p of people) p.dispose();
  people = [];
  for (const s of list) {
    const h = new Human(assets, s.model, s.model.endsWith('_f') ? 'f' : 'm');
    h.root.position.x = s.x ?? 0;
    h.root.rotation.y = s.yaw ?? 0;
    scene.add(h.root);
    if (s.gun) h.setGun(gunVisual(assets, WEAPONS[s.gun]));
    h.aiming = s.aim ?? 0;
    h.aimPitch = s.pitch ?? 0;
    h.carrying = !!s.carry;
    h.seated = s.seated ?? null;
    h.legYaw = s.leg ?? 0;
    h.reload = s.reload ?? -1;
    h.handrest = s.rest ?? 'bars';
    if (s.carry) {
      const b = assets.model('parcel');
      b.position.set(0, 0.92, 0.42);
      b.scale.setScalar(0.7);
      h.load =
        new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3()).x / 2;
      h.root.add(b);
    }
    if (s.once) h.once(s.once, 1, 99);
    else h.play(s.clip ?? 'Idle', 0);
    for (let t = 0; t < (s.time ?? 1); t += 1 / 60) h.update(1 / 60);
    people.push(h);
  }
};
const view = (
  x: number,
  y: number,
  z: number,
  tx: number,
  ty: number,
  tz: number,
  fov = 30,
) => {
  cam.fov = fov;
  cam.updateProjectionMatrix();
  cam.position.set(x, y, z);
  cam.lookAt(tx, ty, tz);
  gl.render(scene, cam);
};
const gun = (id: WeaponId) => {
  for (const p of people) p.dispose();
  people = [];
  scene.getObjectByName('gun')?.removeFromParent();
  const w = WEAPONS[id],
    o = new THREE.Group(),
    m = assets.model(w.model);
  o.name = 'gun';
  m.scale.multiplyScalar(w.scale);
  m.rotation.y = w.turn;
  o.add(m);
  o.position.y = 1;
  const dot = (p: readonly number[], c: number) => {
    const d = new THREE.Mesh(
      new THREE.SphereGeometry(0.008),
      new THREE.MeshBasicMaterial({color: c, depthTest: false}),
    );
    d.renderOrder = 9;
    d.position.set(p[0]!, p[1]!, p[2]!);
    o.add(d);
  };
  dot(w.hold.grip, 0xff0000);
  dot(w.hold.fore, 0x00ff00);
  dot(w.hold.muzzle, 0x0000ff);
  dot([0, ...w.hold.butt], 0xffff00);
  dot(w.hold.mag, 0xff00ff);
  for (let i = -5; i <= 8; i++) {
    const t = new THREE.Mesh(
      new THREE.BoxGeometry(0.001, i ? 0.02 : 0.05, 0.002),
      new THREE.MeshBasicMaterial({color: 0}),
    );
    t.position.set(0, -0.22, i / 10);
    o.add(t);
  }
  scene.add(o);
};
Object.assign(window, {
  setup,
  view,
  gun,
  clear: () => scene.getObjectByName('gun')?.removeFromParent(),
  people: () => people,
  ready: true,
});
