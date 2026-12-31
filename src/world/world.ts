import {QualityLevel} from '../core/enums.ts';
import * as THREE from 'three';
import {leafLight, wind, type Assets} from '../core/assets.ts';
import {rampHeight} from './shanghai/layout.ts';
import {
  CITY,
  DUBAI,
  ISTANBUL,
  MOSCOW,
  RIO,
  MUMBAI,
  SHANGHAI,
  SNOWY,
  ANTARCTICA,
  THEIRS,
} from '../config.ts';
import {RealCity} from './realcity/city.ts';
import {horizon} from './realcity/horizon.ts';
import {cityMap} from './realcity/map.ts';
import {City} from './city.ts';
import {CloudLayer} from './clouds.ts';
import {CollisionWorld} from './collision.ts';
import {airstrip} from './airstrip.ts';
import {SITES} from './layout.ts';
import {buildHarbour} from './ferry.ts';
import {Ocean} from './ocean.ts';
import {RoadNetwork} from './roads.ts';
import {Scatter, createGrass} from './scatter.ts';
import {Boats} from './boats.ts';
import {clutter} from './clutter.ts';
import {Sky} from './sky.ts';
import {Snowfall, frost} from './snow.ts';
import {Terrain} from './terrain.ts';
import {bridges, spanHeight} from './realcity/spans.ts';
import {bridgeHeight} from './istanbul/bridges.ts';
import {Lamps} from './istanbul/lamps.ts';
import {GreatClock} from './moscow/clock.ts';
import {monument} from './monuments.ts';
import {ropeway} from './rio/ropeway.ts';
import {Rainfall} from './mumbai/rain.ts';
import {Mist} from './mist.ts';
import {sampleHeight, type WorldData} from './worldgen.ts';

export interface Quality {
  shadow: number;
  density: number;
  grass: number;
  pixelRatio: number;
  bloom: boolean;
  /** How far the buildings of a real city are drawn, and how far they have real balconies. */ city: number;
  balconies: number;
}
export const QUALITY: Record<QualityLevel, Quality> = {
  low: {
    shadow: 1024,
    density: 0.5,
    grass: 0,
    pixelRatio: 0.75,
    bloom: false,
    city: 1500,
    balconies: 0,
  },
  medium: {
    shadow: 2048,
    density: 0.8,
    grass: 14000,
    pixelRatio: 1,
    bloom: true,
    city: 2600,
    balconies: 110,
  },
  high: {
    shadow: 3072,
    density: 1.1,
    grass: 34000,
    pixelRatio: 1.5,
    bloom: true,
    city: 4200,
    balconies: 170,
  },
};
const FOOTPRINT: Record<string, [number, number, number]> = {
  depot: [34.2, 20, 7.4],
  barn: [12, 18, 8],
  bunker: [9.6, 16.4, 4.6],
};

/** Owns everything static: terrain, sea, sky, towns, vegetation, landmarks and their collision. */
export class World {
  readonly roads = new RoadNetwork();
  readonly collision: CollisionWorld;
  readonly terrain: Terrain;
  readonly sky: Sky;
  readonly ocean: Ocean;
  readonly city: City | RealCity;
  readonly scatter: Scatter;
  readonly data: WorldData;
  /** A flat floor in the air that replaces the ground inside its rectangle: the mothership's. */ deck: {
    x0: number;
    x1: number;
    z0: number;
    z1: number;
    y: number;
  } | null = null;
  /** The harbour of Chora; the cities have none. */
  readonly harbour: ReturnType<typeof buildHarbour> | null = null;
  private grass: ReturnType<typeof createGrass> | null = null;
  /** Only in Istanbul and Dubai. */
  readonly mist = ISTANBUL || DUBAI ? new Mist() : null;
  readonly lamps: Lamps | null = null;
  /** Only in Moscow. */
  readonly clock: GreatClock | null = null;
  /** Only in Serres and Moscow. */
  readonly snow: Snowfall | null = null;
  /** Only in Mumbai. */
  readonly rain: Rainfall | null = null;
  private readonly clouds: CloudLayer;
  private readonly boats: Boats | null = null;
  private light = new THREE.Color();
  /** The light that flakes and leaves catch. */ get glow() {
    return this.light;
  }

