/** The bridges over the Golden Horn that carry a road. Each is a straight deck that rises from quay to quay; the heights of the map know only the sea bed below. */
export interface Bridge {
  id: string;
  /** One end, the way to the other, and the length in metres. */ x: number;
  z: number;
  ux: number;
  uz: number;
  len: number;
  half: number;
  /** Height of the road at both ends and in the middle, and the length of the slopes. */ low: number;
  top: number;
  ramp: number;
  /** Metres from the middle line to the middle of each carriageway. */ lane: number;
}
const bridge = (
  id: string,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  half: number,
  lane: number,
  top: number,
): Bridge => {
  const len = Math.hypot(bx - ax, bz - az);
  return {
    id,
    x: ax,
    z: az,
    ux: (bx - ax) / len,
    uz: (bz - az) / len,
    len,
    half,
    low: 2.3,
    top,
    ramp: 95,
    lane,
  };
};
export const BRIDGES: readonly Bridge[] = [
  bridge('galata', -478.6, 96.2, -247, -326.3, 18, 9.15, 6.4),
  bridge('ataturk', -798.3, -725.4, -1277, -431.5, 13, 4.75, 7.4),
];

/** Height of the road, `s` metres along a bridge. */
export function deckAt(b: Bridge, s: number): number {
  const t = Math.min(1, Math.max(0, Math.min(s, b.len - s) / b.ramp));
  return b.low + (b.top - b.low) * t * t * (3 - 2 * t);
}
/** Height of the bridge at a place, or -Infinity where there is none. */
export function bridgeHeight(x: number, z: number): number {
  for (const b of BRIDGES) {
    const dx = x - b.x,
      dz = z - b.z,
      s = dx * b.ux + dz * b.uz;
    if (s < 0 || s > b.len || Math.abs(dz * b.ux - dx * b.uz) > b.half)
      continue;
    return deckAt(b, s);
  }
  return -Infinity;
}
