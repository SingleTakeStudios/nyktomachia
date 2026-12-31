import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {clone as cloneSkinned} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {foliageWind} from '../shaders/index.ts';
import {frost} from '../world/snow.ts';
import {CITY, REGION, THEIRS} from '../config.ts';
import {AnimalKind, RegionId} from './enums.ts';

export const PEDESTRIANS = [
  'ped_suit_m',
  'ped_suit_f',
  'ped_hoodie_f',
  'ped_green_f',
  'ped_tee_f',
  'ped_jacket_m',
  'ped_denim_m',
  'ped_tweed_m',
  'ped_worker_m',
  'ped_tee_m',
];
export const SERGEANT = 'sergeant_m',
  SOLDIERS = ['soldier_a_m', 'soldier_c_f', 'soldier_b_m'];
const PEOPLE = [
  'hero_m',
  'hero_f',
  'hero_army_m',
  'hero_army_f',
  SERGEANT,
  ...SOLDIERS,
  ...PEDESTRIANS,
  'anim_m',
  'anim_f',
];
const CC = [
  'alien_grunt',
  'alien_brute',
  'alien_drone',
  'alien_walker',
  'alien_titan',
  'stalker',
  'mite',
  'hangar',
  'jet',
  'bike',
  'boat',
  'barrier',
  'block',
  'plastic_barrier',
  'cone',
  'crate',
  'barrel',
  'bin',
  'hydrant',
  'trashbag',
  'trashbag2',
  'gun_rifle',
  'gun_pistol',
  'gun_launcher',
  'shotgun',
  'medkit',
  'ammo',
  'armor',
  'grenade',
  'parcel',
  'mailbox',
  'streetlight',
  'rock',
  'rock2',
  'rock3',
  'fighter',
  'raptor',
  'saucer',
  'pod',
  'arcgun',
  'spire',
  'generator',
  'beacon',
  'blob',
  'chute',
  'door',
  ...(CITY ? ['smallship', 'bench', 'shelter'] : []),
  ...(THEIRS ? ['flyer'] : []),
];
/** Made from two packs by tools/blender/vehicles.py. */
const CARS = [
  'compact',
  'coupe',
  'hatchback',
  'minivan',
  'offroad',
  'pickup',
  'sedan',
  'sport',
  'suv',
  'wagon',
  'ambulance',
  'bus',
  'firetruck',
  'garbage',
  'police',
  'post',
  'service',
  'schoolbus',
  'taxi',
  'towtruck',
  'cab',
  'van',
];
/** A copy with plain numbers. Shrunk models keep theirs as small integers between -1 and 1, and those cannot hold a tree in metres. */
function loose(from: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = from.clone();
  for (const n of ['position', 'normal', 'tangent']) {
    const a = g.getAttribute(n);
    if (
      !a ||
      (a.array instanceof Float32Array &&
        !(a instanceof THREE.InterleavedBufferAttribute))
    )
      continue;
    const v = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++)
      for (let k = 0; k < a.itemSize; k++)
        v[i * a.itemSize + k] = a.getComponent(i, k);
    g.setAttribute(n, new THREE.BufferAttribute(v, a.itemSize));
  }
  return g;
}
/** Animals are heavy, so only the places that show them load them. */
const BEASTS: Partial<Record<RegionId, readonly string[]>> = {
  [RegionId.Nairobi]: Object.values(AnimalKind),
  [RegionId.CapeTown]: ['penguin'],
  [RegionId.Home]: ['lion'],
};
/** Buildings, trams and stalls that belong to one place only. Made by tools/blender/buildings.py, streets.py and landmarks.py from downloads and parts of our own. */
const HOUSES: Partial<Record<RegionId, readonly string[]>> = {
  [RegionId.Island]: [
    'depot',
    'lighthouse',
    'observatory',
    'bunker',
    'house_d',
    'house_e',
    'house_f',
  ],
  [RegionId.Athens]: ['church_brick'],
  [RegionId.AthensAgain]: ['church_brick'],
  [RegionId.Home]: ['church_brick'],
  [RegionId.Moscow]: ['tram', 'kiosk'],
  [RegionId.Tbilisi]: ['kiosk'],
  [RegionId.Dubai]: ['metro', 'metro_nose'],
  [RegionId.SanFrancisco]: ['cablecar'],
  [RegionId.Rio]: ['gondola', 'parasol', 'parasol2', 'goal'],
  [RegionId.Paris]: ['eiffel'],
  [RegionId.London]: ['bigben'],
  [RegionId.Istanbul]: ['stall'],
  [RegionId.Cairo]: ['stall'],
  [RegionId.Mumbai]: ['stall'],
};
/** Where pines are umbrellas, as round the Mediterranean, and not tall. */
const UMBRELLAS: readonly RegionId[] = [
  RegionId.Island,
  RegionId.Athens,
  RegionId.AthensAgain,
  RegionId.Home,
  RegionId.Thessaloniki,
  RegionId.Istanbul,
  RegionId.Cairo,
  RegionId.CapeTown,
];
/** Where palms carry coconuts instead of dates. */
const TROPICS: readonly RegionId[] = [
  RegionId.Mumbai,
  RegionId.Rio,
  RegionId.Sydney,
  RegionId.Shanghai,
];
/** Each has a full model and a `_far` version made of three crossed pictures. */
export const TREES = [
  'olive',
  'broadleaf',
  'pine',
  'cypress',
  'palm',
  'bush',
  'bush2',
];
/** The file of a tree here. */
const grown = (n: string) =>
  n.startsWith('palm') && TROPICS.includes(REGION)
    ? `cc/${n.replace('palm', 'palm_coco')}`
    : n.startsWith('pine')
      ? UMBRELLAS.includes(REGION)
        ? `cc/${n.replace('pine', 'pine_umbrella')}`
        : `cc/${n.replace('pine', 'pine_scots')}`
      : `cc/${n}`;
