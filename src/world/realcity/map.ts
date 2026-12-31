/** Reader for the files in public/maps, which tools/maps/build.py makes from OpenStreetMap data (ODbL). Runs on the page and in the worker. */
import {pave} from '../strip.ts';

export interface CityMap {
  size: number;
  /** Smooth ground heights on a square grid. */
  heights: number;
  height: Float32Array;
  /** Heights of the land around the map, for the horizon: points per side, metres per side. */
  far: [n: number, size: number];
  farHeight: Int16Array;
  /** What covers the ground: 0 paved, 1 green, 2 bare earth, 3 marble, 4 sports, 5 building, 6 ice. */
  groundSize: number;
  ground: Uint8Array;
  /** Decimetres, as x,z pairs. */
  nodes: Int16Array;
  edges: Uint16Array;
  /** Half width and pavement offset in 5 cm, flags (1 one-way, 2 on foot), number of points. */ shape: Uint16Array;
  line: Int16Array;
  /** Corners, height in half metres, kind. */
  bld: Uint8Array;
  /** The height of every building in metres. */ tall: Float32Array;
  corner: Int16Array;
  /** For the wall after each corner: how far up a neighbour covers it (half metres), and in the lowest bit whether it faces a street. */ wall: Uint8Array;
  tree: Int16Array;
  treeKind: Uint8Array;
  /** By the sea only. For every point of the terrain grid, 128 plus the distance to the coast in eighths of a metre, more on land. */
  shore: Uint8Array | null;
  /** The same for a river that is frozen over. */ ice: Uint8Array | null;
  /** The skyline beyond the horizon: how steeply one looks up at it, in ten-thousandths, every half degree from north through east. A nearer and a farther layer. */
  rim: Int16Array | null;
  /** Raised bridges, see `spans.ts`. */
  spans: number[][];
}
let open: CityMap | null = null;
export const cityMap = (): CityMap => {
  if (!open) throw new Error('The city map is not loaded');
  return open;
};

/** Unpacks the file and keeps it for cityMap(). */
export function openCityMap(raw: ArrayBuffer): CityMap {
  const j = new DataView(raw).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, j))) as {
      size: number;
      heights: number;
      far: [number, number];
      ground: number;
      spans?: number[][];
      sections: Record<string, [number, number, 'u1' | 'i2' | 'u2']>;
    };
  const part = (n: string) => {
      const [at, len, type] = head.sections[n]!,
        o = 4 + j + at;
      return type === 'u1'
        ? new Uint8Array(raw, o, len)
        : type === 'i2'
          ? new Int16Array(raw, o, len)
          : new Uint16Array(raw, o, len);
    },
    d = part('height'),
    height = new Float32Array(d.length);
  for (let i = 0, run = 0; i < d.length; i++) {
    run = i % head.heights ? run + d[i]! : d[i]!;
    height[i] = run * 0.02;
  }
  const ground = part('ground') as Uint8Array;
  if (!head.sections.ice) pave(ground, head.ground, head.size);
  const bld = part('bld') as Uint8Array,
    tall = new Float32Array(bld.length / 3);
  for (let i = 0; i < tall.length; i++) {
    const k = bld[i * 3 + 2]!;
    tall[i] = (bld[i * 3 + 1]! + (k >> 4) * 256) / 2;
    bld[i * 3 + 2] = k & 15;
  } // towers need more than a byte
  return (open = {
    size: head.size,
    heights: head.heights,
    height,
    far: head.far,
    farHeight: part('far') as Int16Array,
    groundSize: head.ground,
    ground,
    nodes: part('nodes') as Int16Array,
    edges: part('edges') as Uint16Array,
    shape: part('shape') as Uint16Array,
    line: part('line') as Int16Array,
    bld,
    tall,
    corner: part('corner') as Int16Array,
    wall: part('wall') as Uint8Array,
    tree: part('tree') as Int16Array,
    treeKind: part('treek') as Uint8Array,
    shore: head.sections.shore ? (part('shore') as Uint8Array) : null,
    ice: head.sections.ice ? (part('ice') as Uint8Array) : null,
    rim: head.sections.rim ? (part('rim') as Int16Array) : null,
    spans: head.spans ?? [],
  });
}
/** Some hosts unpack gzip on the way, others hand it over as it is. */
export async function unpack(file: ArrayBuffer): Promise<ArrayBuffer> {
  const b = new Uint8Array(file, 0, 2);
  return b[0] === 0x1f && b[1] === 0x8b
    ? new Response(
        new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip')),
      ).arrayBuffer()
    : file;
}

/** Code of the ground at a place; 0 outside the map. */
export function groundAt(m: CityMap, x: number, z: number): number {
  const k = m.groundSize / m.size,
    i = Math.floor((x + m.size / 2) * k),
    j = Math.floor((z + m.size / 2) * k);
  return i < 0 || j < 0 || i >= m.groundSize || j >= m.groundSize
    ? 0
    : m.ground[j * m.groundSize + i]!;
}
