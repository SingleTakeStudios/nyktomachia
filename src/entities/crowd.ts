import type * as THREE from 'three';
import type {Game} from '../game.ts';

/** `give` is how readily a body moves aside: 0 stands firm, 1 yields completely. */
interface Body {
  pos: THREE.Vector3;
  r: number;
  give: number;
  root: THREE.Object3D | null;
  hero: boolean;
  onFoot: boolean;
}
const PERSON = 0.36;

/** Keeps people, aliens and vehicles from walking through each other. Runs once a frame, after everyone has moved. */
export function separate(g: Game) {
  if (g.cinematic) return;
  const all: Body[] = [],
    me = g.player,
    near = (p: THREE.Vector3) =>
      Math.abs(p.x - me.pos.x) < 90 && Math.abs(p.z - me.pos.z) < 90;
  for (const h of [g.player, g.partner])
    if (!h.vehicle && !h.down)
      all.push({
        pos: h.pos,
        r: PERSON,
        give: h === me ? 0.3 : 1,
        root: h.rig.root,
        hero: h === me,
        onFoot: true,
      });
  for (const n of g.npcs())
    if (!n.down && near(n.pos))
      all.push({
        pos: n.pos,
        r: PERSON,
        give: n.firm ? 0 : 1,
        root: n.rig.root,
        hero: false,
        onFoot: true,
      });
  for (const a of g.aliens.list)
    if (a.alive && !a.spec.fly && near(a.pos))
      all.push({
        pos: a.pos,
        r: a.spec.radius,
        give: a.spec.radius > 1 ? 0 : 0.5,
        root: null,
        hero: false,
        onFoot: false,
      });
  // The second pass has the player give way fully, so somebody pinned against a wall still blocks the path.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i]!,
          b = all[j]!,
          dx = b.pos.x - a.pos.x,
          dz = b.pos.z - a.pos.z,
          gap = a.r + b.r;
        if (
          Math.abs(dx) > gap ||
          Math.abs(dz) > gap ||
          Math.abs(a.pos.y - b.pos.y) > 1.5
        )
          continue;
        const d = Math.hypot(dx, dz),
          o = gap - d;
        if (o <= 0) continue;
        const nx = d > 0.01 ? dx / d : 1,
          nz = d > 0.01 ? dz / d : 0,
          ga = pass && a.hero ? 1 : pass && b.hero ? 0 : a.give,
          gb = pass && b.hero ? 1 : pass && a.hero ? 0 : b.give,
          sum = ga + gb;
        if (sum === 0) continue;
        const ka = (o * ga) / sum,
          kb = (o * gb) / sum,
          side = pass ? 0 : 0.6; // two people who meet head-on both step to their right
        a.pos.x -= nx * ka;
        a.pos.z -= nz * ka;
        b.pos.x += nx * kb;
        b.pos.z += nz * kb;
        if (!a.hero) {
          a.pos.x -= nz * ka * side;
          a.pos.z += nx * ka * side;
        }
        if (!b.hero) {
          b.pos.x += nz * kb * side;
          b.pos.z -= nx * kb * side;
        }
      }
    for (const b of all) {
      outOfVehicles(g, b);
      g.world.collision.resolve(b.pos, b.r, 1.75);
    }
  }
  for (const b of all) b.root?.position.copy(b.pos);
}

/** Pushes someone on foot out of the nearest side of any vehicle they are inside. */
function outOfVehicles(g: Game, b: Body) {
  for (const v of g.vehicles.list) {
    if (v.spec.air && !v.s.grounded) continue; // far above them
    const dx = b.pos.x - v.s.x,
      dz = b.pos.z - v.s.z;
    if (
      Math.abs(dx) > 5 ||
      Math.abs(dz) > 5 ||
      Math.abs(b.pos.y - v.s.y) > v.spec.height
    )
      continue;
    const s = Math.sin(v.s.yaw),
      c = Math.cos(v.s.yaw),
      f = dx * s + dz * c,
      l = dx * c - dz * s,
      far = v.spec.length / 2 + b.r - Math.abs(f),
      wide = v.spec.width / 2 + b.r - Math.abs(l);
    if (far <= 0 || wide <= 0) continue;
    if (wide < far) {
      const k = wide * (l < 0 ? -1 : 1);
      b.pos.x += c * k;
      b.pos.z -= s * k;
    } else {
      const k = far * (f < 0 ? -1 : 1);
      b.pos.x += s * k;
      b.pos.z += c * k;
    }
  }
}
