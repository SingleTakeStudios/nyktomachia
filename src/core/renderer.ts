import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {FullScreenQuad, Pass} from 'three/examples/jsm/postprocessing/Pass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type {Quality} from '../world/world.ts';
import {copyVert, copyFrag, gradeVert, gradeFrag} from '../shaders/index.ts';

/** Draws the scene with smoothed edges into a buffer of its own, then hands on a plain copy. Only this step pays for 4x samples, not the effects after it. */
class ScenePass extends Pass {
  scene: THREE.Scene;
  private camera: THREE.Camera;
  private target: THREE.WebGLRenderTarget;
  private copy = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: {t: {value: null}},
      depthTest: false,
      depthWrite: false,
      vertexShader: copyVert,
      fragmentShader: copyFrag,
    }),
  );
  constructor(scene: THREE.Scene, camera: THREE.Camera, samples: number) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.target = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples,
    });
  }
  override setSize(w: number, h: number) {
    this.target.setSize(w, h);
  }
  override render(gl: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget) {
    gl.setRenderTarget(this.target);
    gl.clear();
    gl.render(this.scene, this.camera);
    gl.setRenderTarget(write);
    (this.copy.material as THREE.ShaderMaterial).uniforms.t!.value =
      this.target.texture;
    this.copy.render(gl);
  }
}
/** WebGL renderer + post chain: HDR scene -> bloom -> tone map -> grade (vignette, damage, overdrive). */
export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly grade: ShaderPass;
  private view: ScenePass;
  /** Share of the full resolution in use, lowered while the graphics chip cannot keep up. */ scale = 1;
  private slow = 0;
  private quick = 0;
  private patience = 12;
  private pace = 1 / 60;
  private tried: {scale: number; pace: number} | null = null;
  private hold = 0;
  private home: THREE.Scene;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private quality: Quality;
  private camera: THREE.PerspectiveCamera;

  constructor(
    canvas: HTMLCanvasElement,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    q: Quality,
  ) {
    this.quality = q;
    this.camera = camera;
    this.home = scene;
    this.gl = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 0.82;
    const rt = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });
    this.composer = new EffectComposer(this.gl, rt);
    this.composer.addPass(
      (this.view = new ScenePass(scene, camera, q.pixelRatio >= 1 ? 4 : 0)),
    );
    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(256, 256),
      0.32,
      0.5,
      1.5,
    );
    this.bloom.enabled = q.bloom;
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass({
      uniforms: {
        tDiffuse: {value: null},
        hurt: {value: 0},
        over: {value: 0},
        fade: {value: 0},
        veil: {value: 0},
        rush: {value: 0},
        mute: {value: 0},
      },
      vertexShader: gradeVert,
      fragmentShader: gradeFrag,
    });
    this.composer.addPass(this.grade);
    addEventListener('resize', () => this.resize());
    this.resize();
  }
  /** Shows another scene in place of the island; null goes back. */
  stage(scene: THREE.Scene | null) {
    this.view.scene = scene ?? this.home;
  }
  set(name: 'hurt' | 'over' | 'fade' | 'veil' | 'rush' | 'mute', v: number) {
    this.grade.uniforms[name]!.value = v;
  }
  get(name: 'hurt' | 'over' | 'fade' | 'veil' | 'rush' | 'mute'): number {
    return this.grade.uniforms[name]!.value as number;
  }
  resize() {
    const w = innerWidth,
      h = innerHeight,
      pr =
        Math.min(devicePixelRatio, 2) *
        (this.quality.pixelRatio / 1.5) *
        this.scale;
    this.gl.setPixelRatio(pr);
    this.gl.setSize(w, h);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  /** Watches the real time between frames: a second of slow ones costs some sharpness, and a long smooth spell wins it back. */
  adapt(dt: number) {
    if (dt > 0.12) return;
    this.hold -= dt;
    this.pace += (dt - this.pace) * 0.06;
    if (this.pace > 1 / 50) {
      this.slow += dt;
      this.quick = 0;
    } else {
      this.quick += dt;
      this.slow = Math.max(0, this.slow - dt);
      if (this.quick > 1.5) this.tried = null;
    } // one long frame is a hiccup, not a trend
    if (
      this.slow > 0.8 &&
      this.hold <= 0 &&
      this.tried &&
      this.pace > this.tried.pace * 0.93
    ) {
      this.scale = this.tried.scale;
      this.tried = null;
      this.hold = 60;
    } // fewer pixels did not help, so the limit is elsewhere (a 30 Hz screen, say)
    else if (this.slow > 0.8 && this.hold <= 0 && this.scale > 0.5) {
      this.tried = {scale: this.scale, pace: this.pace};
      this.scale = Math.max(
        0.5,
        this.scale * Math.max(0.75, Math.sqrt(1 / 60 / this.pace)),
      );
      this.patience = Math.min(120, this.patience * 1.6);
    } else if (this.quick > this.patience && this.scale < 1) {
      this.tried = null;
      this.scale = Math.min(1, this.scale * 1.12);
    } else return;
    this.slow = this.quick = 0;
    this.pace = 1 / 60;
    this.resize();
  }
  render() {
    this.composer.render();
  }
}
