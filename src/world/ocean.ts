import * as THREE from 'three';
import {HALF_WORLD} from '../config.ts';
import {MIST} from './mist.ts';
import type {Sky} from './sky.ts';
import {CELL, GRID} from './worldgen.ts';
import {oceanVert, oceanFrag} from '../shaders/index.ts';

/** Camera-following sea with depth-tinted shallows and animated shore foam, both read from the terrain height texture. */
export class Ocean {
  readonly mesh: THREE.Mesh;
  private u: Record<string, THREE.IUniform>;
  constructor(heightTex: THREE.Texture, sky: Sky) {
    this.u = {
      uH: {value: heightTex},
      time: {value: 0},
      sunDir: {value: sky.sunDir},
      sunCol: {value: sky.sun.color},
      hor: {value: sky.fog.color},
      top: {value: sky.hemi.color},
      night: {value: 0},
      dens: {value: sky.fog.density},
      mud: {value: 0},
      uMist: {value: MIST},
    };
    const g = new THREE.CircleGeometry(26000, 128);
    g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        defines: {
          GRID,
          HALF_WORLD: HALF_WORLD.toFixed(1),
          CELL: CELL.toFixed(1),
        },
        uniforms: this.u,
        transparent: true,
        depthWrite: true,
        vertexShader: oceanVert,
        fragmentShader: oceanFrag,
      }),
    );
    this.mesh.renderOrder = 2;
    this.mesh.frustumCulled = false;
  }
  /** `level`: how high it stands; a flood is brown. */
  update(dt: number, cam: THREE.Vector3, sky: Sky, level = 0) {
    this.u.time!.value += dt;
    this.u.night!.value = sky.night;
    this.u.dens!.value = sky.fog.density;
    this.mesh.position.set(cam.x, level, cam.z);
    this.u.mud!.value = Math.min(1, level / 4);
  }
}