const OWN = [
  'mothership',
  'house_a',
  'house_b',
  'house_c',
  'barn',
  'church',
  'windmill',
];

const TEXTURES = ['earth', 'aegean', 'clouds', 'plates'];

/** Shared by every "Glow" surface so night lighting is one uniform-like tweak. */
export const glowMaterial = new THREE.MeshBasicMaterial({vertexColors: true});
const vtxMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.72,
  metalness: 0.05,
  side: THREE.DoubleSide,
});

/** Seconds, for everything that moves in the wind. */
export const wind = {value: 0};
/** Daylight on the foliage. Part of it shines through the leaves. */
export const leafLight = {value: new THREE.Color()};
/** Leaf cards: cut out by their alpha, lit by the rounded normals they were modelled with on both sides, and moving a little. */
function foliage(m: THREE.MeshStandardMaterial) {
  const far = m.name === 'Far';
  m.transparent = false;
  m.depthWrite = true;
  m.alphaTest = far ? 0.32 : 0.4;
  m.alphaToCoverage = !far;
  m.side = THREE.DoubleSide;
  m.roughness = 0.85;
  m.metalness = 0;
  m.color.setScalar(far ? 2.5 : 1.15);
  if (m.map) m.map.anisotropy = 4;
  m.onBeforeCompile = s => {
    s.uniforms.wind = wind;
    s.uniforms.leafLight = leafLight;
    s.uniforms.uSnow = frost;
    s.vertexShader = s.vertexShader.replace(
      '#include <common>',
      '#include <common>\nuniform float wind;',
    );
    if (!far)
      s.vertexShader = s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n' + foliageWind,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 leafLight; uniform float uSnow;',
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.46,.52), uSnow * .7 * smoothstep(.0, .8, dot(normalize(vNormal), viewMatrix[1].xyz)));',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += diffuseColor.rgb * leafLight * .55;',
      )
      .replace(
        '#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace(
          'gl_FrontFacing ? 1.0 : - 1.0',
          '1.0',
        ),
      );
  };
}

