import {DeckPlace} from '../core/enums.ts';
import * as THREE from 'three';
import type {Game} from '../game.ts';
import {ANTARCTICA} from '../config.ts';
import {damp} from '../core/math.ts';
import {onEarth} from '../story/space.ts';
import {held} from './cities.ts';
import type {Box, Circle} from './collision.ts';
import {HullPad, PAD} from './hullPad.ts';
import {
  deckGlowVert,
  deckGlowFrag,
  forceFieldVert,
  forceFieldFrag,
  deckPlatesColor,
} from '../shaders/index.ts';

/** Where the inside of the mothership is kept: in the air far out at sea, away from roads and people. Nobody sees it from outside. */
export const AT = {x: 4650, z: 4300, y: 1120} as const;
const at = (x: number, z: number) => [AT.x + x, AT.z + z] as const;
export const BACKUPS = ['backup1', 'backup2', 'backup3'] as const;
/** The places a mission needs, in world metres. The lift from the hull is at the low-z end, then the reactor hall, then the vault. */
export const DECK = {
  arrive: at(0, -23),
  lift: at(0, -27),
  hangar: at(0, 6),
  hall: at(0, 78),
  gate: at(0, 40),
  plans: at(0, 153.4),
  backups: {backup1: at(-24, 72), backup2: at(25, 86), backup3: at(-15, 106)},
  supplies: [at(-31, 57), at(31, 57), at(31, 112), at(-10, 145), at(17, 16)],
} as const;
/** Rooms, by their inner edges and height. */
const ROOMS = [
  [-24, 24, -30, 22, 14],
  [-5, 5, 22, 52, 6.5],
  [-36, 36, 52, 118, 21],
  [-5, 5, 118, 140, 6.5],
  [-13, 13, 140, 163, 10],
] as const;
/** Where a wall crosses from room to room: z, half width of the wall, its height. */
const CROSS = [
  [22, 24, 14],
  [52, 36, 21],
  [118, 36, 21],
  [140, 13, 10],
] as const;
/** Where the doors are: x of the wall, and z half way between two ribs. */
const DOORS = [
  [-24, -11.5],
  [24, -11.5],
  [-24, 6.5],
  [24, 6.5],
  [-36, 79.5],
  [36, 79.5],
  [-36, 97.5],
  [36, 97.5],
] as const;
const q = new THREE.Quaternion(),
  p = new THREE.Vector3(),
  s = new THREE.Vector3(),
  e = new THREE.Euler();

