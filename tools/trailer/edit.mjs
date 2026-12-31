// The cut: [shot, in, length]. Lengths in the musical parts are whole beats, so the cuts land on the music.
const sunny = 60 / 108,
  fight = 60 / 140,
  end = 60 / 128;
const LIST = [
  ['card', 0, 3.2],
  ['earth', 0, 7.6],
  ['dive', 1, 3.2],
  ['isle', 0, 15 * sunny],
  ['danae', 0.5, 4 * sunny],
  ['nikos', 2.4, 4 * sunny],
  ['van_town', 0.3, 4 * sunny],
  ['handover', 0.4, 4 * sunny],
  ['bike', 0, 3 * sunny],
  ['crate_front', 0.5, 3.2],
  ['crate', 1.5, 3.3],
  ['fleet3', 0, 4],
  ['arr0', 0.6, 3.2],
  ['arr1', 3.5, 4.6],
  ['arr2', 1.5, 3.6],
  ['arr3', 0, 3.4],
  ['sun1', 1.4, 2.8],
  ['sun2', 2.6, 3.2],
  ['sun3', 1.6, 3.7],
  ['card', 0, 1.4],
  ['march', 0.3, 3.1],
  ['drill', 0, 3.7],
  ['parking', 0.35, 4.3],
  ['chora', 0.5, 8 * fight],
  ['boom', 0.5, 4 * fight],
  ['squad', 0.8, 4 * fight],
  ['coupe', 1, 2 * fight],
  ['night', 0, 4 * fight],
  ['spire', 2.5, 8 * fight],
  ['over', 0.3, 4 * fight],
  ['titan', 0, 4 * fight],
  ['titan_low', 0, 8 * fight],
  ['jet_side', 1, 4 * fight],
  ['jet_laser', 0.8, 8 * fight],
  ['jet_rockets', 0, 4 * fight],
  ['hall', 0.2, 4 * fight],
  ['breach1', 0, 6 * fight],
  ['wheel', 0, 5.2],
  ['wheel_beam', 1, 4.4],
  ['breach0', 2, 4 * end],
  ['breach2', 0, 4 * end],
  ['jet_laser', 4, 2 * end],
  ['hall', 3, 2 * end],
  ['landing0', 0.5, 4 * end],
  ['launch1', 1.2, 4 * end],
  ['menu', 0, 22],
  ['card', 0, 0.5],
  ['waiting', 0, 4.7],
  ['card', 0, 0.8],
];
let t = 0;
const seen = {};
/** Every cut with its place on the timeline. A shot used again is called shot#2. */
export const CUTS = LIST.map(([shot, from, len]) => {
  seen[shot] = (seen[shot] ?? 0) + 1;
  const c = {
    shot,
    id: seen[shot] > 1 ? `${shot}#${seen[shot]}` : shot,
    from,
    len,
    at: t,
  };
  t += len;
  return c;
});
export const TOTAL = t;
/** Seconds of each shot that have to be recorded. */
export const NEED = {};
for (const c of CUTS)
  if (c.shot !== 'card')
    NEED[c.shot] = Math.max(NEED[c.shot] ?? 0, c.from + c.len + 0.1);
export const when = id => {
  const c = CUTS.find(q => q.id === id);
  if (!c) throw new Error(id);
  return c.at;
};