  constructor(scene: THREE.Scene, assets: Assets, data: WorldData, q: Quality) {
    this.data = data;
    const raised = CITY && bridges().length > 0;
    this.collision = new CollisionWorld(
      (x, z) => {
        const d = this.deck;
        if (d && x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) return d.y;
        const h = sampleHeight(data.height, x, z);
        return ISTANBUL
          ? Math.max(h, bridgeHeight(x, z))
          : SHANGHAI
            ? Math.max(h, rampHeight(x, z))
            : raised
              ? Math.max(h, spanHeight(x, z))
              : h;
      },
      (x, z) => sampleHeight(data.height, x, z),
    );
    this.terrain = new Terrain(data);
    this.sky = new Sky(scene, q.shadow);
    this.clouds = new CloudLayer(this.sky);
    scene.add(this.clouds.mesh);
    this.ocean = new Ocean(this.terrain.heightTex, this.sky);
    this.city = data.city
      ? new RealCity(this.collision, data.city, q.city, q.balconies)
      : new City(this.collision);
    if (CITY)
      this.roads.shut(
        (x, z) =>
          !!this.collision.resolve({x, y: this.height(x, z) + 0.5, z}, 0.9, 1),
      );
    this.city.props.push(
      ...clutter(this.roads, this.collision, this.city.props),
    );
    this.scatter = new Scatter(
      assets,
      data,
      this.collision,
      this.city.props,
      q.density,
    );
    scene.add(
      this.terrain.group,
      this.ocean.mesh,
      this.city.group,
      this.scatter.group,
    );
    if (q.grass) {
      this.grass = createGrass(
        this.terrain.heightTex,
        this.terrain.roadTex,
        q.grass,
        this.terrain.groundTex,
      );
      scene.add(this.grass.mesh);
    }
    if (CITY) {
      this.ocean.mesh.visible = !!cityMap().shore;
      const far = horizon((x, z) => this.height(x, z));
      this.land.push(far);
      scene.add(far);
    } else {
      this.harbour = buildHarbour(this.collision);
      scene.add(this.harbour.group);
    }
    const strip = airstrip((x, z) => this.height(x, z));
    this.land.push(strip);
    scene.add(strip);
    this.land.push(this.terrain.group, this.city.group, this.scatter.group);
    if (!ANTARCTICA && !THEIRS) {
      this.boats = new Boats(assets, this.collision);
      scene.add(this.boats.group);
      this.land.push(this.boats.group);
    }
    if (ISTANBUL) {
      this.lamps = new Lamps(this.collision);
      scene.add(this.lamps.group);
    }
    if (MOSCOW) {
      this.clock = new GreatClock(this.collision, assets);
      scene.add(this.clock.group);
    }
    if (RIO) scene.add(ropeway(assets, this.collision));
    const tower = monument(assets, this.collision);
    if (tower) {
      scene.add(tower);
      this.land.push(tower);
    }
    if (MUMBAI) {
      this.rain = new Rainfall(q.density);
      scene.add(this.rain.lines);
    }
    if (SNOWY) {
      this.snow = new Snowfall(q.density);
      scene.add(this.snow.points);
    }
    for (const s of SITES)
      if (s.model) {
        const m = assets.model(s.model),
          y = this.height(s.x, s.z);
        m.position.set(s.x, y, s.z);
        m.rotation.y = s.yaw;
        scene.add(m);
        this.land.push(m);
        const f = FOOTPRINT[s.model];
        if (s.model === 'hangar') {
          for (const [x, z, w, d, h] of [
            [-11.4, 0, 0.8, 21, 7],
            [11.4, 0, 0.8, 21, 7],
            [0, -10.2, 23, 0.8, 9],
            [12.5, 10.2, 4.4, 0.8, 7],
            [18, -4, 5.2, 5.2, 14],
          ] as const)
            this.collision.addBox(
              s.x + x * Math.cos(s.yaw) + z * Math.sin(s.yaw),
              s.z - x * Math.sin(s.yaw) + z * Math.cos(s.yaw),
              w,
              d,
              s.yaw,
              y - 1,
              y + h,
            );
          continue;
        }
        if (f)
          this.collision.addBox(s.x, s.z, f[0], f[1], s.yaw, y - 3, y + f[2]);
        else if (s.model === 'observatory') {
          this.collision.addCircle(s.x, s.z, 11.4, y + 24);
          this.collision.addBox(s.x + 17, s.z - 4, 18, 12, 0, y - 3, y + 5);
        } else this.collision.addCircle(s.x, s.z, 4.6, y + 24);
      }
  }
  private land: THREE.Object3D[] = [];
  /** Takes the whole place out of sight, for the battle in space. */
  show(on: boolean) {
    for (const o of this.land) o.visible = on;
    this.ocean.mesh.visible = on && (!CITY || !!cityMap().shore);
    if (this.grass) this.grass.mesh.visible = on;
  }
  height(x: number, z: number) {
    return this.collision.height(x, z);
  }
  /** What lies under something in the air: a jet flies below a high bridge, not on it. */
  below(x: number, z: number, y: number) {
    const h = this.collision.height(x, z);
    return y < h - 5 ? Math.max(this.collision.ground(x, z), 0) : h;
  }
  /** The place itself, or the nearest street when that is inside a building. */
  outdoors(x: number, z: number): [number, number] {
    if (!CITY || !this.collision.indoors(x, z)) return [x, z];
    const r = this.roads.nearestPoint(x, z);
    return [r.x, r.z];
  }

