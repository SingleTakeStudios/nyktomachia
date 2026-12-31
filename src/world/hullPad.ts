import * as THREE from 'three';
import type {Game} from '../game.ts';
import type {Box} from './collision.ts';
import {SHIP, hullTop} from './mothership.ts';

const A = 0.35,
  D = 13.2 * SHIP.wide,
  X = SHIP.x + Math.sin(A) * D,
  Z = SHIP.z - Math.cos(A) * D,
  Y = hullTop(D) + 7,
  EDGE = 27;
const at = (x: number, z: number) => [X + x, Z + z] as const;
/** The flat spot on top of the mothership where the couple leave the jet. The lift house is at its +z side. `out` is the heading to the near rim. */
export const PAD = {
  x: X,
  y: Y,
  z: Z,
  out: Math.PI - A,
  jet: at(-13, -8),
  exit: at(0, 13),
  fight: at(8, -7),
  size: 34,
} as const;

/** The pad and its lift, as something to stand on. */
export class HullPad {
  readonly group = new THREE.Group();
  private door: THREE.Mesh;
  private solids: Box[] = [];
  private game: Game;
  constructor(game: Game) {
    this.game = game;
    const lamp = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.4, 2.2, 2.1),
      }),
      steel = new THREE.MeshStandardMaterial({
        color: 0x4a4468,
        roughness: 0.6,
        metalness: 0.4,
      }),
      add = (
        g: THREE.BufferGeometry,
        m: THREE.Material,
        x: number,
        y: number,
        z: number,
        yaw = 0,
      ) => {
        const o = new THREE.Mesh(g, m);
        o.position.set(x, y, z);
        o.rotation.y = yaw;
        if (m === steel) o.castShadow = o.receiveShadow = true;
        this.group.add(o);
        return o;
      };
    add(new THREE.CylinderGeometry(30, 34, 12, 48), steel, 0, -6, 0);
    add(
      new THREE.TorusGeometry(23, 0.16, 6, 72).rotateX(Math.PI / 2),
      lamp,
      0,
      0,
      0,
    );
    add(new THREE.BoxGeometry(9, 5.5, 7), steel, 0, 2.75, 20.6);
    this.door = add(
      new THREE.BoxGeometry(3.4, 3, 0.2),
      new THREE.MeshBasicMaterial({color: new THREE.Color(1.1, 0.4, 2.6)}),
      0,
      1.5,
      17,
    );
    for (const k of [-1, 1])
      add(new THREE.BoxGeometry(0.14, 3.4, 0.3), lamp, k * 1.95, 1.7, 17);
    const w = 2 * EDGE * Math.tan(Math.PI / 28) + 0.3;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2,
        x = Math.sin(a) * EDGE,
        z = Math.cos(a) * EDGE;
      add(new THREE.BoxGeometry(w, 0.16, 0.4), steel, x, 1.1, z, a);
      add(new THREE.BoxGeometry(0.2, 1.1, 0.2), steel, x, 0.55, z, a);
      add(new THREE.BoxGeometry(w, 0.05, 0.1), lamp, x, 1.2, z, a);
    }
    this.group.position.set(X, Y, Z);
    this.group.visible = false;
    game.scene.add(this.group);
  }
  /** 0 shut, 1 open. */
  open(k: number) {
    this.door.position.y = 1.5 + k * 3.2;
  }
  set(on: boolean) {
    const col = this.game.world.collision;
    this.group.visible = on;
    this.open(0);
    for (const b of this.solids) b.y0 = b.y1 = -999;
    if (!on) return;
    if (!this.solids.length) {
      this.solids.push(col.addBox(X, Z + 20.6, 9, 7, 0, Y - 1, Y + 5.5));
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        this.solids.push(
          col.addBox(
            X + Math.sin(a) * (EDGE + 0.6),
            Z + Math.cos(a) * (EDGE + 0.6),
            6.6,
            1.4,
            a,
            Y - 1,
            Y + 4,
          ),
        );
      }
    }
    for (const b of this.solids) {
      b.y0 = Y - 1;
      b.y1 = Y + 4;
    }
  }
}
