import * as THREE from 'three';
import type {Assets} from '../core/assets.ts';
import {CITIES} from '../world/cities.ts';
import {
  sunCoreFrag,
  sunHaloVert,
  sunHaloFrag,
  sunShellVert,
  sunShellFrag,
  cityGlowVert,
  cityGlowFrag,
  earthFrag,
  atmosphereFrag,
  sunCoreVert,
  earthVert,
} from '../shaders/index.ts';

const R = 100; // Earth's radius in scene units
/** Longitude and latitude covered by the detailed texture. Must match tools/textures/earth.py. */
const AEGEAN = {lon: [6, 44], lat: [25, 49]} as const;
/** Where Thalassini would be: open water between Naxos and Ikaria. */
export const THALASSINI = {lat: 37.35, lon: 25.75};
/** How large a ship is drawn over a city, in shares of the model. The cities in the north of Greece are so close together that their ships would lie on top of each other. */
const SHIP = 0.05,
  HULL = 45;
export function shipSize(city: string) {
  const me = CITIES.find(c => c[0] === city)!;
  let room = SHIP * HULL;
  if (city !== 'Athens')
    for (const [name, lat, lon] of CITIES) {
      if (name === city) continue;
      const d = onEarth(lat, lon).distanceTo(onEarth(me[1], me[2])) * R;
      room = Math.min(
        room,
        name === 'Athens' ? d * 0.95 - SHIP * HULL : d * 0.46,
      );
    }
  return room / HULL;
}
/** Unit vector from the Earth's centre to a place on its surface. */
export function onEarth(lat: number, lon: number, out = new THREE.Vector3()) {
  const a = ((lon + 180) / 180) * Math.PI,
    b = (lat / 180) * Math.PI;
  return out.set(
    -Math.cos(a) * Math.cos(b),
    Math.sin(b),
    Math.sin(a) * Math.cos(b),
  );
}

/** The sun and the shell of mirrors that closes round it. `k` is how much is built. */
class CagedSun {
  readonly group = new THREE.Group();
  readonly at = new THREE.Vector3(0, 0, 2600);
  private u = {k: {value: 0}, time: {value: 0}};
  constructor() {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(100, 64, 40),
      new THREE.ShaderMaterial({
        uniforms: this.u,
        vertexShader: sunCoreVert,
        fragmentShader: sunCoreFrag,
      }),
    );
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: sunHaloVert,
        fragmentShader: sunHaloFrag,
      }),
    );
    const g = new THREE.IcosahedronGeometry(136, 10),
      p = g.attributes.position!,
      n = p.count,
      mid = new Float32Array(n * 3),
      seed = new Float32Array(n),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3(); // every triangle is a plate of its own
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1);
      c.fromBufferAttribute(p, i + 2);
      a.add(b).add(c).divideScalar(3);
      const s = Math.random();
      for (let j = 0; j < 3; j++) {
        a.toArray(mid, (i + j) * 3);
        seed[i + j] = s;
      }
    }
    g.setAttribute('mid', new THREE.BufferAttribute(mid, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const shell = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        side: THREE.DoubleSide,
        vertexShader: sunShellVert,
        fragmentShader: sunShellFrag,
      }),
    );
    shell.frustumCulled = false;
    this.group.add(core, halo, shell);
    this.group.position.copy(this.at);
    this.group.visible = false;
  }
  build(k: number) {
    this.u.k.value = k;
  }
  update(dt: number) {
    this.u.time.value += dt;
  }
}

/** The view from orbit, used by the opening and by the first sight of the fleet. A scene of its own, so nothing of it costs anything on the island. */
export class SpaceStage {
  readonly scene = new THREE.Scene();
  readonly fleet = new THREE.Group();
  /** A mothership over every city of the game. */ readonly occupation =
    new THREE.Group();
  readonly ship: THREE.Object3D;
  readonly sun = new THREE.Vector3();
  readonly star = new CagedSun();
  /** Sunlight that still reaches the Earth, 0 to 1. */ readonly warmth = {
    value: 1,
  };
  private u = {
    day: {value: null as THREE.Texture | null},
    detail: {value: null as THREE.Texture | null},
    clouds: {value: null as THREE.Texture | null},
    sun: {value: this.sun},
    time: {value: 0},
    warmth: this.warmth,
  };
  private light = new THREE.DirectionalLight(0xfff4e4, 3.4);
  private athens: THREE.Object3D;

