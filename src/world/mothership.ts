import * as THREE from 'three';
import type {Assets} from '../core/assets.ts';
import {SPEC} from '../config.ts';
import {clamp, lerp} from '../core/math.ts';
import {site} from './layout.ts';
import {mothershipColor} from '../shaders/index.ts';

export interface Hull {
  x: number;
  y: number;
  z: number;
  wide: number;
  tall: number;
  r: number;
}
/** The ship hangs over the landing zone and reaches from the observatory to the east coast. `wide` and `tall` stretch the model, `y` is the height of its rim and `r` its radius, in metres. */
export const SHIP: Hull = {
  x: site('landing').x,
  z: site('landing').z,
  ...SPEC.ship,
}; // the ones over the cities are smaller
/** The second ship of the island, out at sea on the way to Athens. It holds the plasma wall, and is the same model at 62%. */
export const FAR: Hull = {
  x: -7200,
  y: 10000,
  z: -3480,
  wide: SHIP.wide * 0.62,
  tall: SHIP.tall * 0.62,
  r: SHIP.r * 0.62,
};
type Profile = readonly (readonly [number, number])[];
/** Hull heights by radius, in model units. The same numbers shape the model in tools/blender/build_models.py. */
const TOP: Profile = [
    [0, 6],
    [13, 4.7],
    [22, 3.3],
    [31, 2],
    [40, 0.9],
    [45, 0.3],
  ],
  BELOW: Profile = [
    [0, -5.6],
    [7, -4.7],
    [12, -3.8],
    [22.2, -3],
    [35.2, -1.7],
    [44.6, -0.6],
    [45, 0.3],
  ];
const at = (p: Profile, r: number) => {
  for (let i = 1; i < p.length; i++)
    if (r <= p[i]![0]) {
      const a = p[i - 1]!,
        b = p[i]!;
      return lerp(a[1], b[1], (r - a[0]) / (b[0] - a[0]));
    }
  return p[p.length - 1]![1];
};
/** Metres above the sea of the hull's upper and lower skin, `d` metres from its axis. */
export const hullTop = (d: number, h: Hull = SHIP) =>
  h.y + at(TOP, d / h.wide) * h.tall;
export const hullBelow = (d: number, h: Hull = SHIP) =>
  h.y + at(BELOW, d / h.wide) * h.tall;
/** How deep a place is in the ship's shadow: 0 in the open, 1 well under the hull. */
export const underShip = (x: number, y: number, z: number) =>
  y > SHIP.y
    ? 0
    : clamp((SHIP.r + 250 - Math.hypot(x - SHIP.x, z - SHIP.z)) / 900, 0, 1);

/** The mothership at its real size. Plates and lit windows are drawn by the shader, because at this scale the model alone would look bare. */
export function buildMothership(assets: Assets): THREE.Object3D {
  const ship = assets.model('mothership'),
    skin = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.35,
      side: THREE.DoubleSide,
    }),
    glow = new THREE.MeshBasicMaterial({vertexColors: true, fog: true});
  glow.color.setScalar(1.5);
  const plates = {value: assets.texture('plates')},
    toShip = {value: new THREE.Matrix4()};
  ship.updateMatrixWorld(true);
  skin.onBeforeCompile = s => {
    s.uniforms.toShip = toShip;
    s.uniforms.plates = plates; // compressed models store their points in units of their own
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vP; uniform mat4 toShip;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvP = (toShip * vec4(position, 1.)).xyz * vec3(${SHIP.wide.toFixed(1)}, ${SHIP.tall.toFixed(1)}, ${SHIP.wide.toFixed(1)});`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vP; uniform sampler2D plates; vec3 gLamp = vec3(0.), gSlope = vec3(0.);\n#include <nykto_noise>',
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' + mothershipColor,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(gSlope, 0.)).xyz);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += gLamp + diffuseColor.rgb * vec3(.30, .22, .42);',
      );
  };
  ship.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const lit = o.material instanceof THREE.MeshStandardMaterial;
    o.material = lit ? skin : glow;
    if (lit) toShip.value.copy(o.matrixWorld);
    o.castShadow = o.receiveShadow = false;
    o.frustumCulled = false;
  });
  ship.scale.set(SHIP.wide, SHIP.tall, SHIP.wide);
  ship.position.set(SHIP.x, SHIP.y, SHIP.z);
  return ship;
}
/** One of the small ships over the cities, in the same units as the big one, so that the hull heights above hold for it too. */
export function buildSmallShip(assets: Assets): THREE.Object3D {
  const ship = assets.model('smallship');
  ship.traverse(o => {
    o.castShadow = o.receiveShadow = false;
    o.frustumCulled = false;
  });
  return ship;
}
