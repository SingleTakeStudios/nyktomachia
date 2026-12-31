import {Region} from '../core/region.ts';
import {MIST} from './mist.ts';
import * as THREE from 'three';
import {MAP, CITY, WAR} from '../config.ts';
import {onTrack} from './serres/layout.ts';
import {Vehicle} from '../entities/vehicles.ts';
import type {Game} from '../game.ts';
import {Rng, damp} from '../core/math.ts';
import type {Circle} from './collision.ts';
import {
  MAILBOXES,
  SITES,
  TOWNS,
  runwayDistance,
  site,
  townDistance,
} from './layout.ts';
import {SHIP, hullBelow} from './mothership.ts';
import {
  smokeVert,
  smokeFrag,
  searchlightVert,
  searchlightFrag,
} from '../shaders/index.ts';

interface Spot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  car: number;
  tilt: number;
}
/** `kind` 0 is a column of smoke, 1 is fire. */
interface Plume {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  seed: number;
  kind: 0 | 1;
}
const SEE = 520,
  KINDS = ['coupe', 'suv', 'pickup', 'sport'];
const ROT = (['spire1', 'spire2', 'spire3', 'landing'] as const).filter(id =>
  SITES.some(s => s.id === id),
); // Antarctica has no spires
const m4 = new THREE.Matrix4(),
  q = new THREE.Quaternion(),
  e = new THREE.Euler(),
  p = new THREE.Vector3(),
  one = new THREE.Vector3(1, 1, 1),
  UP = new THREE.Vector3(0, 1, 0);

/** What the war leaves on the island: fires and smoke, burnt cars, dark towns, searchlights and the growth around the spires. Everything has a fixed place, and all of it goes when the island is free. */
export class WarZone {
  private game: Game;
  private on = false;
  group = new THREE.Group();
  private wrecks: Spot[] = [];
  private wreckMeshes: THREE.InstancedMesh[][] = [];
  private rubble: THREE.InstancedMesh;
  private plumes: Plume[] = [];
  private smoke: THREE.Mesh;
  private lights: {
    mesh: THREE.Mesh;
    x: number;
    y: number;
    z: number;
    alien: boolean;
    seed: number;
  }[] = [];
  private solids: Circle[] = [];
  private spikes = new Map<
    string,
    {
      group: THREE.Group;
      k: number;
      at: {x: number; z: number; r: number}[];
      solids: Circle[];
    }
  >();
  private last = new THREE.Vector3(1e9, 0, 0);
  private lamp = new THREE.PointLight(0xff7a30, 0, 46, 1.4);
  private siphon: THREE.Mesh;
  private t = 0;
  private rumble = 6;
  private u = {
    uMist: {value: MIST},
    time: {value: 0},
    fogC: {value: new THREE.Color()},
    dens: {value: 0},
    dark: {value: 1},
  };
  private veins = {value: 0};

  constructor(game: Game) {
    this.game = game;
    const rng = new Rng(1941);
    this.group.visible = false;
    game.scene.add(this.group, this.lamp);
    this.placeWrecks(rng);
    this.placeFires(rng);
    this.rubble = this.debris(rng);
    this.smoke = this.plumeMesh();
    this.group.add(this.smoke, this.rubble);
    this.placeLights(rng);
    for (const id of ROT) this.grow(id, rng);
    this.siphon = this.beamOfLight();
    this.group.add(this.siphon);
  }

