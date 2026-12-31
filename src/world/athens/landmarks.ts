import * as THREE from 'three';
import type {PropSpot} from '../city.ts';
import type {CollisionWorld} from '../collision.ts';
import {SKIN} from '../realcity/buildings.ts';
import {frame} from '../realcity/ground.ts';
import {Mason, put, turn} from '../realcity/mason.ts';
import places from './places.json' with {type: 'json'};

/** The monuments of Athens. */
export function raiseAthens(
  col: CollisionWorld,
  material: THREE.Material,
  props: PropSpot[],
): THREE.Group {
  const m = new Mason(col),
    on = (p: number[][], back = 0) => {
      const f = frame(p);
      return turn(
        f.x,
        f.z,
        Math.atan2(f.uz, f.ux),
        col.height(f.x, f.z) + back,
      );
    };
  {
    // the Parthenon: the long sides lost their middle in 1687
    const o = on(places.parthenon, 1.3),
      lost: Record<string, number> = {
        '6,0': 0.55,
        '7,0': 0.3,
        '8,0': 0,
        '9,0': 0.45,
        '7,7': 0.7,
        '8,7': 0.35,
        '9,7': 0.5,
      },
      top = m.temple(
        o,
        69.5,
        30.9,
        17,
        8,
        0.95,
        10.4,
        (i, j) => lost[`${i},${j}`] ?? 1,
      );
    m.gable(o, -33.6, top, 30.9, 4.1, 1.6);
    m.gable(o, 33.6, top, 13, 1.7, 1.4);
    for (const s of [-1, 1])
      for (let j = 0; j < 6; j++)
        m.column(o, s * 27, (j - 2.5) * 4, 0.15, 0.82, 10);
    for (const s of [-1, 1]) {
      m.block(o, -14, s * 10.4, 0.15, 20, 8.4, 1.2, true);
      m.block(o, 13, s * 10.4, 0.15, 17, s > 0 ? 5.2 : 6.6, 1.2, true);
    }
    m.block(o, -23.5, 0, 0.15, 1.2, 9.2, 20, true);
    for (let i = 0; i < 26; i++)
      m.block(
        o,
        Math.sin(i * 7.3) * 33,
        (i % 2 ? 1 : -1) * (19 + Math.abs(Math.sin(i * 3.1)) * 9),
        -1.4,
        1.2 + Math.abs(Math.sin(i)) * 1.6,
        0.9,
        1.1,
        true,
      ); // drums and blocks waiting to go back up
  }
  {
    const o = on(places.erechtheion, 0.4);
    m.block(o, 0, 0, 0, 22.8, 1, 13);
    for (const s of [-1, 1]) m.block(o, 0, s * 5.4, 1, 20, 7, 0.9, true);
    m.block(o, -9.6, 0, 1, 0.9, 7, 11, true);
    for (let j = 0; j < 6; j++)
      m.column(o, 10.6, (j - 2.5) * 2.05, 1, 0.38, 6.6);
    m.block(o, 10.6, 0, 7.8, 1, 1.1, 12);
    m.block(o, 0, 0, 8, 20, 0.7, 11.6);
    for (let j = 0; j < 4; j++) m.column(o, -7 + j * 1.8, 8.2, 1.6, 0.3, 2.6);
    m.block(o, -4.3, 7.6, 0, 7, 1.6, 3.4);
    m.block(o, -4.3, 7.6, 4.5, 7, 0.7, 3.4);
  }
  {
    // the gate of the rock: walk between its columns
    const o = turn(-700, 472, -0.12, col.height(-694, 472) + 0.1);
    for (const a of [-9, 9]) {
      for (const j of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5])
        m.column(o, a, j * 3.7 + Math.sign(j) * 0.8, 0, 0.75, 8.6);
      m.block(o, a, 0, 9, 1.8, 2, 23);
      m.gable(o, a, 11, 23, 2.7, 1.4);
    }
    for (const s of [-1, 1]) m.block(o, 0, s * 11.4, 0, 20, 9, 1.1, true);
    for (const s of [-1, 1]) m.block(o, -14, s * 16, 0, 9, 6.4, 8.6, true);
    const n = turn(-722, 494, 0.35, col.height(-722, 494));
    m.block(n, 0, 0, -2, 8.6, 2.4, 6);
    for (const a of [-3.4, 3.4])
      for (let j = 0; j < 4; j++) m.column(n, a, (j - 1.5) * 1.5, 0.4, 0.27, 4);
    m.block(n, 0, 0, 0.4, 4.4, 4.1, 5, true);
    m.block(n, 0, 0, 4.5, 8.2, 0.9, 5.6); // Athena Nike
  }
  {
    const o = on(places.hephaestus, 0.8),
      top = m.temple(o, 31.8, 13.7, 13, 6, 0.51, 5.7, () => 1);
    m.block(o, 0, 0, 0.15, 19, 6.4, 7.6, true);
    m.gable(o, -15.4, top, 13.8, 2.2, 0.8);
    m.gable(o, 15.4, top, 13.8, 2.2, 0.8);
    m.roof(o, 0, top, 31.8, 14.2, 2.25);
  }
  {
    // the Odeon of Herodes Atticus: marble rows in a half circle, and the tall Roman wall with its arches
    const f = frame(places.odeon),
      o = turn(f.x, f.z, 0.16, col.height(f.x, f.z) - 1);
    for (let k = 0; k < 9; k++) {
      const r = 11 + k * 2.9;
      for (let i = 0; i < 18; i++) {
        const a = Math.PI + ((i + 0.5) / 18) * Math.PI,
          w = turn(
            ...put(o, Math.cos(a) * r, Math.sin(a) * r),
            0.16 + a + Math.PI / 2,
            o.y,
          );
        m.block(
          w,
          0,
          0,
          -3,
          (Math.PI * r) / 18 + 0.3,
          3.4 + k * 1.15,
          3,
          k === 8 || k === 0,
        );
      }
    }
    for (let i = -4; i <= 4; i++) {
      m.block(
        o,
        i * 8.4,
        5,
        -4,
        3.4,
        23 - Math.abs(i) * 1.6,
        2.4,
        true,
        SKIN.marble,
      );
      if (i < 4)
        for (const y of [4.6, 11, 17.2 - Math.abs(i + 0.5) * 0.9])
          m.block(o, i * 8.4 + 4.2, 5, y, 5.2, 1.7, 2.2);
    }
  }
  {
    // Olympian Zeus: fifteen giants left of a hundred and four
    const o = on(places.zeus, 0.2),
      at = (i: number, j: number) => [38 - i * 5.5, -17 + j * 5.5] as const;
    m.block(o, 0, 0, -1.6, 108, 1.7, 42);
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [0, 2],
      [1, 2],
      [2, 2],
      [3, 2],
      [1, 3],
    ] as const)
      m.column(o, ...at(i, j), 0.1, 0.95, 17);
    for (const j of [0, 1])
      for (let i = 0; i < 3; i++)
        m.block(o, 38 - (i + 0.5) * 5.5, at(0, j)[1], 17.6, 5.6, 1.5, 1.5);
    for (const [a, b] of [
      [-28, 16],
      [-33.5, 16],
    ] as const)
      m.column(o, a, b, 0.1, 0.95, 17);
    for (let i = 0; i < 12; i++)
      m.block(o, -22 + i * 1.35, 9 + i * 0.06, 0.1, 0.8, 1.9, 1.9, true); // the one that fell in 1852, like a sliced loaf
  }
  {
    const o = on(places.arch),
      w = 13.5;
    o.c = Math.cos(1.3);
    o.s = Math.sin(1.3);
    for (const s of [-1, 1])
      m.block(o, s * (w / 2 - 1.9), 0, 0, 3.8, 8, 2.3, true);
    m.block(o, 0, 0, 6.6, w, 1.6, 2.3);
    for (const a of [-5.6, -2.2, 2.2, 5.6]) m.column(o, a, 0, 8.2, 0.36, 5.6);
    m.block(o, 0, 0, 14, w, 0.9, 2.2);
    m.gable(turn(o.x, o.z, 1.3 + Math.PI / 2, o.y), 0, 14.9, 5, 1.9, 1.6);
  }
  {
    const o = on(places.philopappos);
    m.block(o, 0, 0, -0.5, 10, 3.6, 3.4, true);
    m.block(o, -1.2, 0, 3.1, 7.4, 6.6, 1.9, true);
    for (const a of [-4.4, -1.4, 1.8]) m.column(o, a, 1.2, 3.1, 0.3, 5.2);
    m.block(o, -1.2, 0.2, 9.7, 7.6, 0.8, 2.6);
  }
  {
    const p = frame(places.parliament),
      o = turn(p.x, p.z, Math.atan2(p.uz, p.ux), col.height(p.x, p.z));
    for (const s of [-1, 1]) {
      const [x, z] = put(o, s * 0, s * 0);
      if (s > 0) {
        const w = turn(x - 47, z + 4, 1.32, col.height(x - 50, z + 4));
        for (let j = 0; j < 10; j++)
          m.column(w, (j - 4.5) * 2.7, 0, 0.6, 0.45, 7.4);
        m.block(w, 0, 0, 0, 28, 0.6, 3.4);
        m.block(w, 0, -0.4, 8.2, 28, 1.4, 3);
      }
    }
  }
  {
    const [x, z] = places.points.chapel as [number, number],
      y = col.height(x, z);
    for (let i = props.length - 1; i >= 0; i--)
      if (Math.hypot(props[i]!.x - x, props[i]!.z - z) < 11) props.splice(i, 1); // no pine through its roof
    props.push({kind: 'church_brick', x, z, yaw: 0.5, scale: 1});
    col.addBox(x, z, 7.4, 14.4, 0.5, y - 3, y + 8);
  }
  return m.finish(material);
}
