import * as THREE from 'three';
import {Rng, hash2} from '../core/math.ts';
import type {CollisionWorld} from './collision.ts';
import {CHAPELS, MILLS, SITES, TOWNS, townOrigin, type Town} from './layout.ts';
import {facadePars, facadeColor} from '../shaders/index.ts';

/** Surface kinds understood by the facade shader. */
const PLAIN = 0,
  PUNCHED = 1,
  SHOP = 2;
export interface PropSpot {
  kind: string;
  x: number;
  z: number;
  yaw: number;
  scale: number;
}

/** Mostly whitewash, with a few neoclassical ochres and roses. */
const WALLS = [
  0xfbf9f2, 0xfbf9f2, 0xf7f3e8, 0xfdfbf6, 0xf3ecdc, 0xf0d6a2, 0xeec3a4,
  0xdfe9ee,
];
const AWNINGS = [0x1f63b5, 0x2f7f9e, 0x1f63b5, 0xc4623f, 0x4f7a4a];

/** Collects boxes into per-tile merged meshes, so all of Chora costs a few dozen draw calls. */
class FacadeBuilder {
  private tiles = new Map<
    string,
    {p: number[]; n: number[]; c: number[]; f: number[]}
  >();
  private col = new THREE.Color();
  box(
    x: number,
    y0: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    side = PLAIN,
    seed = 0,
    top = PLAIN,
    topColor?: number,
  ) {
    const k = `${Math.floor(x / 320)},${Math.floor(z / 320)}`;
    let t = this.tiles.get(k);
    if (!t) this.tiles.set(k, (t = {p: [], n: [], c: [], f: []}));
    const X = w / 2,
      Z = d / 2,
      y1 = y0 + h;
    const face = (
      v: number[][],
      n: number[],
      u: number,
      kind: number,
      color2: number,
    ) => {
      this.col.set(color2);
      const uv = [
        [0, 0],
        [u, 0],
        [u, h],
        [0, h],
      ];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        t.p.push(x + v[i]![0]!, v[i]![1]!, z + v[i]![2]!);
        t.n.push(...n);
        t.c.push(this.col.r, this.col.g, this.col.b);
        t.f.push(uv[i]![0]!, uv[i]![1]!, kind, seed);
      }
    };
    face(
      [
        [-X, y0, Z],
        [X, y0, Z],
        [X, y1, Z],
        [-X, y1, Z],
      ],
      [0, 0, 1],
      w,
      side,
      color,
    );
    face(
      [
        [X, y0, -Z],
        [-X, y0, -Z],
        [-X, y1, -Z],
        [X, y1, -Z],
      ],
      [0, 0, -1],
      w,
      side,
      color,
    );
    face(
      [
        [X, y0, Z],
        [X, y0, -Z],
        [X, y1, -Z],
        [X, y1, Z],
      ],
      [1, 0, 0],
      d,
      side,
      color,
    );
    face(
      [
        [-X, y0, -Z],
        [-X, y0, Z],
        [-X, y1, Z],
        [-X, y1, -Z],
      ],
      [-1, 0, 0],
      d,
      side,
      color,
    );
    face(
      [
        [-X, y1, Z],
        [X, y1, Z],
        [X, y1, -Z],
        [-X, y1, -Z],
      ],
      [0, 1, 0],
      w,
      top,
      topColor ?? color,
    );
    if (y0 > 1)
      face(
        [
          [-X, y0, -Z],
          [X, y0, -Z],
          [X, y0, Z],
          [-X, y0, Z],
        ],
        [0, -1, 0],
        w,
        PLAIN,
        color,
      );
  }
  build(material: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    for (const t of this.tiles.values()) {
      const b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3));
      b.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3));
      b.setAttribute('color', new THREE.Float32BufferAttribute(t.c, 3));
      b.setAttribute('facade', new THREE.Float32BufferAttribute(t.f, 4));
      const m = new THREE.Mesh(b, material);
      m.castShadow = m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      g.add(m);
    }
    return g;
  }
}

/** Solid parts of the houses that are not built like the others: middle, width, depth and height, seen from the front (+z). */
const WALLED: Record<
  string,
  readonly (readonly [x: number, z: number, w: number, d: number, h: number])[]
> = {
  house_d: [
    [-2.5, -1.8, 5, 5.9, 4.4],
    [2.35, -1.8, 4, 6.4, 4.4],
  ],
  house_e: [
    [0, 0, 5.5, 6.3, 8],
    [4.8, 2.2, 2, 2.2, 1.6],
  ],
  house_f: [[0, 0, 16, 6.6, 9.8]],
};
/** Generates every town: buildings, collision volumes, and the list of street props for the Scatter system. */
export class City {
  readonly group: THREE.Group;
  readonly props: PropSpot[] = [];
  readonly night = {value: 0};
  /** Share of the lit windows that still have power. */ readonly power = {
    value: 1,
  };
  private b = new FacadeBuilder();
  private col: CollisionWorld;