  /** Ground normal, written into `out`. */
  normal(x: number, z: number, out: THREE.Vector3) {
    const e = 1.2;
    return out
      .set(
        this.height(x - e, z) - this.height(x + e, z),
        2 * e,
        this.height(x, z - e) - this.height(x, z + e),
      )
      .normalize();
  }
  /** The grid goes down with the invasion: a few windows still have a generator. */
  blackout(on: boolean) {
    this.city.power.value = on ? 0.16 : 1;
    this.terrain.power.value = on ? 0.06 : 1;
    this.scatter.lamps(!on);
  }
  update(dt: number, cam: THREE.Vector3, focus: THREE.Vector3) {
    wind.value += dt;
    this.sky.altitude = this.sky.space ? 0 : cam.y;
    this.sky.update(dt, focus);
    this.clouds.update(cam, !this.sky.space && !this.sky.indoors);
    this.terrain.update(cam);
    this.ocean.update(dt, cam, this.sky, this.collision.sea);
    this.scatter.update(cam);
    this.boats?.update(dt, cam);
    if (this.city instanceof RealCity) this.city.update(cam);
    this.city.night.value = this.terrain.night.value = this.sky.night;
    this.light
      .copy(this.sky.sun.color)
      .multiplyScalar(
        this.sky.sun.intensity * 0.22 * Math.max(this.sky.sunDir.y + 0.25, 0.2),
      )
      .add(
        new THREE.Color()
          .copy(this.sky.hemi.color)
          .multiplyScalar(this.sky.hemi.intensity * 0.3),
      );
    this.mist?.update(dt, ISTANBUL && !!this.deck);
    this.lamps?.update(dt);
    this.clock?.update(dt);
    this.rain?.update(dt, cam, this.light, !!this.deck);
    leafLight.value.copy(this.light);
    this.grass?.update(dt, cam, this.light);
    if (this.snow) {
      this.snow.update(dt, cam, this.light, !!this.deck);
      if (this.grass) this.grass.mesh.visible = frost.value < 0.4;
    }
  }
  /** Cheap per-frame version for moving cutscene cameras. */
  prewarmAt(p: THREE.Vector3) {
    this.terrain.update(p, 6);
    this.scatter.update(p);
    if (this.city instanceof RealCity) this.city.update(p);
  }
  /** Builds everything needed around a point right now (after teleports and before the first frame). */
  prewarm(p: THREE.Vector3) {
    for (let i = 0; i < 12; i++) if (this.terrain.update(p, 200) === 0) break;
    this.scatter.update(p, true);
    if (this.city instanceof RealCity) this.city.update(p, true);
  }
}