  constructor(assets: Assets) {
    this.u.day.value = assets.texture('earth');
    this.u.detail.value = assets.texture('aegean');
    this.u.clouds.value = assets.texture('clouds');
    this.scene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(R, 160, 96),
        new THREE.ShaderMaterial({
          defines: {
            DETAIL_LON: AEGEAN.lon[0].toFixed(1),
            DETAIL_LON_SPAN: (AEGEAN.lon[1] - AEGEAN.lon[0]).toFixed(1),
            DETAIL_LAT: AEGEAN.lat[0].toFixed(1),
            DETAIL_LAT_SPAN: (AEGEAN.lat[1] - AEGEAN.lat[0]).toFixed(1),
          },
          uniforms: this.u,
          vertexShader: earthVert,
          fragmentShader: earthFrag,
        }),
      ),
    );
    this.scene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.035, 96, 64),
        new THREE.ShaderMaterial({
          uniforms: this.u,
          vertexShader: earthVert,
          fragmentShader: atmosphereFrag,
          side: THREE.BackSide,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    this.stars();
    this.ship = assets.model('mothership');
    this.ship.scale.setScalar(0.35);
    this.fleet.add(this.ship);
    this.athens = assets.model('mothership');
    for (let i = 0; i < 9; i++) {
      const s = assets.model('saucer'),
        side = i % 2 ? 1 : -1;
      s.scale.setScalar(0.55);
      s.position.set(side * (17 + i * 4.5), -3 - (i % 3) * 5, -12 - i * 6);
      this.fleet.add(s);
    }
    this.fleet.traverse(o => {
      o.castShadow = o.receiveShadow = false;
      o.frustumCulled = false;
    });
    this.fleet.visible = false;
    this.occupy();
    this.scene.add(
      this.star.group,
      this.fleet,
      this.occupation,
      this.light,
      this.light.target,
      new THREE.AmbientLight(0x6a70a8, 1.6),
    );
    this.daylight(onEarth(25, -8));
  }
  /** At this distance a simple hull is enough, except over Athens, where the camera starts. */
  private occupy() {
    const n = CITIES.length,
      up = new THREE.Vector3(0, 1, 0),
      at = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      m = new THREE.Matrix4(),
      pt = (r: number, y: number) => new THREE.Vector2(r, y),
      lathe = (p: THREE.Vector2[]) => new THREE.LatheGeometry(p, 40);
    const hull = new THREE.InstancedMesh(
      lathe([
        pt(0.01, -5),
        pt(9, -4),
        pt(12, -3.4),
        pt(35, -1.6),
        pt(45, 0.2),
        pt(31, 1.9),
        pt(22, 3.1),
        pt(13, 4.6),
        pt(0.01, 6),
      ]),
      new THREE.MeshStandardMaterial({
        color: 0x3a3154,
        roughness: 0.6,
        metalness: 0.3,
        emissive: 0x2a1450,
        emissiveIntensity: 0.7,
        side: THREE.DoubleSide,
      }),
      n,
    );
    const rims = new THREE.InstancedMesh(
        new THREE.TorusGeometry(45, 0.8, 5, 48).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({color: new THREE.Color(0.3, 1.9, 1.8)}),
        n,
      ),
      rings = new THREE.InstancedMesh(
        new THREE.TorusGeometry(22, 0.7, 4, 40)
          .rotateX(Math.PI / 2)
          .translate(0, 3.4, 0),
        new THREE.MeshBasicMaterial({color: new THREE.Color(1.1, 0.35, 2.2)}),
        n,
      );
    const glow = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: cityGlowVert,
        fragmentShader: cityGlowFrag,
      }),
      n,
    );
    CITIES.forEach(([name, lat, lon], i) => {
      onEarth(lat, lon, at);
      q.setFromUnitVectors(up, at);
      const k = shipSize(name),
        shine = 6 * Math.max(0.35, k / SHIP),
        p = at.clone();
      m.compose(p.multiplyScalar(102.1), q, new THREE.Vector3(k, k, k));
      for (const o of [rims, rings]) o.setMatrixAt(i, m);
      hull.setMatrixAt(
        i,
        name === 'Athens' ? new THREE.Matrix4().makeScale(0, 0, 0) : m,
      );
      m.compose(
        p.copy(at).multiplyScalar(101),
        q,
        new THREE.Vector3(shine, shine, shine),
      );
      glow.setMatrixAt(i, m);
      if (name === 'Athens') {
        this.athens.position.copy(at).multiplyScalar(102.1);
        this.athens.quaternion.copy(q);
        this.athens.scale.setScalar(k);
      }
    });
    const parts = [hull, rims, rings, glow],
      gone = new THREE.Matrix4().makeScale(0, 0, 0),
      placed = parts.map(o =>
        CITIES.map((_, i) => {
          const own = new THREE.Matrix4();
          o.getMatrixAt(i, own);
          return own;
        }),
      );
    this.shipOver = (city, there) => {
      const i = CITIES.findIndex(c => c[0] === city);
      parts.forEach((o, n) => {
        o.setMatrixAt(i, there ? placed[n]![i]! : gone);
        o.instanceMatrix.needsUpdate = true;
      });
    };
    for (const o of parts) o.frustumCulled = false;
    this.occupation.add(hull, rims, rings, glow, this.athens);
    this.athens.traverse(o => {
      o.castShadow = o.receiveShadow = false;
    });
    this.occupation.visible = false;
  }
  /** Takes the ship over a city away once it has fallen, or puts it back for a scene from before. */
  shipOver!: (city: string, there: boolean) => void;
  /** Points the sun, given the direction from the Earth towards it. */
  daylight(dir: THREE.Vector3) {
    this.sun.copy(dir).normalize();
    this.light.position.copy(this.sun).multiplyScalar(500);
  }
  private stars() {
    const n = 5200,
      p = new Float32Array(n * 3),
      c = new Float32Array(n * 3),
      v = new THREE.Vector3(),
      k = new THREE.Color();
    for (let i = 0; i < n; i++) {
      v.randomDirection();
      if (i % 3 === 0) v.y *= 0.12;
      v.normalize()
        .multiplyScalar(4000)
        .toArray(p, i * 3);
      k.setHSL(0.55 + Math.random() * 0.12, 0.4, 0.55 + Math.random() * 0.4)
        .multiplyScalar(0.25 + Math.random() ** 6 * 5)
        .toArray(c, i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: 1.7,
        sizeAttenuation: false,
        vertexColors: true,
      }),
    );
    m.frustumCulled = false;
    this.scene.add(m);
  }
  update(dt: number) {
    this.u.time.value += dt;
    this.star.update(dt);
    this.ship.rotation.y += dt * 0.05;
  }
}