  constructor(col: CollisionWorld) {
    this.col = col;
    for (const t of TOWNS) this.town(t);
    this.rural();
    this.group = this.b.build(this.material());
  }

  private town(t: Town) {
    const o = townOrigin(t),
      walk = t.roadHalf + 3.6;
    for (let r = 0; r < t.rows; r++)
      for (let c = 0; c < t.cols; c++) {
        const rng = new Rng(hash2(c, r, t.x | 0)),
          cx = o.x + (c + 0.5) * t.block,
          cz = o.z + (r + 0.5) * t.block,
          half = t.block / 2 - walk;
        if (
          SITES.some(
            s =>
              s.model &&
              Math.abs(s.x - cx) < t.block / 2 &&
              Math.abs(s.z - cz) < t.block / 2,
          )
        )
          continue;
        const centre =
          1 -
          Math.min(
            1,
            Math.hypot(
              (c + 0.5 - t.cols / 2) / (t.cols / 2),
              (r + 0.5 - t.rows / 2) / (t.rows / 2),
            ),
          );
        if (t.style === 'city')
          this.cityBlock(cx, cz, half, centre, r === t.rows - 1, rng);
        else if (t.style === 'beach' && c < 2)
          this.beachBlock(cx, cz, half, rng);
        else if (t.style === 'town' && centre > 0.25)
          this.cityBlock(cx, cz, half, 0.15, false, rng);
        else this.houseBlock(cx, cz, half, t, rng);
      }
    const y = this.col.height(t.x, t.z);
    for (let r = 0; r <= t.rows; r++)
      for (let c = 0; c <= t.cols; c++) {
        const x = o.x + c * t.block,
          z = o.z + r * t.block,
          e = t.roadHalf + 0.9;
        if (c < t.cols)
          for (const [f, s] of [
            [0.25, 1],
            [0.75, -1],
          ] as const)
            this.prop(
              'streetlight',
              x + f * t.block,
              z + s * e,
              s > 0 ? 0 : Math.PI,
              1,
              0.15,
              y,
            );
        if (r < t.rows)
          for (const [f, s] of [
            [0.3, 1],
            [0.7, -1],
          ] as const)
            this.prop(
              'streetlight',
              x + s * e,
              z + f * t.block,
              s > 0 ? -Math.PI / 2 : Math.PI / 2,
              1,
              0.15,
              y,
            );
        if (t.style === 'city' || t.style === 'beach') {
          if (c < t.cols && r % 2 === 0)
            for (const f of [0.4, 0.6])
              for (const s of [-1, 1])
                this.prop(
                  'palm',
                  x + f * t.block,
                  z + s * (e + 0.9),
                  c + f * 9 + s,
                  0.85 + ((c * 7 + r) % 5) * 0.07,
                  0.25,
                  y,
                );
        }
      }
  }
  private prop(
    kind: string,
    x: number,
    z: number,
    yaw: number,
    scale: number,
    r = 0,
    y = 0,
  ) {
    this.props.push({kind, x, z, yaw, scale});
    if (r) this.col.addCircle(x, z, r, y + 7);
  }

  private chapel(x: number, z: number, y: number, yaw: number) {
    this.props.push({kind: 'church', x, z, yaw, scale: 1});
    this.col.addBox(x, z, 9.4, 14.4, yaw, y - 3, y + 8);
  }

