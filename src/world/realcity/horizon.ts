import * as THREE from 'three';
import {clamp, hash2, lerp, noise2, smoothstep} from '../../core/math.ts';
import {TBILISI} from '../../config.ts';
import {MIST} from '../mist.ts';
import {snowy} from '../snow.ts';
import {cityMap} from './map.ts';

/** The country around the map: more city, the hills, and the sea. */
export function horizon(height: (x: number, z: number) => number): THREE.Group {
  const m = cityMap(),
    low = m.shore ? -2 : 0 /* under the real sea, where there is one */,
    half = m.size / 2,
    [N, S] = m.far,
    far = (x: number, z: number) => {
      const u = clamp((x / S + 0.5) * (N - 1), 0, N - 1.001),
        v = clamp((z / S + 0.5) * (N - 1), 0, N - 1.001),
        i = Math.floor(u),
        j = Math.floor(v),
        a = u - i,
        b = v - j,
        h = m.farHeight,
        q = j * N + i;
      return lerp(
        lerp(h[q]!, h[q + 1]!, a),
        lerp(h[q + N]!, h[q + N + 1]!, a),
        b,
      );
    };
  const land = (x: number, z: number) => {
    const out = Math.max(Math.abs(x), Math.abs(z)) - half;
    return out <= 0
      ? height(x, z) - 1.5
      : lerp(
          height(clamp(x, -half, half), clamp(z, -half, half)) - 1.5,
          far(x, z),
          smoothstep(0, 700, out),
        );
  };
  const rings = [
      half - 20,
      half,
      half + 60,
      half + 160,
      half + 320,
      half + 560,
      half + 900,
      half + 1400,
      5000,
      6200,
      7800,
      9800,
      12500,
      16000,
      20500,
      26000,
      28500,
    ],
    K = 96,
    P: number[] = [],
    C: number[] = [],
    I: number[] = [],
    c = new THREE.Color(),
    t = new THREE.Color();
  for (const r of rings)
    for (let i = 0; i < K * 4; i++) {
      const side = Math.floor(i / K),
        f = ((i % K) / K) * 2 - 1,
        [x, z] =
          side === 0
            ? [f * r, -r]
            : side === 1
              ? [r, f * r]
              : side === 2
                ? [-f * r, r]
                : [-r, -f * r],
        h = r === half - 20 ? height(x, z) - 14 : land(x, z),
        sea = !m.ice && !TBILISI /* far from any sea */ && h <= 1.5,
        n = noise2(x / 330, z / 330, 6),
        wild = clamp((h - 210 + n * 60) / 90, 0, 1);
      P.push(x, sea ? low : h, z);
      c.setHex(0xa39d92)
        .lerp(t.setHex(0x7d7a72), 0.5 + n * 0.5)
        .lerp(t.setHex(0x4e5438), wild)
        .lerp(t.setHex(0x8a8578), clamp((h - 620) / 500, 0, 0.7));
      if (sea) c.setHex(0x1d3a50);
      C.push(c.r, c.g, c.b);
    }
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < K * 4; i++) {
      const a = k * K * 4 + i,
        b = k * K * 4 + ((i + 1) % (K * 4)),
        d = a + K * 4,
        e = b + K * 4;
      I.push(a, b, d, b, e, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const out = new THREE.Group(),
    ground = new THREE.Mesh(
      g,
      snowy(
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.95,
          side: THREE.DoubleSide,
        }),
      ),
    );
  ground.frustumCulled = false;
  out.add(ground);
  const at: THREE.Matrix4[] = [],
    hue: THREE.Color[] = [],
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0);
  for (let i = -88; i < 88; i++)
    for (let j = -88; j < 88; j++) {
      const x = i * 54 + (hash2(i, j, 1) % 20),
        z = j * 54 + (hash2(j, i, 2) % 20),
        d = Math.max(Math.abs(x), Math.abs(z));
      if (d < half + 6 || d > half + 2100) continue;
      const h = land(x, z),
        v = (hash2(i, j, 3) % 100) / 100;
      if (h < 4 || h > 230 || v < 0.12) continue;
      const tall = 9 + v * 17;
      at.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, h - 3, z),
          q.setFromAxisAngle(
            up,
            Math.floor(x / 700) * 0.4 + Math.floor(z / 600) * 0.3,
          ),
          new THREE.Vector3(22 + v * 24, tall + 3, 20 + ((v * 71) % 1) * 24),
        ),
      );
      hue.push(
        new THREE.Color(0xd8d0c0).multiplyScalar(0.62 + ((v * 37) % 1) * 0.3),
      );
    }
  const box = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    snowy(new THREE.MeshStandardMaterial({roughness: 0.9})),
    at.length,
  );
  at.forEach((a, i) => {
    box.setMatrixAt(i, a);
    box.setColorAt(i, hue[i]!);
  });
  box.frustumCulled = false;
  out.add(box);
  if (m.rim) out.add(skyline(m.rim));
  return out;
}
/** Mountains beyond the horizon, as silhouettes in the haze. From Thessaloniki, Olympus stands across the gulf. */
function skyline(rim: Int16Array): THREE.Group {
  const g = new THREE.Group(),
    n = rim.length / 2;
  for (const layer of [1, 0]) {
    const R = 27000 + layer * 1200,
      p: number[] = [],
      c: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        h = (rim[layer * n + (i % n)]! / 1e4) * R;
      for (const y of [-60, h * 0.72, h]) {
        p.push(Math.sin(a) * R, y, -Math.cos(a) * R);
        const snow = layer && y > 430 ? 1.16 : y < 0 ? 1 : 0.94;
        c.push(snow, snow, snow);
      }
      if (i < n)
        for (const k of [0, 1]) {
          const q = i * 3 + k;
          idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        fog: false,
        side: THREE.DoubleSide,
      }),
      o = new THREE.Mesh(geo, mat),
      blue = new THREE.Color(),
      pale = new THREE.Color();
    o.frustumCulled = false;
    o.renderOrder = -5 - layer; // the haze is the sky's, a little darker and bluer
    o.onBeforeRender = (_r, scene, cam) => {
      const f = (scene as THREE.Scene).fog;
      if (f)
        mat.color
          .copy(f.color)
          .lerp(
            blue.setRGB(f.color.r * 0.42, f.color.g * 0.5, f.color.b * 0.66),
            layer ? 0.6 : 0.75,
          )
          .lerp(
            pale
              .copy(f.color)
              .add(blue.setRGB(0.92, 0.97, 1.08).multiplyScalar(MIST.z)),
            1 -
              Math.exp(
                ((-MIST.x / MIST.y) *
                  Math.exp(-Math.max(cam.position.y, 0) * MIST.y)) /
                  0.02,
              ),
          );
    };
    g.add(o);
  }
  return g;
}
