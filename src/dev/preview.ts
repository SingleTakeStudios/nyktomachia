// Dev-only scenic preview (dev-world.html). Not part of the production build.
import * as THREE from 'three';
import {Assets} from '../core/assets.ts';
import {Renderer} from '../core/renderer.ts';
import {RoadNetwork} from '../world/roads.ts';
import {World, QUALITY} from '../world/world.ts';
import {generateWorld} from '../world/worldgen.ts';
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(62, 1, 0.3, 11000),
  assets = new Assets();
const r = new Renderer(
  document.querySelector('canvas')!,
  scene,
  cam,
  QUALITY.high,
);
await assets.load(() => {});
const w = new World(
  scene,
  assets,
  generateWorld(new RoadNetwork()),
  QUALITY.high,
);
w.sky.running = false;
const view = (
  x: number,
  up: number,
  z: number,
  tx: number,
  ty: number,
  tz: number,
  hour: number,
  inv = 0,
) => {
  cam.position.set(x, w.height(x, z) + up, z);
  cam.lookAt(tx, w.height(tx, tz) + ty, tz);
  w.sky.hour = hour;
  w.sky.invasion = w.sky.invasionTarget = inv;
  w.prewarm(cam.position);
  w.update(0.016, cam.position, new THREE.Vector3(x, w.height(x, z), z));
  r.render();
  const t = performance.now();
  for (let i = 0; i < 10; i++) r.render();
  r.gl.getContext().finish();
  return {ms: (performance.now() - t) / 10, calls: r.gl.info.render.calls};
};
const line = (names: string[], x: number, z: number, gap: number) =>
  names.forEach((n, i) => {
    const m = assets.skinned(n);
    m.position.set(x + i * gap, w.height(x + i * gap, z), z);
    scene.add(m);
  });
const info = (n: string) => {
  const m = assets.skinned(n);
  m.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(m, true),
    f = (v: THREE.Vector3) => v.toArray().map(x => +x.toFixed(2));
  const nodes: string[] = [];
  m.traverse(o => {
    if (/wheel|hand|wrist|palm|magazine/i.test(o.name))
      nodes.push(o.name + ':' + f(o.getWorldPosition(new THREE.Vector3())));
  });
  return `${n} min ${f(b.min)} max ${f(b.max)} | ${nodes.slice(0, 6).join(' ')} | ${assets
    .animations(n)
    .map(a => a.name + ' ' + a.duration.toFixed(2))
    .join(', ')}`;
};
Object.assign(window, {info, view, line, ready: true, w});
