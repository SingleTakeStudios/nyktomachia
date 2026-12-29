/** Army ranks, one per level, lowest first. */
export const RANKS = ['Private', 'Lance Corporal', 'Corporal', 'Sergeant', 'Staff Sergeant', 'Master Sergeant', 'Warrant Officer', 'Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Colonel'] as const;
export const TOP_LEVEL = RANKS.length;
/** Added to both heroes with every level after the first. */
export const PER_LEVEL = { health: 5, damage: 0.03 };
/** XP it takes to get from `level` to the next one. */
export const stepXp = (level: number) => 150 + 110 * (level - 1);
/** XP for finishing each mission of the story, and what the fights in it are usually worth. */
export const MISSION_XP = [0, 0, 0, 0, 350, 450, 550, 800, 1200, 300, 500, 600, 900, 1000, 500, 600, 700, 800, 900, 1500, 600, 700, 800, 900, 1000, 2000];
const FIGHTS = [0, 0, 0, 0, 240, 500, 510, 210, 530, 0, 290, 300, 490, 0, 140, 520, 310, 420, 710, 600, 170, 520, 420, 410, 610, 600];
/** The XP of someone who has played the story up to this mission. */
export const expectedXp = (story: number) => MISSION_XP.slice(0, story).reduce((a, b) => a + b, 0) + FIGHTS.slice(0, story).reduce((a, b) => a + b, 0);
/** Level reached with this much XP in total, and progress towards the next. */
export function standing(xp: number) { let level = 1, left = xp; while (level < TOP_LEVEL && left >= stepXp(level)) left -= stepXp(level++); const need = level < TOP_LEVEL ? stepXp(level) : 0; return { level, rank: RANKS[level - 1]!, into: need ? left : 0, need }; }

/** Shoulder badge as SVG: chevrons for soldiers, stars for officers, a bar below the senior ones. */
export function insignia(level: number): string {
  const chevrons = level < 7 ? Math.min(level - 1, 3) : 0, arcs = level < 7 ? Math.max(0, level - 4) : 0, stars = level < 7 ? 0 : level === 7 ? 1 : level < 11 ? level - 7 : level === 11 ? 2 : 3, bar = level === 1 || level === 7 || level > 10; let s = '';
  for (let i = 0; i < chevrons; i++) s += `<path d="M7 ${19 + i * 6}L20 ${11 + i * 6}L33 ${19 + i * 6}"/>`;
  for (let i = 0; i < arcs; i++) s += `<path d="M7 ${20 + chevrons * 6 - 1 + i * 5}Q20 ${28 + chevrons * 6 - 1 + i * 5} 33 ${20 + chevrons * 6 - 1 + i * 5}"/>`;
  const star = (x: number, y: number, r: number) => `<polygon points="${Array.from({ length: 10 }, (_, k) => { const a = (k * Math.PI) / 5 - Math.PI / 2, q = k % 2 ? r * 0.42 : r; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join(' ')}"/>`;
  const cy = bar ? 19 : 24; if (stars === 1) s += star(20, cy, 11); if (stars === 2) s += star(20, cy - 8, 7.5) + star(20, cy + 8, 7.5); if (stars === 3) s += star(20, cy - 8, 7) + star(12, cy + 6, 7) + star(28, cy + 6, 7);
  if (bar) s += `<path d="M8 ${level === 1 ? 24 : 38}H32"/>`;
  return `<svg viewBox="0 0 40 48" aria-hidden="true"><rect x="1.5" y="1.5" width="37" height="45" rx="5"/>${s}</svg>`;
}