/** Both arms in the air, going up and down: made from the idle pose, because the recorded clips have nothing so happy. */
function cheer(
  body: THREE.Object3D,
  idle: THREE.AnimationClip,
): THREE.AnimationClip {
  const D = 0.9,
    N = 9,
    mixer = new THREE.AnimationMixer(body),
    bone = (n: string) => body.getObjectByName(n),
    times = Array.from({length: N}, (_, i) => (i / (N - 1)) * D),
    arms = (['L', 'R'] as const).flatMap((s, i) => {
      const arm = bone(`UpperArm${s}`),
        fore = bone(`LowerArm${s}`),
        hand = bone(`Wrist${s}`);
      return arm && fore && hand ? [{arm, fore, hand, side: i ? -1 : 1}] : [];
    });
  mixer.clipAction(idle).play();
  mixer.update(0);
  const quats = new Map<THREE.Object3D, number[]>(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    p = new THREE.Quaternion(),
    rest = arms.flatMap(l =>
      [l.arm, l.fore].map(o => [o, o.quaternion.clone()] as const),
    );
  /** Turns `o` so that its child points along `to`, in the space of the body. */
  const point = (
    o: THREE.Object3D,
    child: THREE.Object3D,
    to: THREE.Vector3,
  ) => {
    body.updateMatrixWorld(true);
    o.getWorldPosition(a);
    child.getWorldPosition(b).sub(a).normalize();
    q.setFromUnitVectors(b, to);
    o.parent!.getWorldQuaternion(p);
    o.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p));
  };
  for (const [k] of times.entries()) {
    for (const [o, r] of rest) o.quaternion.copy(r);
    const lift = Math.sin((k / (N - 1)) * Math.PI * 2);
    for (const l of arms) {
      point(
        l.arm,
        l.fore,
        new THREE.Vector3(
          l.side * (0.75 - lift * 0.15),
          0.75 + lift * 0.2,
          0.2,
        ).normalize(),
      );
      point(
        l.fore,
        l.hand,
        new THREE.Vector3(l.side * (0.12 + lift * 0.1), 1, 0.12).normalize(),
      );
    }
    for (const [o] of rest)
      quats.set(o, [...(quats.get(o) ?? []), ...o.quaternion.toArray()]);
  }
  mixer.stopAllAction();
  const mine = new Set([...quats.keys()].map(o => `${o.name}.quaternion`)),
    slow = idle.tracks
      .filter(t => !mine.has(t.name))
      .map(t => {
        const c = t.clone();
        c.times = c.times.map((v, i) => (i ? v : 0));
        return c.trim(0, D);
      });
  return new THREE.AnimationClip('Cheer', D, [
    ...slow,
    ...[...quats].map(
      ([o, v]) =>
        new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, times, v),
    ),
  ]);
}

export class Assets {
  private scenes = new Map<string, THREE.Group>();
  private textures = new Map<string, THREE.Texture>();
  private clips = new Map<string, THREE.AnimationClip[]>();
  private fitted = new Map<string, THREE.AnimationClip[]>();

