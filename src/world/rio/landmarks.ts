import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {Mason, put, turn, type Plot} from '../realcity/mason.ts';
import {raiseSpans} from '../realcity/spans.ts';

const P = SKIN.plain,
  G = SKIN.glass,
  STONE = [206, 204, 194],
  CONCRETE = [186, 182, 172],
  STEEL = [84, 90, 96],
  TONES = [
    [214, 60, 48],
    [244, 196, 54],
    [40, 130, 90],
    [50, 110, 180],
    [238, 236, 226],
    [232, 120, 50],
  ] as const;
/** The three stations of the cable car: the beach, the first hill, the top. */
export const STATIONS = [
  [1332, -12],
  [1530, -552],
  [2440, -735],
] as const;

/** What no map can draw in Rio: the cable car to the Sugarloaf, the statue with its arms open, and the umbrellas and goals on the sand. */
export function raiseRio(
  col: CollisionWorld,
  material: THREE.Material,
  props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z));
  raiseSpans(m, col, CONCRETE);
  STATIONS.forEach(([x, z], i) => station(m, at(x, z, i === 2 ? 0.2 : 1.1), i));
  statue(m, turn(-3128, -454, 0, 0));
  for (let i = 0; i < 90; i++) {
    const t = i / 90,
      x = 1150 - t * 1900,
      z = 905 + t * t * 900 + t * 330 + ((i * 37) % 29) - 6,
      y = col.ground(x, z);
    if (y < 1.5 || y > 4 || Math.hypot(x - 465, z - 1258) < 235) continue;
    towel(m, turn(x, z, i, y), TONES[i % 6]!);
    props.push({
      kind: i % 5 === 2 ? 'parasol2' : 'parasol',
      x,
      z,
      yaw: i,
      scale: 1,
    });
    if (i % 9 === 4) goal(col, props, x + 14, z + 6);
  }
  return m.finish(material);
}
function station(m: Mason, o: Plot, i: number) {
  m.paint(CONCRETE);
  m.block(o, 0, 0, -3, 20, 11, 13, true, P);
  m.paint([120, 160, 176]);
  m.block(o, 0, 0, 3.2, 20.4, 3.4, 13.4, false, G);
  m.paint(CONCRETE);
  m.block(o, 0, 0, 8, 24, 0.8, 16, false, P);
  m.paint(STEEL);
  for (const s of [-1, 1]) m.block(o, 0, s * 3, 8.8, 14, 3.2, 0.6, false, P);
  if (i === 2) {
    m.paint([232, 232, 226]);
    m.drum(o, 0, -11, -4, 9, 9, 5, P, 5);
  }
}
/** Thirty metres of soapstone on a mountain that lies just beyond the wall. Its face is turned to the bay. */
function statue(m: Mason, o: Plot) {
  const y = 690;
  m.paint([96, 104, 84]);
  m.drum(o, 0, 0, 380, 300, 26, y - 380, P);
  m.paint(STONE);
  m.block(o, 0, 0, y - 2, 9, 11, 9, false, P);
  m.cone(o, 0, 0, y + 8, 4.6, 2.6, 22, P);
  m.block(o, 0, 0, y + 25, 3.4, 3.2, 28, false, P);
  m.block(o, 0, 0, y + 24.4, 3, 1, 22, false, P);
  m.drum(o, 0.4, 0, y + 30, 1.7, 1.5, 4.4, P);
  m.cone(o, 0.4, 0, y + 34.4, 1.5, 0.3, 1.2, P);
}
/** A towel in the shade. The umbrella over it is a model. */
function towel(m: Mason, o: Plot, c: readonly number[]) {
  m.paint(c as number[]);
  m.block(o, 1, 0.3, 0, 1.7, 0.06, 0.7, false, P);
}
/** A model. Its posts stop a car; the net is only looked at. */
function goal(col: CollisionWorld, props: PropSpot[], x: number, z: number) {
  const y = col.ground(x, z),
    o = turn(x, z, 1.1, y);
  for (const s of [-1, 1]) {
    const [a, b] = put(o, 0, s * 2.65);
    col.addBox(a, b, 0.12, 0.12, -1.1, y - 0.5, y + 2.2);
  }
  props.push({kind: 'goal', x, z, yaw: -1.1, scale: 1});
}
