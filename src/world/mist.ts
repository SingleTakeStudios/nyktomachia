import * as THREE from 'three';
import '../shaders/index.ts'; // its haze comes first, and the fog goes on top
import {DUBAI, ISTANBUL} from '../config.ts';
import {damp} from '../core/math.ts';

/** Fog on the ground, read by every material: density at sea level in `x`, one over its height in `y`, how much brighter than the sky it is in `z`. A plain object, because three.js copies vectors when it sets up a material and would lose the link. In `w`, how much of it is sand. Only Istanbul and Dubai have any. */
export const MIST = {x: 0, y: DUBAI ? 1 / 24 : 1 / 60, z: 0, w: DUBAI ? 1 : 0};
/** How thick it is at each mission of Istanbul's story, and afterwards. */
const THICK = [0.0095, 0.0095, 0.006, 0.0045, 0.0033, 0.002],
  CLEAR = 0.00022;
export const thickness = (mission: number, ship: boolean) =>
  ship ? THICK[Math.min(mission, THICK.length - 1)]! : CLEAR;

if (ISTANBUL || DUBAI) {
  // before any material is compiled. The haze keeps the wording of three.js that is replaced here
  const C = THREE.ShaderChunk as Record<string, string>;
  C.fog_pars_vertex = C.fog_pars_vertex!.replace(
    'varying float vFogDepth;',
    'varying float vFogDepth; varying float vMistY;',
  );
  C.fog_vertex = C.fog_vertex!.replace(
    'vFogDepth = - mvPosition.z;',
    'vFogDepth = - mvPosition.z; vMistY = cameraPosition.y + dot(mvPosition.xyz, viewMatrix[1].xyz);',
  );
  C.fog_pars_fragment = C.fog_pars_fragment!.replace(
    'varying float vFogDepth;',
    'varying float vFogDepth; varying float vMistY;\n#include <nykto_mist>',
  );
  C.fog_fragment = C.fog_fragment!.replace(
    /(gl_FragColor\.rgb = mix\([^;]*;)/,
    '$1 gl_FragColor.rgb = mix(gl_FragColor.rgb, mistCol(fogColor), mistTo(vMistY, vFogDepth));',
  );
  for (const s of Object.values(THREE.ShaderLib) as {
    uniforms: Record<string, THREE.IUniform>;
  }[])
    if (s.uniforms.fogDensity) s.uniforms.uMist = {value: MIST};
}

/** Lets the fog come and go. */
export class Mist {
  want = THICK[0]!;
  /** `indoors`: there is none under the hull or inside the ship. */
  update(dt: number, indoors: boolean) {
    MIST.x = indoors ? 0 : damp(MIST.x, this.want, DUBAI ? 0.6 : 0.35, dt);
    this.glow();
  }
  /** The fog of the ship shines a little: it has drunk the light. */
  private glow() {
    MIST.z = DUBAI ? 0 : 0.17 * Math.min(1, MIST.x / 0.004);
  }
  /** Without waiting. */
  settle() {
    MIST.x = this.want;
    this.glow();
  }
}