  private cityBlock(
    cx: number,
    cz: number,
    half: number,
    centre: number,
    waterfront: boolean,
    rng: Rng,
  ) {
    const y = this.col.height(cx, cz);
    if (rng.chance(0.1)) {
      // a paved square with its chapel, cypresses and plane trees
      this.b.box(cx, y - 1, cz, half * 1.7, 1.12, half * 1.7, 0xe9e2d2);
      this.chapel(cx, cz - half * 0.25, y + 0.1, 0);
      for (const s of [-1, 1])
        for (const f of [-0.6, -0.15, 0.3])
          this.prop(
            'cypress',
            cx + s * half * 0.45,
            cz + f * half,
            f * 5,
            rng.range(0.9, 1.25),
            0.3,
            y,
          );
      for (const s of [-1, 1])
        this.prop(
          'broadleaf',
          cx + s * half * 0.6,
          cz + half * 0.68,
          rng.range(0, 6),
          1.3,
          0.35,
          y,
        );
      return;
    }
    const n = rng.chance(0.5) ? 3 : 4,
      lot = (half * 2) / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        if (n === 4 && i % 3 && j % 3) {
          if (rng.chance(0.5))
            this.prop(
              rng.chance(0.5) ? 'broadleaf' : 'cypress',
              cx - half + (i + 0.5) * lot,
              cz - half + (j + 0.5) * lot,
              rng.range(0, 6),
              rng.range(0.7, 1),
              0.3,
              y,
            );
          continue;
        } // courtyard
        if (n === 3 && i === 1 && j === 1) continue;
        const w = lot - rng.range(0.6, 3.4),
          d = lot - rng.range(0.6, 3.4),
          x = cx - half + (i + 0.5) * lot,
          z = cz - half + (j + 0.5) * lot;
        this.building(
          x,
          y,
          z,
          w,
          d,
          Math.round(
            waterfront
              ? rng.range(2, 4.4)
              : rng.range(1, 2.6) + centre * rng.range(0.4, 2.6),
          ),
          rng,
        );
      }
  }

  /** Stacked white cubes: shops at street level, terraces above, some with a dome or a tiled roof. */
  private building(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    floors: number,
    rng: Rng,
  ) {
    const FH = 3.3,
      base = 4,
      h = base + floors * FH,
      seed = rng.int(1000),
      wall = rng.pick(WALLS),
      b = this.b,
      trim = 0xfdfcf7;
    this.col.addBox(x, z, w, d, 0, y - 5, y + h);
    b.box(x, y - 3, z, w, 3 + base, d, wall, SHOP, seed);
    const awning = rng.pick(AWNINGS);
    if (rng.chance(0.7)) b.box(x, y + 3.35, z, w + 2, 0.14, d + 2, awning);
    const step = floors > 1 && rng.chance(0.65),
      h1 = step ? base + (floors - 1) * FH : h,
      sx = rng.chance(0.5) ? 1 : -1,
      sz = rng.chance(0.5) ? 1 : -1,
      tw = w * 0.62,
      td = d * 0.66;
    b.box(
      x,
      y + base,
      z,
      w - 0.3,
      h1 - base,
      d - 0.3,
      wall,
      PUNCHED,
      seed,
      PLAIN,
      0xe4dccb,
    );
    const rail = (
      rx: number,
      ry: number,
      rz: number,
      rw: number,
      rd: number,
    ) => {
      for (const s of [-1, 1]) {
        b.box(rx, ry, rz + s * (rd / 2 - 0.3), rw - 0.3, 0.7, 0.3, trim);
        b.box(rx + s * (rw / 2 - 0.3), ry, rz, 0.3, 0.7, rd - 0.3, trim);
      }
    };
    rail(x, y + h1, z, w, d);
    if (step) {
      const ux = x + sx * (w - tw) * 0.42,
        uz = z + sz * (d - td) * 0.42;
      b.box(
        ux,
        y + h1,
        uz,
        tw,
        FH,
        td,
        wall,
        PUNCHED,
        seed + 1,
        PLAIN,
        0xe4dccb,
      );
      rail(ux, y + h1 + FH, uz, tw, td);
    }
    for (let f = 0; f < floors - (step ? 1 : 0); f++)
      if (rng.chance(0.6)) {
        // wooden balcony on the street side
        const s = rng.chance(0.5) ? 1 : -1,
          by = y + base + f * FH,
          bz = z + s * (d / 2 + 0.45),
          bw = w * rng.range(0.3, 0.6),
          wood = rng.chance(0.6) ? 0x1f63b5 : 0x7a5638;
        b.box(x, by - 0.1, bz, bw, 0.16, 1.2, trim);
        b.box(x, by + 0.75, bz + s * 0.55, bw, 0.1, 0.08, wood);
        for (let k = -3; k <= 3; k++)
          b.box(x + (k / 6.4) * bw, by, bz + s * 0.55, 0.07, 0.8, 0.07, wood);
      }
    const roof = step ? y + h1 : y + h;
    for (let i = 0; i < 2; i++)
      b.box(
        x - sx * w * rng.range(0.2, 0.34),
        roof,
        z - sz * d * rng.range(0.1, 0.34),
        rng.range(0.9, 1.6),
        rng.range(0.8, 1.5),
        rng.range(0.9, 1.6),
        i ? 0x9fb3c0 : trim,
      ); // chimney, solar tank
  }

  private beachBlock(cx: number, cz: number, half: number, rng: Rng) {
    const y = this.col.height(cx, cz);
    for (const s of [-1, 1])
      this.building(
        cx + s * half * 0.52,
        y,
        cz - half * 0.45,
        half * 0.85,
        half * 0.8,
        2 + rng.int(2),
        rng,
      );
    this.b.box(
      cx,
      y - 1,
      cz + half * 0.5,
      half * 1.3,
      1.3,
      half * 0.6,
      0xe6dfd0,
    );
    this.b.box(
      cx,
      y - 1,
      cz + half * 0.5,
      half * 1.15,
      1.36,
      half * 0.42,
      0x1fa7b8,
    );
    for (let i = 0; i < 7; i++)
      this.prop(
        'palm',
        cx + rng.range(-0.9, 0.9) * half,
        cz + half * rng.range(0.86, 0.95),
        rng.range(0, 6),
        rng.range(0.8, 1.15),
        0.25,
        y,
      );
  }

  private houseBlock(cx: number, cz: number, half: number, t: Town, rng: Rng) {
    for (const [sx, sz, yaw] of [
      [-0.5, -0.5, Math.PI],
      [0.5, -0.5, Math.PI],
      [-0.5, 0.5, 0],
      [0.5, 0.5, 0],
    ] as const) {
      const x = cx + sx * half * 1.08,
        z = cz + sz * half * 1.02;
      if (rng.chance(t.style === 'village' ? 0.22 : 0.08)) {
        const y = this.col.height(x, z);
        if (rng.chance(0.4)) this.chapel(x, z, y, yaw);
        else
          for (let i = 0; i < 4; i++)
            this.prop(
              'olive',
              x + rng.range(-9, 9),
              z + rng.range(-9, 9),
              rng.range(0, 6),
              rng.range(0.7, 1),
              0.3,
              y,
            );
        continue;
      }
      this.house(x, z, yaw, rng);
    }
  }
  private house(x: number, z: number, yaw: number, rng: Rng) {
    const y = this.col.height(x, z);
    const kind = rng.pick([
        'house_a',
        'house_a',
        'house_b',
        'house_c',
        'house_d',
        'house_e',
        'house_f',
      ]),
      walls = WALLED[kind];
    this.props.push({kind, x, z, yaw, scale: 1});
    if (walls)
      for (const [a, b, w, d, h] of walls)
        this.col.addBox(
          x + a * Math.cos(yaw) + b * Math.sin(yaw),
          z - a * Math.sin(yaw) + b * Math.cos(yaw),
          w,
          d,
          yaw,
          y - 3,
          y + h,
        );
    else {
      this.col.addBox(x, z, 10, 9, yaw, y - 3, y + 5);
      this.col.addBox(
        x - 5.2 * Math.cos(yaw) + 3 * Math.sin(yaw),
        z + 5.2 * Math.sin(yaw) + 3 * Math.cos(yaw),
        5,
        4.6,
        yaw,
        y - 3,
        y + 3.1,
      );
    }
    for (let i = 0; i < 3; i++)
      this.props.push({
        kind: rng.pick(['bush', 'cypress', 'olive']),
        x: x + rng.range(-13, 13),
        z: z - Math.cos(yaw) * rng.range(8, 12),
        yaw: rng.range(0, 6),
        scale: rng.range(0.7, 1.1),
      });
  }
  private rural() {
    const rng = new Rng(77);
    for (const [x, z] of [
      [2300, 900],
      [2050, -150],
      [2500, 1300],
      [1900, 850],
      [3350, 250],
    ] as const) {
      const y = this.col.height(x, z),
        yaw = rng.range(0, 6);
      if (Math.abs(this.col.height(x + 8, z) - y) > 3) continue;
      this.props.push({kind: 'barn', x, z, yaw, scale: 0.9});
      this.col.addBox(x, z, 10.8, 16.2, yaw, y - 3, y + 8);
      this.mill(x + 26, z + 8, 0.9);
    }
    for (const [x, z] of MILLS) this.mill(x, z, 1); // the row of windmills above Chora
    for (const [x, z] of CHAPELS) this.chapel(x, z, this.col.height(x, z), 0);
  }

  private mill(x: number, z: number, scale: number) {
    const y = this.col.height(x, z);
    this.props.push({kind: 'windmill', x, z, yaw: 0.4, scale});
    this.col.addCircle(x, z, 3.4 * scale, y + 12);
  }

  private material(): THREE.Material {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
    });
    m.onBeforeCompile = s => {
      s.uniforms.uNight = this.night;
      s.uniforms.uPower = this.power;
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute vec4 facade; varying vec4 vF; varying vec3 vWp;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvF = facade; vWp = position;',
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + facadePars)
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' + facadeColor,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor = gR;',
        )
        .replace(
          '#include <metalnessmap_fragment>',
          'float metalnessFactor = gM;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance += gE;',
        );
    };
    return m;
  }
}
