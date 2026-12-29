import * as THREE from 'three';
import { leafLight, wind, type Assets } from '../core/assets.ts';
import { ATHENS, CITY } from '../config.ts';
import { RealCity } from './realcity/city.ts';
import { horizon } from './realcity/horizon.ts';
import { City } from './city.ts';
import { CollisionWorld } from './collision.ts';
import { RUNWAY, SITES } from './layout.ts';
import { buildHarbour } from './ferry.ts';
import { Ocean } from './ocean.ts';
import { RoadNetwork } from './roads.ts';
import { Scatter, createGrass } from './scatter.ts';
import { Sky } from './sky.ts';
import { Terrain } from './terrain.ts';
import { sampleHeight, type WorldData } from './worldgen.ts';

export interface Quality { shadow: number; density: number; grass: number; pixelRatio: number; bloom: boolean; /** How far the buildings of a real city are drawn, and how far they have real balconies. */ city: number; balconies: number }
export const QUALITY: Record<'low' | 'medium' | 'high', Quality> = {
  low: { shadow: 1024, density: 0.5, grass: 0, pixelRatio: 0.75, bloom: false, city: 1500, balconies: 0 },
  medium: { shadow: 2048, density: 0.8, grass: 14000, pixelRatio: 1, bloom: true, city: 2600, balconies: 110 },
  high: { shadow: 3072, density: 1.1, grass: 34000, pixelRatio: 1.5, bloom: true, city: 4200, balconies: 170 },
};
const FOOTPRINT: Record<string, [number, number, number]> = { depot: [34, 20, 8], barn: [12, 18, 8], bunker: [16, 12, 4.4] };

/** Owns everything static: terrain, sea, sky, towns, vegetation, landmarks and their collision. */
export class World {
  readonly roads = new RoadNetwork();
  readonly collision: CollisionWorld;
  readonly terrain: Terrain; readonly sky: Sky; readonly ocean: Ocean; readonly city: City | RealCity; readonly scatter: Scatter;
  readonly data: WorldData; /** A flat floor in the air that replaces the ground inside its rectangle: the mothership's. */ deck: { x0: number; x1: number; z0: number; z1: number; y: number } | null = null;
  /** The harbour of Chora; the cities have none. */ readonly harbour: ReturnType<typeof buildHarbour> | null = null;
  private grass: ReturnType<typeof createGrass> | null = null;
  private light = new THREE.Color();

  constructor(scene: THREE.Scene, assets: Assets, data: WorldData, q: Quality) {
    this.data = data;
    this.collision = new CollisionWorld((x, z) => { const d = this.deck; return d && x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1 ? d.y : sampleHeight(data.height, x, z); }, (x, z) => sampleHeight(data.height, x, z));
    this.terrain = new Terrain(data); this.sky = new Sky(scene, q.shadow);
    this.ocean = new Ocean(this.terrain.heightTex, this.sky);
    this.city = data.city ? new RealCity(this.collision, data.city, q.city, q.balconies) : new City(this.collision);
    this.scatter = new Scatter(assets, data, this.collision, this.city.props, q.density);
    scene.add(this.terrain.group, this.ocean.mesh, this.city.group, this.scatter.group);
    if (q.grass) { this.grass = createGrass(this.terrain.heightTex, this.terrain.roadTex, q.grass, this.terrain.groundTex); scene.add(this.grass.mesh); }
    if (CITY) { this.ocean.mesh.visible = !ATHENS; scene.add(horizon((x, z) => this.height(x, z))); } else { this.harbour = buildHarbour(this.collision); scene.add(this.harbour.group, runway(this.height(RUNWAY.x, RUNWAY.z))); }
    for (const s of SITES) if (s.model) {
      const m = assets.model(s.model), y = this.height(s.x, s.z);
      m.position.set(s.x, y, s.z); m.rotation.y = s.yaw; scene.add(m);
      const f = FOOTPRINT[s.model];
      if (s.model === 'hangar') { for (const [x, z, w, d, h] of [[-10.6, 0, 1.2, 20, 5], [10.6, 0, 1.2, 20, 5], [0, -9.8, 21, 0.8, 8], [18, -4, 5.2, 5.2, 14]] as const) this.collision.addBox(s.x + x, s.z + z, w, d, 0, y - 1, y + h); continue; }
      if (f) this.collision.addBox(s.x, s.z, f[0], f[1], s.yaw, y - 3, y + f[2]);
      else if (s.model === 'observatory') { this.collision.addCircle(s.x, s.z, 13, y + 19); this.collision.addBox(s.x + 15, s.z - 4, 22, 12, 0, y - 3, y + 5); }
      else this.collision.addCircle(s.x, s.z, 4.6, y + 24);
    }
  }
  height(x: number, z: number) { return this.collision.height(x, z); }
  /** The place itself, or the nearest street when that is inside a building. */
  outdoors(x: number, z: number): [number, number] { if (!CITY || !this.collision.indoors(x, z)) return [x, z]; const r = this.roads.nearestPoint(x, z); return [r.x, r.z]; }