  async load(progress: (f: number) => void) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const jobs = [
      ...PEOPLE.map(n => ({n, url: `models/people/${n}.glb`})),
      ...[...CC, ...(BEASTS[REGION] ?? []), ...(HOUSES[REGION] ?? [])].map(
        n => ({n, url: `models/cc/${n}.glb`}),
      ),
      ...TREES.flatMap(n => [n, `${n}_far`]).map(n => ({
        n,
        url: `models/${grown(n)}.glb`,
      })),
      ...CARS.map(n => ({n, url: `models/vehicles/${n}.glb`})),
      ...OWN.map(n => ({n, url: `models/own/${n}.glb`})),
    ];
    let done = 0;
    const total = jobs.length + TEXTURES.length,
      images = new THREE.TextureLoader();
    await Promise.all([
      ...TEXTURES.map(async n => {
        const x = await images.loadAsync(`textures/${n}.webp`);
        x.anisotropy = 8;
        if (n === 'plates') x.wrapS = x.wrapT = THREE.RepeatWrapping;
        else if (n !== 'clouds') x.colorSpace = THREE.SRGBColorSpace;
        this.textures.set(n, x);
        progress(++done / total);
      }),
      ...jobs.map(async ({n, url}) => {
        const gltf = await loader.loadAsync(url);
        const stray: THREE.Object3D[] = []; // some downloads still contain their author's lights and cameras
        gltf.scene.traverse(o => {
          if (o instanceof THREE.Light || o instanceof THREE.Camera)
            stray.push(o);
          if (!(o instanceof THREE.Mesh)) return;
          const mat = o.material as THREE.MeshStandardMaterial;
          if (mat.name === 'Glow') {
            o.material = glowMaterial;
            return;
          }
          if (PEOPLE.includes(n)) {
            mat.emissiveMap = mat.map;
            mat.emissive.setScalar(0.1);
          } // a little fill light, so faces stay readable in shade
          if (mat.name === 'Hair') {
            mat.transparent = false;
            mat.depthWrite = true;
            mat.alphaTest = 0.4;
            mat.alphaToCoverage = true;
            mat.side = THREE.DoubleSide;
          }
          if (mat.name === 'Leaf' || mat.name === 'Far') {
            foliage(mat);
            return;
          }
          if (CARS.includes(n)) {
            // their roughness is right as it is; letters and stripes lie on the bodywork
            const decal = mat.name === 'Decal';
            mat.transparent = decal;
            mat.depthWrite = !decal;
            if (decal) {
              mat.polygonOffset = true;
              mat.polygonOffsetFactor = mat.polygonOffsetUnits = -2;
            }
            if (mat.map) mat.map.anisotropy = 4;
            o.castShadow = !decal;
            o.receiveShadow = true;
            return;
          }
          if (mat.name.startsWith('Gun')) mat.color.setScalar(2); // black steel would vanish under the dark sky
          if (mat.name.startsWith('Ship')) {
            mat.emissiveIntensity = 1.8;
            mat.transparent = false;
            mat.depthWrite = true;
            mat.alphaTest = 0.5;
          } // the aliens' ships shine by a picture of their own
          if (mat.name === 'Vtx') o.material = vtxMaterial;
          else {
            mat.metalness = Math.min(mat.metalness, 0.3);
            mat.roughness = Math.max(mat.roughness, 0.45);
          }
          o.castShadow = o.receiveShadow = true;
        });
        for (const o of stray) o.removeFromParent();
        this.scenes.set(n, gltf.scene);
        this.clips.set(n, gltf.animations);
        progress(++done / total);
      }),
    ]);
  }
  private scene(name: string) {
    const s = this.scenes.get(name);
    if (!s) throw new Error(`Model "${name}" is not loaded`);
    return s;
  }
  /** Whether this place has loaded it. */
  has(name: string) {
    return this.scenes.has(name);
  }
  texture(name: string) {
    const x = this.textures.get(name);
    if (!x) throw new Error(`Texture "${name}" is not loaded`);
    return x;
  }
  model(name: string): THREE.Group {
    return this.scene(name).clone(true);
  }
  skinned(name: string): THREE.Group {
    return cloneSkinned(this.scene(name)) as THREE.Group;
  }
  animations(name: string): THREE.AnimationClip[] {
    return this.clips.get(name) ?? [];
  }

  /** Human clips fitted to one body: rotations are shared by everyone, the hips are scaled to leg length, other bones keep their own proportions. */
  humanClips(model: string, sex: 'm' | 'f'): THREE.AnimationClip[] {
    const cached = this.fitted.get(model);
    if (cached) return cached;
    const hipY = (n: string) =>
        this.scene(n).getObjectByName('Hips')!.position.y,
      k = hipY(model) / hipY(`anim_${sex}`);
    const out = this.animations(`anim_${sex}`).map(
      c =>
        new THREE.AnimationClip(
          c.name,
          c.duration,
          c.tracks
            .filter(
              t => t.name.endsWith('.quaternion') || t.name === 'Hips.position',
            )
            .map(t => {
              if (!t.name.endsWith('.position')) return t;
              const u = t.clone();
              u.values = u.values.map(v => v * k);
              return u;
            }),
        ),
    );
    const idle = out.find(c => c.name === 'Idle');
    if (idle) out.push(cheer(this.skinned(model), idle));
    this.fitted.set(model, out);
    return out;
  }

  /** World-space geometry + material pairs, for instancing. */
  parts(
    name: string,
  ): {geometry: THREE.BufferGeometry; material: THREE.Material}[] {
    const out: {geometry: THREE.BufferGeometry; material: THREE.Material}[] =
        [],
      s = this.scene(name);
    s.updateMatrixWorld(true);
    s.traverse(o => {
      if (o instanceof THREE.Mesh)
        out.push({
          geometry: loose(o.geometry as THREE.BufferGeometry).applyMatrix4(
            o.matrixWorld,
          ),
          material: o.material as THREE.Material,
        });
    });
    return out;
  }
}
