import * as THREE from 'three';
import type { PropSpot } from '../city.ts';
import type { CollisionWorld } from '../collision.ts';
import { SKIN } from '../realcity/buildings.ts';
import { Mason, turn, type Plot } from '../realcity/mason.ts';
import { raiseSpans } from '../realcity/spans.ts';

const P = SKIN.plain, G = SKIN.glass, STONE = [206, 204, 194], CONCRETE = [186, 182, 172], STEEL = [84, 90, 96], GOLD = [226, 172, 52], WOOD = [146, 104, 66], TONES = [[214, 60, 48], [244, 196, 54], [40, 130, 90], [50, 110, 180], [238, 236, 226], [232, 120, 50]] as const;
/** The three stations of the cable car: the beach, the first hill, the top. */
export const STATIONS = [[1332, -12], [1530, -552], [2440, -735]] as const;

/** What no map can draw in Rio: the cable car to the Sugarloaf, the statue with its arms open, and the umbrellas and goals on the sand. */
export function raiseRio(col: CollisionWorld, material: THREE.Material, _props: PropSpot[]): THREE.Group {
  const m = new Mason(col), at = (x: number, z: number, yaw = 0) => turn(x, z, yaw, col.ground(x, z)); raiseSpans(m, col, CONCRETE);
  const ends = STATIONS.map(([x, z], i) => { const o = at(x, z, i === 2 ? 0.2 : 1.1); station(m, o, i); return new THREE.Vector3(x, o.y + 11.5, z); }); statue(m, turn(-3128, -454, 0, 0));
  for (let i = 0; i < 90; i++) { const t = i / 90, x = 1150 - t * 1900, z = 905 + t * t * 900 + t * 330 + ((i * 37) % 29) - 6, y = col.ground(x, z); if (y < 1.5 || y > 4 || Math.hypot(x - 465, z - 1258) < 235) continue; umbrella(m, turn(x, z, i, y), TONES[i % 6]!); if (i % 9 === 4) goal(m, turn(x + 14, z + 6, 1.1, y)); }
  const g = m.finish(material); g.add(cable(ends[0]!, ends[1]!, 14), cable(ends[1]!, ends[2]!, 30)); return g;
}
function station(m: Mason, o: Plot, i: number) { m.paint(CONCRETE); m.block(o, 0, 0, -3, 20, 11, 13, true, P); m.paint([120, 160, 176]); m.block(o, 0, 0, 3.2, 20.4, 3.4, 13.4, false, G); m.paint(CONCRETE); m.block(o, 0, 0, 8, 24, 0.8, 16, false, P); m.paint(STEEL); for (const s of [-1, 1]) m.block(o, 0, s * 3, 8.8, 14, 3.2, 0.6, false, P); if (i === 2) { m.paint([232, 232, 226]); m.drum(o, 0, -11, -4, 9, 9, 5, P, 5); } }
/** Two ropes that sag, and a cabin of glass on each. */
function cable(a: THREE.Vector3, b: THREE.Vector3, sag: number): THREE.Group {
  const g = new THREE.Group(), rope = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.6 }), pane = new THREE.MeshStandardMaterial({ color: 0x9fc4d4, roughness: 0.15, metalness: 0.4, emissive: 0xffe0a0, emissiveIntensity: 0.25 }), d = new THREE.Vector3().subVectors(b, a), side = new THREE.Vector3(-d.z, 0, d.x).normalize();
  for (const s of [-1, 1]) { const at = (t: number) => a.clone().addScaledVector(d, t).addScaledVector(side, s * 3).setY(a.y + d.y * t - sag * 4 * t * (1 - t)), line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => at(i / 20))), 60, 0.12, 5), rope); g.add(line); const p = at(s > 0 ? 0.42 : 0.62), car = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 12).scale(1.5, 0.75, 1), pane), arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 6), rope); arm.position.copy(p).y -= 2; car.position.copy(p).y -= 5; car.rotation.y = Math.atan2(-d.z, d.x); g.add(arm, car); } return g;
}
/** Thirty metres of soapstone on a mountain that lies just beyond the wall. Its face is turned to the bay. */
function statue(m: Mason, o: Plot) { const y = 690; m.paint([96, 104, 84]); m.drum(o, 0, 0, 380, 300, 26, y - 380, P); m.paint(STONE); m.block(o, 0, 0, y - 2, 9, 11, 9, false, P); m.cone(o, 0, 0, y + 8, 4.6, 2.6, 22, P); m.block(o, 0, 0, y + 25, 3.4, 3.2, 28, false, P); m.block(o, 0, 0, y + 24.4, 3, 1, 22, false, P); m.drum(o, 0.4, 0, y + 30, 1.7, 1.5, 4.4, P); m.cone(o, 0.4, 0, y + 34.4, 1.5, 0.3, 1.2, P); }
function umbrella(m: Mason, o: Plot, c: readonly number[]) { m.paint(WOOD); m.block(o, 0, 0, -0.2, 0.06, 2.4, 0.06, false, P); m.paint(c as number[]); m.cone(o, 0, 0, 1.95, 1.35, 0.05, 0.5, P); m.paint(GOLD); m.block(o, 1, 0.3, 0, 1.7, 0.28, 0.6, false, P); }
function goal(m: Mason, o: Plot) { m.paint([240, 240, 236]); for (const s of [-1, 1]) m.block(o, 0, s * 2.6, 0, 0.12, 2.2, 0.12, true, P); m.block(o, 0, 0, 2.1, 0.12, 0.12, 5.3, false, P); }