  // ---------- where things are ----------
  private clear(x: number, z: number) {
    return (
      !onTrack(x, z) &&
      MAILBOXES.every(b => Math.hypot(b.x - x, b.z - z) > 16) &&
      SITES.every(
        s => Math.hypot(s.x - x, s.z - z) > (s.id === 'landing' ? 130 : 62),
      ) &&
      runwayDistance(x, z) > 20
    );
  }
  private placeWrecks(rng: Rng) {
    const net = this.game.world.roads,
      at = {x: 0, z: 0, dx: 0, dz: 0},
      w = this.game.world;
    for (
      let tries = 0;
      tries < 1500 && this.wrecks.length < (CITY ? 56 : 74);
      tries++
    ) {
      const r = net.edges[Math.floor(rng.next() * net.edges.length)]!;
      if (r.len < 45 || r.walk || (CITY && r.half < 3.4)) continue;
      const d = rng.range(18, r.len - 18),
        side = rng.chance(0.5) ? 1 : -1;
      net.sample(r, r.a, d, at);
      const off = r.half + (r.urban ? -0.1 : 0.9),
        x = at.x - at.dz * off * side,
        z = at.z + at.dx * off * side;
      if (
        !this.clear(x, z) ||
        w.height(x, z) < 1.5 ||
        this.wrecks.some(o => Math.hypot(o.x - x, o.z - z) < 34)
      )
        continue;
      this.wrecks.push({
        x,
        y: w.height(x, z),
        z,
        yaw: Math.atan2(at.dx, at.dz) + rng.range(-0.22, 0.22),
        car: Math.floor(rng.next() * KINDS.length),
        tilt: rng.chance(0.14) ? Math.PI : rng.range(-0.05, 0.05),
      });
    }
    const black = new THREE.MeshStandardMaterial({
      color: 0x3d342d,
      roughness: 0.95,
    });
    for (const [i, kind] of KINDS.entries()) {
      // a real car, painted black and flattened into instances
      const v = new Vehicle(this.game, kind, 0, 0, 0);
      v.root.position.set(0, 0, 0);
      v.root.updateMatrixWorld(true);
      const list: THREE.InstancedMesh[] = [];
      v.root.traverse(o => {
        if (!(o instanceof THREE.Mesh) || !o.visible) return;
        const n = new THREE.InstancedMesh(
          (o.geometry as THREE.BufferGeometry)
            .clone()
            .applyMatrix4(o.matrixWorld),
          black,
          this.wrecks.filter(s => s.car === i).length,
        );
        n.castShadow = n.receiveShadow = true;
        n.frustumCulled = false;
        n.count = 0;
        list.push(n);
        this.group.add(n);
      });
      v.root.removeFromParent();
      this.wreckMeshes.push(list);
    }
  }
  private placeFires(rng: Rng) {
    const w = this.game.world,
      add = (
        kind: 0 | 1,
        x: number,
        z: number,
        wide: number,
        h: number,
        up = 0,
      ) =>
        this.plumes.push({
          x,
          y: w.height(x, z) + up,
          z,
          w: wide,
          h,
          seed: rng.next() * 50,
          kind,
        });
    for (const [i, s] of this.wrecks.entries())
      if (i % 2 === 0) {
        add(1, s.x, s.z, 2.5, rng.range(2.2, 3.4), 0.7);
        add(0, s.x, s.z, 9, rng.range(26, 44), 2);
      }
    for (const t of TOWNS) {
      const n = t.id === 'port' ? 9 : CITY ? 3 : 2;
      for (let i = 0; i < n; i++) {
        // from the middle of a block, so it rises behind the houses
        const x =
            t.x +
            (Math.floor(rng.next() * t.cols) - t.cols / 2 + 0.5) * t.block,
          z =
            t.z +
            (Math.floor(rng.next() * t.rows) - t.rows / 2 + 0.5) * t.block;
        add(0, x, z, rng.range(46, 80), rng.range(230, 420), 4);
        add(1, x, z, 17, rng.range(17, 26), 1);
      }
    }
    for (let i = 0; i < (CITY ? 0 : 46); i++) {
      const x = rng.range(-3600, 3900),
        z = rng.range(-3600, 3500);
      if (
        w.height(x, z) < 8 ||
        TOWNS.some(t => townDistance(t, x, z) < 60) ||
        !this.clear(x, z) ||
        w.roads.nearestPoint(x, z).dist < 26
      )
        continue;
      add(1, x, z, rng.range(6, 11), rng.range(6, 10));
      add(1, x + 5, z + 3, 6, 5);
      add(0, x, z, rng.range(24, 40), rng.range(110, 230), 3);
    }
  }
  private debris(rng: Rng) {
    const n = this.wrecks.length * 6,
      g = new THREE.DodecahedronGeometry(0.5, 0),
      mesh = new THREE.InstancedMesh(
        g,
        new THREE.MeshStandardMaterial({
          color: 0x57504a,
          roughness: 1,
          flatShading: true,
        }),
        n,
      );
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.wrecks.forEach((s, i) => {
      for (let k = 0; k < 6; k++) {
        const a = rng.next() * 6.28,
          r = rng.range(1.6, 3.4),
          x = s.x + Math.sin(a) * r,
          z = s.z + Math.cos(a) * r,
          k1 = rng.range(0.14, 0.6);
        m4.compose(
          p.set(x, this.game.world.height(x, z), z),
          q.setFromEuler(e.set(a, a * 3, a * 5)),
          new THREE.Vector3(k1 * 1.5, k1 * 0.8, k1),
        );
        mesh.setMatrixAt(i * 6 + k, m4);
      }
    });
    return mesh;
  }

