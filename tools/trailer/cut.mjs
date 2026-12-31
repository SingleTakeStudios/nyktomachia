/** Lays a list of [shot, in, length] on a timeline. A shot used again is called shot#2. NEED holds the seconds of each shot that have to be recorded. */
export function cut(list) {
  let t = 0;
  const seen = {},
    NEED = {},
    CUTS = list.map(([shot, from, len]) => {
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
  for (const c of CUTS)
    if (c.shot !== 'card')
      NEED[c.shot] = Math.max(NEED[c.shot] ?? 0, c.from + c.len + 0.1);
  return {
    CUTS,
    TOTAL: t,
    NEED,
    when: id => {
      const c = CUTS.find(q => q.id === id);
      if (!c) throw new Error(id);
      return c.at;
    },
  };
}
