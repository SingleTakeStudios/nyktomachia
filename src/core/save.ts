import { FIRST, REGIONS, type HeroId, type RegionId } from '../config.ts';
import type { Language } from '../i18n/i18n.ts';
import type { DifficultyId } from './difficulty.ts';
import { expectedXp } from './ranks.ts';

export interface Settings { master: number; music: number; voice: number; sfx: number; sens: number; invertY: boolean; quality: 'low' | 'medium' | 'high'; subtitles: boolean; difficulty: DifficultyId; language: Language }
export const DEFAULT_SETTINGS: Settings = { master: 0.8, music: 0.55, voice: 1, sfx: 0.8, sens: 1, invertY: false, quality: 'medium', subtitles: true, difficulty: 'normal', language: (globalThis.navigator?.language ?? '').startsWith('el') ? 'el' : 'en' };

export interface SaveData {
  v: 2; hero: HeroId; /** Counted through the whole story, not per region. */ mission: number; /** Where they are. Missing in old saves from the island. */ region?: RegionId; x: number; z: number; hour: number; cash: number; health: number; armor: number;
  ammo: Record<string, number>; weapons: string[]; grenades: number; upgrades: Record<string, number>; visited: string[]; stats: Record<string, number>; savedAt: number; /** Missing in saves from before ranks. */ xp?: number;
  /** Part of the way through a long mission: the checkpoint to go back to. */ at?: { step: number; x: number; z: number; yaw: number; flags: string[] };
}
const SAVE = 'nyktomachia.save', SETTINGS = 'nyktomachia.settings';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const store = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** Moves a save and settings made under the game's earlier titles, newest first, to the current keys, once. */
function migrate() {
  const s = store(); if (!s) return;
  try { for (const [from, to] of ['the-last-signal', 'last-delivery'].flatMap(n => [[`${n}.save`, SAVE], [`${n}.settings`, SETTINGS]] as const)) { const old = s.getItem(from); if (old === null) continue; if (s.getItem(to) === null) s.setItem(to, old); s.removeItem(from); } } catch { /* storage is full or blocked: the old copy stays where it is */ }
}
migrate();

export function parseSave(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as SaveData;
    const ok = d.v === 2 && (d.hero === 'danae' || d.hero === 'nikos') && [d.mission, d.x, d.z, d.hour, d.cash, d.health].every(Number.isFinite) && Array.isArray(d.weapons) && Array.isArray(d.visited);
    return ok ? d : null;
  } catch { return null; }
}
/** Every region used to have its own save and count its own missions. Joins them into one story: whoever got as far as a city has done everything before it. */
export function joinSaves(s: Store) {
  const old = REGIONS.slice(1).map(r => ({ r, key: `${SAVE}.${r}` })); if (old.every(o => s.getItem(o.key) === null)) return;
  const main = parseSave(s.getItem(SAVE)), all = [...(main ? [{ ...main, region: main.region ?? ('island' as RegionId) }] : []), ...old.flatMap(o => { const d = parseSave(s.getItem(o.key)); return d ? [{ ...d, region: o.r, mission: FIRST[o.r] + d.mission }] : []; })];
  const last = all.reduce<(typeof all)[number] | null>((a, b) => (a && a.mission > b.mission ? a : b), null), best = (f: (d: SaveData) => Record<string, number>) => { const o: Record<string, number> = {}; for (const d of all) for (const [k, n] of Object.entries(f(d))) o[k] = Math.max(o[k] ?? 0, n); return o; };
  if (last) s.setItem(SAVE, JSON.stringify({ ...last, cash: Math.max(...all.map(d => d.cash)), xp: Math.max(expectedXp(last.mission), ...all.map(d => d.xp ?? 0)), upgrades: best(d => d.upgrades), stats: best(d => d.stats), ammo: best(d => d.ammo), weapons: [...new Set(all.flatMap(d => d.weapons))], visited: [...new Set(all.flatMap(d => d.visited))] } satisfies SaveData));
  for (const o of old) s.removeItem(o.key);
}
try { const s = store(); if (s) joinSaves(s); } catch { /* storage is full or blocked: the old copies stay where they are */ }
export const loadSave = () => parseSave(store()?.getItem(SAVE) ?? null);
export function writeSave(d: SaveData): boolean { try { store()?.setItem(SAVE, JSON.stringify(d)); return true; } catch { return false; } }
export function loadSettings(): Settings {
  try { return { ...DEFAULT_SETTINGS, ...(JSON.parse(store()?.getItem(SETTINGS) ?? '{}') as Partial<Settings>) }; } catch { return { ...DEFAULT_SETTINGS }; }
}
export function writeSettings(s: Settings) { try { store()?.setItem(SETTINGS, JSON.stringify(s)); } catch { /* private mode: settings last for the session */ } }
