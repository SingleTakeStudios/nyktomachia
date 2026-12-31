import * as THREE from 'three';
import {lerp, smoothstep} from '../core/math.ts';
import type {Hero} from '../entities/hero.ts';
import type {Scenes} from './scenes.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3();
export const ease = (t: number) => smoothstep(0, 1, t);
/** Moves the camera from one place to another while it watches a point that may also move. Heights are above sea level. */
export const glide =
  (
    s: Scenes,
    from: THREE.Vector3Tuple,
    to: THREE.Vector3Tuple,
    at: THREE.Vector3Tuple,
    at2 = at,
    fov = 50,
  ) =>
  (t: number) => {
    const k = ease(t);
    s.look(
      v.set(
        lerp(from[0], to[0], k),
        lerp(from[1], to[1], k),
        lerp(from[2], to[2], k),
      ),
      w.set(
        lerp(at[0], at2[0], k),
        lerp(at[1], at2[1], k),
        lerp(at[2], at2[2], k),
      ),
      fov,
    );
    s.game.world.prewarmAt(v);
  };
/** A portrait: the camera drifts in front of someone. `side` is metres to their left, `far` metres ahead. */
export const portrait =
  (
    s: Scenes,
    p: {pos: THREE.Vector3; yaw: number},
    far: number,
    side: number,
    high: number,
    fov = 34,
  ) =>
  (t: number) => {
    const f = far - t * 0.35,
      a = side + t * 0.25,
      S = Math.sin(p.yaw),
      C = Math.cos(p.yaw);
    s.look(
      v.set(p.pos.x + S * f + C * a, p.pos.y + high, p.pos.z + C * f - S * a),
      w.set(p.pos.x, p.pos.y + 1.45, p.pos.z),
      fov,
    );
  };
export const hero = (s: Scenes, id: Hero['id']) =>
  s.game.player.id === id ? s.game.player : s.game.partner;