  // ---------- fire and smoke: one draw call of upright cards ----------
  private plumeMesh() {
    const g = new THREE.InstancedBufferGeometry(),
      n = this.plumes.length,
      at = new Float32Array(n * 3),
      size = new Float32Array(n * 4);
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0],
        3,
      ),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.plumes
      .sort((a, b) => a.kind - b.kind)
      .forEach((f, i) => {
        at.set([f.x, f.y, f.z], i * 3);
        size.set([f.w, f.h, f.seed, f.kind], i * 4);
      });
    g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 3));
    g.setAttribute('size', new THREE.InstancedBufferAttribute(size, 4));
    g.instanceCount = n;
    const mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: this.u,
        vertexShader: smokeVert,
        fragmentShader: smokeFrag,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    return mesh;
  }

  // ---------- searchlights, theirs and ours ----------
  private cone(color: THREE.Color, top: number, bottom: number) {
    return new THREE.Mesh(
      new THREE.CylinderGeometry(top, bottom, 1, 28, 1, true).translate(
        0,
        0.5,
        0,
      ),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {c: {value: color}, uMist: {value: MIST}},
        vertexShader: searchlightVert,
        fragmentShader: searchlightFrag,
      }),
    );
  }
  private placeLights(rng: Rng) {
    const h = this.game.world,
      fort = site('fort'),
      ours: readonly (readonly number[])[] = CITY
        ? Region.of(MAP).spec.outposts!
        : [
            [fort.x - 34, fort.z - 30],
            [fort.x + 40, fort.z + 18],
            [2360, -1930],
            [40, 2420],
            [620, 2690],
            [-2700, 1980],
          ];
    for (const [x, z] of ours as readonly (readonly [number, number])[]) {
      const mesh = this.cone(new THREE.Color(0.3, 0.34, 0.4), 46, 1.1);
      mesh.scale.y = 950;
      this.lights.push({
        mesh,
        x,
        y: h.height(x, z) + 1.5,
        z,
        alien: false,
        seed: rng.next() * 9,
      });
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283 + 0.5,
        r = (i % 2 ? 0.43 : 0.74) * SHIP.r,
        x = SHIP.x + Math.sin(a) * r,
        z = SHIP.z + Math.cos(a) * r,
        mesh = this.cone(new THREE.Color(0.2, 0.07, 0.32), 190, 9);
      mesh.scale.y = 3600;
      this.lights.push({
        mesh,
        x,
        y: hullBelow(r) - 6,
        z,
        alien: true,
        seed: rng.next() * 9,
      });
    }
    for (const l of this.lights) {
      l.mesh.position.set(l.x, l.y, l.z);
      l.mesh.renderOrder = 6;
      l.mesh.frustumCulled = false;
      this.group.add(l.mesh);
    }
  }
  /** The stolen sunlight, drawn from the caged sun into the top of the ship. */
  private beamOfLight() {
    const m = this.cone(new THREE.Color(1.3, 0.55, 0.16), 30, 95);
    m.scale.y = 9000;
    m.position.set(SHIP.x, SHIP.y + 260, SHIP.z);
    m.renderOrder = 3;
    m.frustumCulled = false;
    return m;
  }

  // ---------- the growth around the spires ----------
  private grow(id: string, rng: Rng) {
    const s = site(id),
      w = this.game.world,
      n = id === 'landing' ? 170 : 130,
      list: THREE.Matrix4[] = [],
      bulbs: THREE.Matrix4[] = [],
      big: {x: number; z: number; r: number}[] = [];
    for (let i = 0; i < n * 4 && list.length < n; i++) {
      const a = rng.next() * 6.283,
        d =
          (id === 'landing' ? (CITY ? 9 : 34) : 15) +
          rng.next() ** 1.4 *
            (id === 'landing' ? (CITY ? 60 : 150) : CITY ? 60 : 95),
        x = s.x + Math.sin(a) * d,
        z = s.z + Math.cos(a) * d;
      if (
        w.roads.nearestPoint(x, z).dist < 8.5 ||
        w.height(x, z) < 1 ||
        (CITY &&
          (w.collision.indoors(x, z) ||
            Math.abs(w.height(x, z) - w.height(s.x, s.z)) > 9))
      )
        continue;
      const tall = rng.next() ** 3 * 9 + 0.7,
        wide = 0.16 + tall * 0.095;
      list.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, w.height(x, z) - 0.25, z),
          new THREE.Quaternion().setFromEuler(
            new THREE.Euler(rng.range(-0.42, 0.42), a, rng.range(-0.42, 0.42)),
          ),
          new THREE.Vector3(wide, tall, wide),
        ),
      );
      if (tall > 4.5 && d > 26) big.push({x, z, r: wide * 0.9});
      if (i % 3 === 0) {
        const b = rng.range(0.16, 0.5);
        bulbs.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(
              x + 0.8,
              w.height(x + 0.8, z + 0.5) - 0.05,
              z + 0.5,
            ),
            new THREE.Quaternion().setFromAxisAngle(UP, a * 7),
            new THREE.Vector3(b, b, b).multiplyScalar(3.4),
          ),
        );
      }
    }
    const skin = new THREE.MeshStandardMaterial({
      color: 0x1d1526,
      roughness: 0.35,
      metalness: 0.2,
      flatShading: true,
    });
    skin.onBeforeCompile = o => {
      o.uniforms.beat = this.veins;
      o.vertexShader = o.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vL;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvL = position;',
        );
      o.fragmentShader = o.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vL; uniform float beat;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance += vec3(.55,.16,.95) * smoothstep(.75, 1., sin(vL.y * 21. + atan(vL.z, vL.x) * 2.)) * (1. - vL.y) * (.55 + .45 * sin(beat * 1.6 + vL.y * 5.));',
        );
    };
    const cone = new THREE.ConeGeometry(1, 1, 5, 5).translate(0, 0.5, 0),
      b = cone.attributes.position!;
    for (let i = 0; i < b.count; i++)
      b.setX(i, b.getX(i) + b.getY(i) ** 2 * 1.5);
    cone.computeVertexNormals(); // bent like a thorn
    const thorns = new THREE.InstancedMesh(cone, skin, list.length),
      pods = this.game.assets
        .parts('blob')
        .map(
          o => new THREE.InstancedMesh(o.geometry, o.material, bulbs.length),
        );
    list.forEach((m, i) => thorns.setMatrixAt(i, m));
    for (const o of pods) bulbs.forEach((m, i) => o.setMatrixAt(i, m));
    thorns.castShadow = thorns.receiveShadow = true;
    thorns.computeBoundingSphere();
    for (const o of pods) o.computeBoundingSphere();
    const group = new THREE.Group();
    group.add(thorns, ...pods);
    this.group.add(group);
    this.spikes.set(id, {group, k: 0, at: big, solids: []});
  }
  /** A spire that has fallen takes its garden with it. */
  private alive(id: string) {
    const g = this.game;
    return (
      this.on &&
      (id === 'landing'
        ? g.missions.index < WAR.beam && !g.flags.has('shipdown')
        : g.missions.index < WAR.spires && !g.flags.has(id))
    );
  }

  // ---------- on and off ----------
  set(on: boolean) {
    const g = this.game,
      col = g.world.collision;
    for (const c of this.solids) col.removeCircle(c);
    this.solids = [];
    for (const s of this.spikes.values()) {
      for (const c of s.solids) col.removeCircle(c);
      s.solids = [];
    }
    this.on = on;
    this.group.visible = on;
    this.last.x = 1e9;
    g.world.blackout(on && !(CITY && g.missions.index >= WAR.spires));
    this.lamp.intensity = 0;
    if (!on) {
      for (const s of this.spikes.values()) s.k = 0;
      this.stain();
      return;
    }
    for (const s of this.wrecks)
      for (const f of [-1.2, 1.2])
        this.solids.push(
          col.addCircle(
            s.x + Math.sin(s.yaw) * f,
            s.z + Math.cos(s.yaw) * f,
            1.05,
            s.y + 1.4,
          ),
        );
    for (const [id, s] of this.spikes)
      if (this.alive(id)) {
        s.k = 1;
        for (const c of s.at)
          s.solids.push(
            col.addCircle(c.x, c.z, c.r, g.world.height(c.x, c.z) + 5),
          );
      }
    this.stain();
  }
  private stain() {
    ROT.forEach((id, i) => {
      const s = site(id);
      g4(
        this.game.world.terrain.creep.value[i]!,
        s.x,
        s.z,
        id === 'landing' ? (CITY ? 70 : 190) : CITY ? 75 : 120,
        this.spikes.get(id)!.k,
      );
    });
  }
  /** Draws only the wrecks near the camera. */
  private stream(cam: THREE.Vector3) {
    if (Math.hypot(cam.x - this.last.x, cam.z - this.last.z) < 50) return;
    this.last.copy(cam);
    const n = [0, 0, 0, 0];
    for (const s of this.wrecks) {
      if (Math.hypot(s.x - cam.x, s.z - cam.z) > SEE) continue;
      const over = Math.abs(s.tilt) > 1;
      m4.compose(
        p.set(s.x, s.y - 0.12 + (over ? 1.45 : 0), s.z),
        q.setFromEuler(e.set(0, s.yaw, s.tilt, 'YXZ')),
        one,
      );
      for (const m of this.wreckMeshes[s.car]!) m.setMatrixAt(n[s.car]!, m4);
      n[s.car]!++;
    }
    this.wreckMeshes.forEach((l, i) => {
      for (const m of l) {
        m.count = n[i]!;
        m.visible = n[i]! > 0;
        m.instanceMatrix.needsUpdate = true;
      }
    });
  }
  update(dt: number, cam: THREE.Vector3) {
    const g = this.game,
      sky = g.world.sky;
    if (!this.on) return;
    this.t += dt;
    this.u.time.value = this.veins.value = this.t;
    this.u.fogC.value.copy(sky.fog.color);
    this.u.dens.value = sky.fog.density;
    this.stream(cam);
    for (const [id, s] of this.spikes) {
      const want = this.alive(id) ? 1 : 0;
      if (Math.abs(s.k - want) > 0.002) {
        s.k = damp(s.k, want, 0.5, dt);
        if (!want && s.solids.length) {
          for (const c of s.solids) g.world.collision.removeCircle(c);
          s.solids = [];
        }
        this.stain();
      }
      s.group.visible =
        s.k > 0.02 && Math.hypot(site(id).x - cam.x, site(id).z - cam.z) < 1100;
      s.group.position.y = -(1 - s.k) * 9;
    }
    for (const l of this.lights) {
      const a = l.seed + this.t * (l.alien ? 0.09 : 0.16),
        k = l.alien ? 0.3 : 0.42;
      l.mesh.rotation.set(
        (l.alien ? Math.PI : 0) + Math.sin(a * 1.7) * k,
        0,
        Math.cos(a * 1.3) * k,
      );
      l.mesh.visible = !l.alien || g.scenes.steady;
    }
    this.siphon.visible =
      g.scenes.ship.visible &&
      sky.caged > 0.6 &&
      g.scenes.steady &&
      !g.scenes.far;
    if (this.siphon.visible)
      this.siphon.quaternion.setFromUnitVectors(p.set(0, 1, 0), sky.sunDir);
    let near = 90,
      f: Plume | null = null;
    for (const o of this.plumes)
      if (o.kind === 1) {
        const d = Math.hypot(o.x - cam.x, o.z - cam.z);
        if (d < near) {
          near = d;
          f = o;
        }
      }
    if (f) this.lamp.position.set(f.x, f.y + 2.2, f.z);
    this.lamp.intensity = f
      ? (26 + Math.sin(this.t * 13) * 7 + Math.sin(this.t * 31) * 5) *
        Math.min(1, (90 - near) / 30)
      : 0;
    if ((this.rumble -= dt) < 0 && !g.scenes.inSpace) {
      this.rumble = 5 + Math.random() * 9;
      const a = Math.random() * 6.28,
        d = 500 + Math.random() * 900,
        x = cam.x + Math.sin(a) * d,
        z = cam.z + Math.cos(a) * d,
        y = g.world.height(x, z);
      if (y > 3) {
        g.fx.emit(p.set(x, y + 12, z), new THREE.Vector3(), {
          life: 0.5,
          s0: 50,
          s1: 85,
          color: 0xff8a3a,
          power: 1.4,
        });
        g.audio.play('explosion', {vol: 0.09, rate: 0.45, gap: 1});
      }
    } // the front, somewhere else
  }
  /** Fixed places, for tests. */
  get counts() {
    return {
      wrecks: this.wrecks.length,
      plumes: this.plumes.length,
      spikes: this.spikes.size,
      solids: this.solids.length,
    };
  }
}
const g4 = (v: THREE.Vector4, x: number, z: number, r: number, k: number) =>
  v.set(x, z, r, k);
