import * as THREE from 'three';

/** The root of the ship: black cables as thick as a tram, twisted round each other from the hull down into the rock, with light climbing inside them. */
export function buildRoot(high: number): THREE.Object3D {
  const g = new THREE.Group(),
    t = {value: 0},
    skin = new THREE.MeshStandardMaterial({
      color: 0x17111f,
      roughness: 0.38,
      metalness: 0.25,
    });
  skin.onBeforeCompile = s => {
    s.uniforms.t = t;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vR;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = uv;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vR; uniform float t;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'float a = sin(vR.y * 18.85 + vR.x * 90.) * .5 + .5; totalEmissiveRadiance += vec3(.62,.16,1.05) * smoothstep(.9, 1., a) * (.5 + .9 * smoothstep(.6, 1., sin(vR.x * 46. - t * 3.2)));',
      );
  };
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2,
      pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 22; i++) {
      const f = i / 22,
        y = f ** 1.7 * high,
        r = 1.7 + 3.4 * Math.exp(-f * 26) + f * f * 34,
        b = a + f * 13 + Math.sin(f * 31 + k) * 0.25;
      pts.push(new THREE.Vector3(Math.cos(b) * r, y - 1.5, Math.sin(b) * r));
    }
    const m = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, 1.15, 8),
      skin,
    );
    m.castShadow = true;
    m.frustumCulled = false;
    m.onBeforeRender = () => {
      t.value = performance.now() / 1000;
    };
    g.add(m);
  }
  for (let k = 0; k < 11; k++) {
    const a = k * 0.571 + Math.sin(k * 5) * 0.2,
      L = 10 + ((k * 7) % 9),
      m = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            [
              [2, 3.4],
              [L * 0.35, 1.9],
              [L * 0.7, 0.9],
              [L, -0.6],
            ].map(
              ([r, y], i) =>
                new THREE.Vector3(
                  Math.cos(a + i * 0.12) * r!,
                  y! + 1.6,
                  Math.sin(a + i * 0.12) * r!,
                ),
            ),
          ),
          24,
          0.55,
          7,
        ),
        skin,
      );
    m.castShadow = true;
    g.add(m);
  }
  return g;
}