/** Where in the mothership the couple are: on its hull, or inside it. */
/** The mothership on foot: the pad on its hull, and inside the entrance hall, reactor hall and vault. Off, it costs nothing. */
export class ShipDeck {
  on = false;
  place: DeckPlace | null = null;
  readonly pad: HullPad;
  private game: Game;
  private group = new THREE.Group();
  private u = {
    time: {value: 0},
    alarm: {value: 0},
    power: {value: 1},
    old: {value: ANTARCTICA ? 1 : 0},
  };
  /** The old ship under the ice has hearts where the others have generators. */ private hearts: THREE.Mesh<
    THREE.IcosahedronGeometry,
    THREE.MeshBasicMaterial
  >[] = [];
  private field: THREE.Mesh;
  private gate: Box;
  private open = 0;
  private globe = new THREE.Group();
  private pins: THREE.Points;
  private solids = new Map<string, Circle>();
  private spin = 0;
  constructor(game: Game) {
    this.game = game;
    this.pad = new HullPad(game);
    const dark: THREE.Matrix4[] = [],
      lamps: THREE.Matrix4[] = [],
      col = game.world.collision,
      y = AT.y;
    const put = (
      list: THREE.Matrix4[],
      x: number,
      h: number,
      z: number,
      w: number,
      t: number,
      d: number,
      yaw = 0,
      tilt = 0,
    ) =>
      list.push(
        new THREE.Matrix4().compose(
          p.set(x, h, z),
          q.setFromEuler(e.set(0, yaw, tilt)),
          s.set(w, t, d),
        ),
      );
    const wall = (
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      h0: number,
      h1: number,
      solid = true,
    ) => {
      put(
        dark,
        (x0 + x1) / 2,
        (h0 + h1) / 2,
        (z0 + z1) / 2,
        x1 - x0,
        h1 - h0,
        z1 - z0,
      );
      if (solid)
        col.addBox(
          AT.x + (x0 + x1) / 2,
          AT.z + (z0 + z1) / 2,
          x1 - x0,
          z1 - z0,
          0,
          y + h0 - 1,
          y + h1,
        );
    };
    for (const [x0, x1, z0, z1, h] of ROOMS) {
      put(dark, (x0 + x1) / 2, -0.5, (z0 + z1) / 2, x1 - x0 + 4, 1, z1 - z0);
      put(dark, (x0 + x1) / 2, h + 0.5, (z0 + z1) / 2, x1 - x0 + 4, 1, z1 - z0);
      col.addBox(
        AT.x + (x0 + x1) / 2,
        AT.z + (z0 + z1) / 2,
        x1 - x0,
        z1 - z0,
        0,
        y + h,
        y + h + 1,
      );
      for (const k of [-1, 1]) {
        const x = k < 0 ? x0 : x1;
        wall(k < 0 ? x - 2 : x, k < 0 ? x : x + 2, z0, z1, 0, h);
        for (let z = z0 + 5; z < z1 - 1; z += 9) {
          put(dark, x - k * 0.45, h / 2, z, 0.9, h, 1.5);
          put(lamps, x - k * 0.93, h * 0.42, z, 0.06, h * 0.5, 0.16);
        } // ribs with light in them
        put(lamps, x - k * 0.06, 0.16, (z0 + z1) / 2, 0.1, 0.1, z1 - z0 - 1);
        put(
          lamps,
          x - k * 0.3,
          h - 0.25,
          (z0 + z1) / 2,
          0.3,
          0.12,
          z1 - z0 - 1,
        );
      }
      for (let z = z0 + 5; z < z1 - 1; z += 9)
        put(dark, (x0 + x1) / 2, h - 0.35, z, x1 - x0, 0.7, 1.5);
    }
    for (const [z, w, h] of CROSS) {
      wall(-w, -3.6, z - 1, z + 1, 0, h);
      wall(3.6, w, z - 1, z + 1, 0, h);
      wall(-3.6, 3.6, z - 1, z + 1, 5.2, h, false);
      for (const k of [-1, 1])
        for (const d of [-1.05, 1.05])
          put(lamps, k * 3.75, 2.6, z + d, 0.12, 5.2, 0.08);
    }
    this.doors(game);
    wall(-14, 14, 163, 165, 0, 10);
    wall(-26, 26, -32, -30, 0, 14);
    for (const k of [-1, 1]) {
      put(dark, k * 2.6, 2.4, -29.6, 1, 4.8, 1.2);
      put(lamps, k * 2.02, 2, -29.2, 0.12, 4, 0.3);
    }
    put(dark, 0, 4.6, -29.6, 6.2, 1, 1.2); // the frame of the lift
    // cover in the hall, crates in the hangar, and the pedestal
    const crate = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      yaw = 0,
    ) => {
      put(dark, x, h / 2, z, w, h, d, yaw);
      put(lamps, x, h * 0.62, z, w + 0.05, 0.09, d + 0.05, yaw);
      col.addBox(AT.x + x, AT.z + z, w, d, yaw, y - 1, y + h);
    };
    for (const [x, z, yaw] of [
      [-9, 63, 0.2],
      [10, 66, -0.3],
      [-12, 82, 0.5],
      [6, 92, 0.1],
      [13, 104, -0.5],
      [-27, 94, 0],
      [27, 70, 0.4],
      [0, 74, 0],
    ] as const)
      crate(x, z, 4.6, 1.5, 1.7, yaw);
    for (const [x, z, k] of [
      [-18, 14, 3],
      [-18.5, 9, 2.2],
      [17, 11, 2.6],
      [-19, -20, 3.2],
      [19, -22, 2.8],
      [18.5, -17, 2],
    ] as const)
      crate(x, z, k, k, k, k);
    for (const [x, z] of [
      [-13, 58],
      [13, 58],
      [-13, 112],
      [13, 112],
      [30, 100],
      [-31, 80],
    ] as const) {
      put(dark, x, 10.5, z, 2.2, 21, 2.2, 0.78);
      for (const h of [3, 8, 13, 18])
        put(lamps, x, h, z, 2.28, 0.14, 2.28, 0.78);
      col.addCircle(AT.x + x, AT.z + z, 1.5, y + 21);
    }
    put(dark, 0, 0.5, 155.4, 2.6, 1, 2.6, 0.78);
    put(lamps, 0, 1.02, 155.4, 1.9, 0.06, 1.9, 0.78);
    col.addCircle(AT.x, AT.z + 155.4, 1.4, y + 2.4);
    const box = new THREE.BoxGeometry(1, 1, 1),
      skin = this.plates(),
      glow = new THREE.ShaderMaterial({
        uniforms: this.u,
        vertexShader: deckGlowVert,
        fragmentShader: deckGlowFrag,
      });
    for (const [list, mat] of [
      [dark, skin],
      [lamps, glow],
    ] as const) {
      const i = new THREE.InstancedMesh(box, mat, list.length);
      list.forEach((m, k) => i.setMatrixAt(k, m));
      i.receiveShadow = mat === skin;
      i.frustumCulled = false;
      this.group.add(i);
    }
    const force = (w: number, h: number, z: number) => {
      const f = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0),
        new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: false,
          uniforms: this.u,
          vertexShader: forceFieldVert,
          fragmentShader: forceFieldFrag,
        }),
      );
      f.position.z = z;
      this.group.add(f);
      return f;
    };
    force(4.1, 4.1, -29.8);
    this.field = force(7.2, 5.2, 118);
    this.gate = col.addBox(AT.x, AT.z + 118, 7.4, 2, 0, y - 1, y + 5.2);
    if (ANTARCTICA)
      for (const id of BACKUPS) {
        const [hx, hz] = DECK.backups[id],
          h = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.95, 3),
            new THREE.MeshBasicMaterial(),
          );
        h.position.set(hx - AT.x, 2.1, hz - AT.z);
        this.hearts.push(h);
        this.group.add(h);
      }
    // the plans: every city they hold, over a slab that can be taken
    const wire = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.SphereGeometry(1.05, 18, 12)),
        new THREE.LineBasicMaterial({
          color: new THREE.Color(0.1, 0.5, 0.6),
          transparent: true,
          opacity: 0.5,
        }),
      ),
      pins = (this.pins = new THREE.Points(
        new THREE.BufferGeometry(),
        new THREE.PointsMaterial({
          color: new THREE.Color(3, 0.35, 0.3),
          size: 0.09,
        }),
      )),
      slab = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.03, 0.58),
        new THREE.MeshBasicMaterial({color: new THREE.Color(0.5, 2, 2.2)}),
      );
    wire.position.y = pins.position.y = 2.5;
    slab.position.y = 1.2;
    slab.rotation.x = 0.25;
    this.globe.add(wire, pins, slab);
    this.globe.position.set(0, 0, 155.4);
    this.group.add(this.globe);
    this.group.position.set(AT.x, y, AT.z);
    this.group.visible = false;
    game.scene.add(this.group);
  }
  /** Doors to the rest of the ship, between the ribs of the two halls. Nobody opens them. */
  private doors(game: Game) {
    const skins = new Map<THREE.Material, THREE.Material>();
    for (const [x, z] of DOORS) {
      const d = game.assets.model('door');
      d.position.set(x, 0, z);
      d.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.group.add(d);
      d.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        const was = o.material as THREE.MeshStandardMaterial;
        let m = skins.get(was);
        if (!m) {
          const c = was.clone();
          c.emissiveMap = c.map;
          c.emissive.setRGB(0.42, 0.38, 0.55);
          skins.set(was, (m = c));
        }
        o.material = m;
      }); // no sun gets in here
    }
  }
  /** Dark metal, cut into plates by the shader. */
  private plates() {
    const m = new THREE.MeshStandardMaterial({
      color: 0x4a4468,
      roughness: 0.5,
      metalness: 0.45,
    });
    m.onBeforeCompile = o => {
      o.vertexShader = o.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW, vG;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvW = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz; vG = normalize(mat3(instanceMatrix) * normal);',
        );
      o.fragmentShader = o.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vW, vG;\n#include <nykto_noise>',
        )
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' + deckPlatesColor,
        )
        .replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance += diffuseColor.rgb * vec3(.42, .32, .62);',
        );
    };
    return m;
  }
  private get done() {
    return BACKUPS.every(b => this.game.flags.has(b));
  }
  /** Steps in or out. Generators already broken stay broken. */
  go(place: DeckPlace | null) {
    const g = this.game,
      col = g.world.collision,
      on = place === DeckPlace.Inside;
    this.place = place;
    this.on = !!place;
    this.group.visible = on;
    g.world.sky.indoors = on;
    g.world.sky.lamp = 1;
    this.pad.set(place === DeckPlace.Hull);
    g.world.deck =
      place === DeckPlace.Hull
        ? {
            x0: PAD.x - PAD.size,
            x1: PAD.x + PAD.size,
            z0: PAD.z - PAD.size,
            z1: PAD.z + PAD.size,
            y: PAD.y,
          }
        : on
          ? {
              x0: AT.x - 60,
              x1: AT.x + 60,
              z0: AT.z - 60,
              z1: AT.z + 190,
              y: AT.y,
            }
          : null;
    for (const c of this.solids.values()) col.removeCircle(c);
    this.solids.clear();
    for (let i = g.aliens.structures.length - 1; i >= 0; i--)
      if (g.aliens.structures[i]!.id.startsWith('backup')) {
        g.aliens.structures[i]!.mesh.removeFromParent();
        g.aliens.structures.splice(i, 1);
      }
    if (!on) return;
    this.pins.geometry.dispose();
    this.pins.geometry = new THREE.BufferGeometry().setFromPoints(
      held(g.story).map(([, a, b]) => onEarth(a, b).multiplyScalar(1.08)),
    );
    this.open = this.done ? 1 : 0;
    this.latch();
    this.u.power.value = ANTARCTICA
      ? this.done
        ? 1
        : 0.16
      : this.done
        ? 0.35
        : 1;
    this.u.alarm.value = g.flags.has('plans') ? 1 : 0;
    for (const id of ANTARCTICA ? [] : BACKUPS)
      if (!g.flags.has(id)) {
        const [x, z] = DECK.backups[id],
          o = g.aliens.addStructure(id, 'generator', x, z, 1000, 5, 8.2);
        o.mesh.scale.setScalar(2.4);
        this.solids.set(id, col.addCircle(x, z, 3.8, AT.y + 8));
      }
  }
  /** Asleep they are cold and still; awake they beat, a little apart. */
  private beat() {
    this.hearts.forEach((h, i) => {
      const on = this.game.flags.has(BACKUPS[i]!),
        t = this.u.time.value * 1.1 + i * 0.21,
        k = on ? Math.max(0, Math.sin(t * Math.PI * 2)) ** 6 : 0;
      h.scale.setScalar(1 + k * 0.16);
      h.material.color.setRGB(
        on ? 1.9 + k * 1.6 : 0.1,
        on ? 0.85 + k * 0.7 : 0.2,
        on ? 0.3 : 0.28,
      );
    });
  }
  private latch() {
    const shut = this.open < 0.5;
    this.gate.y0 = shut ? AT.y - 1 : -999;
    this.gate.y1 = shut ? AT.y + 5.2 : -998;
  }
  update(dt: number) {
    if (this.place !== DeckPlace.Inside) return;
    const g = this.game;
    this.u.time.value += dt;
    this.spin += dt * 0.4;
    const taken = g.flags.has('plans');
    this.u.alarm.value = damp(this.u.alarm.value, taken ? 1 : 0, 3, dt);
    this.u.power.value = damp(
      this.u.power.value,
      ANTARCTICA ? (this.done ? 1 : 0.16) : this.done ? 0.35 : 1,
      2,
      dt,
    );
    this.beat();
    for (const [id, c] of this.solids)
      if (g.flags.has(id)) {
        g.world.collision.removeCircle(c);
        this.solids.delete(id);
      }
    this.open = damp(this.open, this.done ? 1 : 0, 3, dt);
    this.latch();
    this.field.scale.y = Math.max(0.001, 1 - this.open);
    this.field.visible = this.open < 0.98;
    this.globe.visible = !taken;
    for (const c of this.globe.children)
      if (c instanceof THREE.LineSegments || c instanceof THREE.Points)
        c.rotation.y = this.spin;
  }
  /** Floor plan, for the radar: rooms by their edges, in world metres. */
  get plan() {
    if (this.place === DeckPlace.Hull)
      return [
        [PAD.x - 27, PAD.z - 27, 54, 54],
        [PAD.x - 4.5, PAD.z + 17, 9, 7],
      ] as const;
    return ROOMS.map(
      ([x0, x1, z0, z1]) => [AT.x + x0, AT.z + z0, x1 - x0, z1 - z0] as const,
    );
  }
  static readonly origin = AT;
}