  /** Ground normal, written into `out`. */
  normal(x: number, z: number, out: THREE.Vector3) {
    const e = 1.2; return out.set(this.height(x - e, z) - this.height(x + e, z), 2 * e, this.height(x, z - e) - this.height(x, z + e)).normalize();
  }
  /** The grid goes down with the invasion: a few windows still have a generator. */
  blackout(on: boolean) { this.city.power.value = on ? 0.16 : 1; this.terrain.power.value = on ? 0.06 : 1; this.scatter.lamps(!on); }
  update(dt: number, cam: THREE.Vector3, focus: THREE.Vector3) {
    wind.value += dt; this.sky.update(dt, focus);
    this.terrain.update(cam); this.ocean.update(dt, cam, this.sky); this.scatter.update(cam); if (this.city instanceof RealCity) this.city.update(cam);
    this.city.night.value = this.terrain.night.value = this.sky.night;
    this.light.copy(this.sky.sun.color).multiplyScalar(this.sky.sun.intensity * 0.22 * Math.max(this.sky.sunDir.y + 0.25, 0.2)).add(new THREE.Color().copy(this.sky.hemi.color).multiplyScalar(this.sky.hemi.intensity * 0.3));
    leafLight.value.copy(this.light); this.grass?.update(dt, cam, this.light);
  }
  /** Cheap per-frame version for moving cutscene cameras. */
  prewarmAt(p: THREE.Vector3) { this.terrain.update(p, 6); this.scatter.update(p); if (this.city instanceof RealCity) this.city.update(p); }
  /** Builds everything needed around a point right now (after teleports and before the first frame). */
  prewarm(p: THREE.Vector3) { for (let i = 0; i < 12; i++) if (this.terrain.update(p, 200) === 0) break; this.scatter.update(p, true); if (this.city instanceof RealCity) this.city.update(p, true); }
}
/** The painted airstrip: threshold bars, numbers, centre line, touchdown marks and edge lights. */
function runway(y: number): THREE.Object3D {
  const L = RUNWAY.half * 2, W = RUNWAY.width * 2, c = document.createElement('canvas'), x = c.getContext('2d')!, k = 3; c.width = L * k; c.height = W * k + 0; x.fillStyle = '#3b3d40'; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '20,20,22' : '120,118,112'},.12)`; x.fillRect(Math.random() * c.width, Math.random() * c.height, 2 + Math.random() * 22, 1 + Math.random() * 3); }
  x.fillStyle = 'rgba(15,15,17,.35)'; for (const e of [90, L - 170]) for (const z of [W / 2 - 4, W / 2 + 2]) x.fillRect(e * k, z * k, 90 * k, 2 * k); x.fillStyle = '#e8e6de'; x.fillRect(0, k, c.width, 0.6 * k); x.fillRect(0, (W - 1.6) * k, c.width, 0.6 * k);
  for (let i = 60; i < L - 70; i += 34) x.fillRect(i * k, (W / 2 - 0.4) * k, 20 * k, 0.8 * k); for (const e of [8, L - 32]) for (let i = 0; i < 10; i++) x.fillRect(e * k, (3 + i * 2.9 + (i > 4 ? 1 : 0)) * k, 24 * k, 1.7 * k); for (const e of [120, L - 150]) for (const z of [W / 2 - 8, W / 2 + 5.5]) x.fillRect(e * k, z * k, 30 * k, 2.5 * k);
  x.font = `700 ${12 * k}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [e, n, r] of [[46, '09', 1], [L - 46, '27', -1]] as const) { x.save(); x.translate(e * k, (W / 2) * k); x.rotate((r * Math.PI) / 2); x.fillText(n, 0, 0); x.restore(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(L, W).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.set(RUNWAY.x, y + 0.07, RUNWAY.z); m.receiveShadow = true;
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.3) }), 2 * Math.floor(L / 30)), at = new THREE.Matrix4(); for (let i = 0; i < lamps.count; i++) lamps.setMatrixAt(i, at.makeTranslation(-RUNWAY.half + 15 + Math.floor(i / 2) * 30, 0.15, (i % 2 ? 1 : -1) * (RUNWAY.width + 0.8))); m.add(lamps); return m;
}
